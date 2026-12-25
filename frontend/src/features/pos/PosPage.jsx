import { useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as signalR from '@microsoft/signalr'
import {
  CheckCircle2,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Volume2,
  VolumeX,
  Wifi,
} from 'lucide-react'
import { orderApi, tableApi } from '../../api/coffeeApi'
import { useAuthStore } from '../../stores/authStore'
import {
  formatVnd,
  ORDER_STATUS_META,
  ORDER_TYPE_LABELS,
  PAYMENT_STATUS_META,
  playOrderBell,
  TABLE_STATUS_META,
} from '../../utils/format'
import {
  computeOrderItemLineTotal,
  countOrdersByTab,
  filterPosOrders,
  POS_TABS,
} from './posHelpers'
import PosCounterOrderModal from './PosCounterOrderModal'
import PosReceiptModal from './PosReceiptModal'

const NEXT_STATUS_ACTION = {
  Pending: { label: 'Xác nhận đơn', next: 1 },
  Confirmed: { label: 'Bắt đầu pha chế', next: 2 },
  Brewing: { label: 'Báo sẵn sàng', next: 3 },
  Ready: { label: 'Hoàn tất đơn', next: 4 },
}

const TABLE_STATUS_OPTIONS = [
  { value: 0, label: 'Trống' },
  { value: 1, label: 'Có khách' },
  { value: 2, label: 'Đã đặt' },
]

export default function PosPage() {
  const queryClient = useQueryClient()
  const accessToken = useAuthStore((s) => s.accessToken)

  const [activeTab, setActiveTab] = useState('ALL')
  const [orderTypeFilter, setOrderTypeFilter] = useState('ALL')
  const [search, setSearch] = useState('')
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [hubConnected, setHubConnected] = useState(false)
  const [actionError, setActionError] = useState('')
  const [showCounterModal, setShowCounterModal] = useState(false)
  const [receiptOrder, setReceiptOrder] = useState(null)

  const soundRef = useRef(soundEnabled)
  soundRef.current = soundEnabled

  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['pos-orders'],
    queryFn: () => orderApi.getOrders({ limit: 100 }),
  })

  const { data: tablesRes } = useQuery({
    queryKey: ['pos-tables'],
    queryFn: tableApi.getTables,
  })

  const invalidateAllPos = () => {
    queryClient.invalidateQueries({ queryKey: ['pos-orders'] })
    queryClient.invalidateQueries({ queryKey: ['pos-tables'] })
  }

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => orderApi.updateStatus(id, status),
    onSuccess: () => {
      setActionError('')
      invalidateAllPos()
    },
    onError: (err) => setActionError(err.message),
  })

  const paymentMutation = useMutation({
    mutationFn: (id) => orderApi.confirmPayment(id),
    onSuccess: () => {
      setActionError('')
      invalidateAllPos()
    },
    onError: (err) => setActionError(err.message),
  })

  const tableStatusMutation = useMutation({
    mutationFn: ({ id, status }) => tableApi.updateTableStatus(id, status),
    onSuccess: () => {
      setActionError('')
      queryClient.invalidateQueries({ queryKey: ['pos-tables'] })
    },
    onError: (err) => setActionError(err.message),
  })

  useEffect(() => {
    const hubUrl = import.meta.env.VITE_HUB_URL || 'http://localhost:5000/hubs/orders'
    const connection = new signalR.HubConnectionBuilder()
      .withUrl(hubUrl, { accessTokenFactory: () => accessToken || '' })
      .withAutomaticReconnect()
      .build()

    connection.on('OrderCreated', () => {
      if (soundRef.current) {
        playOrderBell()
      }
      invalidateAllPos()
    })
    connection.on('OrderStatusUpdated', () => {
      invalidateAllPos()
    })
    connection.onreconnected(() => {
      setHubConnected(true)
      connection.invoke('JoinStaffRoom').catch(() => {})
    })
    connection.onclose(() => setHubConnected(false))

    connection
      .start()
      .then(() => {
        setHubConnected(true)
        return connection.invoke('JoinStaffRoom')
      })
      .catch(() => setHubConnected(false))

    return () => {
      connection.stop()
    }
  }, [accessToken])

  const orders = data?.data || []
  const tables = tablesRes?.data || []

  const tabCounts = useMemo(() => countOrdersByTab(orders), [orders])
  const filteredOrders = useMemo(
    () => filterPosOrders(orders, { tab: activeTab, orderType: orderTypeFilter, search }),
    [orders, activeTab, orderTypeFilter, search]
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-coffee-900">Màn hình Quầy POS &amp; Pha chế</h1>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${
                hubConnected
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-stone-200 text-stone-600'
              }`}
            >
              <Wifi className="w-3 h-3" />
              {hubConnected ? 'Real-time' : 'Đang kết nối'}
            </span>
          </div>
          <p className="text-sm text-stone-500">
            Nhận đơn tự động qua SignalR, thu tiền, quản lý bàn và in hóa đơn
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setSoundEnabled((v) => !v)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-coffee-200 bg-white text-sm font-medium hover:bg-coffee-50"
            title="Bật/tắt chuông báo đơn mới"
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 text-coffee-700" />
            ) : (
              <VolumeX className="w-4 h-4 text-stone-400" />
            )}
            <span className="hidden sm:inline">{soundEnabled ? 'Chuông bật' : 'Đã tắt tiếng'}</span>
          </button>

          <button
            onClick={() => refetch()}
            disabled={isFetching}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-coffee-200 bg-white text-sm font-medium hover:bg-coffee-50"
          >
            <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Làm mới</span>
          </button>

          <button
            onClick={() => setShowCounterModal(true)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-coffee-700 text-white text-sm font-semibold hover:bg-coffee-900 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Tạo đơn tại quầy</span>
          </button>
        </div>
      </div>

      {actionError && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex justify-between items-center">
          <span>{actionError}</span>
          <button onClick={() => setActionError('')} className="text-xs font-semibold underline">
            Đóng
          </button>
        </div>
      )}

      {tables.length > 0 && (
        <section className="bg-white p-4 rounded-2xl border border-coffee-200">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-coffee-900">Sơ đồ trạng thái Bàn</h2>
            <span className="text-xs text-stone-500">Đổi trạng thái bàn trực tiếp</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
            {tables.map((table) => {
              const meta = TABLE_STATUS_META[table.status] || {
                label: table.status,
                color: 'bg-stone-100 text-stone-800 border-stone-200',
              }
              const currentStatusVal =
                table.status === 'Occupied' ? 1 : table.status === 'Reserved' ? 2 : 0
              return (
                <div
                  key={table.id}
                  className={`p-2.5 rounded-xl border text-xs flex flex-col gap-1.5 ${meta.color}`}
                >
                  <div className="flex items-center justify-between font-bold">
                    <span>{table.name}</span>
                    <span>{table.capacity} chỗ</span>
                  </div>
                  <select
                    value={currentStatusVal}
                    onChange={(e) =>
                      tableStatusMutation.mutate({
                        id: table.id,
                        status: Number(e.target.value),
                      })
                    }
                    className="w-full px-2 py-1 rounded-lg bg-white/90 border border-stone-300 text-xs font-medium text-stone-800"
                  >
                    {TABLE_STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              )
            })}
          </div>
        </section>
      )}

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {POS_TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-3.5 py-2 rounded-xl text-sm font-medium transition flex items-center gap-1.5 ${
                activeTab === tab.key
                  ? 'bg-coffee-700 text-white'
                  : 'bg-white border border-coffee-200 text-stone-700 hover:bg-coffee-50'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`text-xs px-1.5 py-0.5 rounded-full ${
                  activeTab === tab.key
                    ? 'bg-white/20 text-white'
                    : 'bg-coffee-100 text-coffee-800'
                }`}
              >
                {tabCounts[tab.key] || 0}
              </span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Tìm mã đơn, tên, SĐT..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-3 py-2 rounded-xl border border-coffee-200 bg-white text-sm w-56"
            />
          </div>

          <select
            value={orderTypeFilter}
            onChange={(e) => setOrderTypeFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-coffee-200 bg-white text-sm"
          >
            <option value="ALL">Tất cả hình thức</option>
            <option value="DineIn">Tại bàn</option>
            <option value="TakeAway">Mang đi</option>
            <option value="Delivery">Giao hàng</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-stone-500">Đang tải danh sách đơn...</div>
      ) : filteredOrders.length === 0 ? (
        <div className="bg-white p-10 rounded-2xl border border-coffee-200 text-center text-stone-500">
          Không có đơn hàng nào khớp bộ lọc.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredOrders.map((order) => {
            const statusMeta = ORDER_STATUS_META[order.status] || {
              label: order.status,
              color: 'bg-stone-100 text-stone-800',
            }
            const paymentMeta = PAYMENT_STATUS_META[order.paymentStatus] || {
              label: order.paymentStatus,
              color: 'bg-stone-100 text-stone-700',
            }
            const nextAction = NEXT_STATUS_ACTION[order.status]
            const canConfirmPayment =
              order.paymentStatus === 'Unpaid' && order.status !== 'Cancelled'

            return (
              <div
                key={order.id}
                className="bg-white p-5 rounded-2xl border border-coffee-200 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <span className="font-bold text-coffee-900">{order.orderCode}</span>
                      <div className="text-xs text-stone-400">
                        {new Date(order.createdAt).toLocaleTimeString('vi-VN', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    </div>
                    <div className="flex flex-wrap justify-end gap-1.5">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold ${statusMeta.color}`}
                      >
                        {statusMeta.label}
                      </span>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${paymentMeta.color}`}>
                        {paymentMeta.label}
                      </span>
                    </div>
                  </div>

                  <div className="text-xs text-stone-500 mb-3">
                    {ORDER_TYPE_LABELS[order.orderType] || order.orderType}
                    {order.tableName ? ` · ${order.tableName}` : ''} ·{' '}
                    {order.customerName || 'Khách vãng lai'}
                    {order.customerPhone ? ` (${order.customerPhone})` : ''}
                  </div>

                  <div className="space-y-2 border-t border-b border-stone-100 py-3">
                    {order.items.map((item) => (
                      <div key={item.id} className="text-sm">
                        <div className="flex justify-between gap-2 font-medium">
                          <span>
                            {item.quantity}x {item.productName} ({item.sizeName})
                          </span>
                          <span className="text-stone-600">
                            {formatVnd(computeOrderItemLineTotal(item))}
                          </span>
                        </div>
                        <div className="text-xs text-stone-500">
                          Đá {item.iceLevel}% · Đường {item.sugarLevel}%
                          {item.toppings?.length > 0 &&
                            ` · ${item.toppings.map((t) => t.toppingName).join(', ')}`}
                        </div>
                        {item.note && (
                          <div className="text-xs text-coffee-700">Ghi chú: {item.note}</div>
                        )}
                      </div>
                    ))}
                  </div>

                  {order.note && (
                    <p className="text-xs text-coffee-700 mt-2">Ghi chú đơn: {order.note}</p>
                  )}
                </div>

                <div className="mt-4 space-y-2.5">
                  <div className="flex justify-between font-bold text-sm">
                    <span>
                      Tổng tiền ({order.paymentMethod})
                    </span>
                    <span className="text-coffee-700">{formatVnd(order.totalAmount)}</span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {nextAction && (
                      <button
                        onClick={() =>
                          statusMutation.mutate({ id: order.id, status: nextAction.next })
                        }
                        disabled={statusMutation.isPending}
                        className="flex-1 py-2 px-3 rounded-xl bg-coffee-700 text-white text-xs font-semibold hover:bg-coffee-900 transition"
                      >
                        {nextAction.label}
                      </button>
                    )}

                    {canConfirmPayment && (
                      <button
                        onClick={() => paymentMutation.mutate(order.id)}
                        disabled={paymentMutation.isPending}
                        className="flex items-center gap-1 py-2 px-3 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Thu tiền</span>
                      </button>
                    )}

                    <button
                      onClick={() => setReceiptOrder(order)}
                      className="flex items-center gap-1 py-2 px-3 rounded-xl border border-stone-300 text-stone-700 text-xs font-medium hover:bg-stone-50"
                      title="In hóa đơn"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>In bill</span>
                    </button>

                    {order.status !== 'Completed' && order.status !== 'Cancelled' && (
                      <button
                        onClick={() => {
                          if (window.confirm(`Xác nhận hủy đơn ${order.orderCode}?`)) {
                            statusMutation.mutate({ id: order.id, status: 5 })
                          }
                        }}
                        className="px-3 py-2 rounded-xl border border-red-200 text-red-600 text-xs font-medium hover:bg-red-50"
                      >
                        Hủy
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {showCounterModal && (
        <PosCounterOrderModal
          tables={tables}
          onClose={() => setShowCounterModal(false)}
          onCreated={(created) => setReceiptOrder(created)}
        />
      )}

      {receiptOrder && (
        <PosReceiptModal order={receiptOrder} onClose={() => setReceiptOrder(null)} />
      )}
    </div>
  )
}
