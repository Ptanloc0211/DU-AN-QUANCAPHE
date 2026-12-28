import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Bell,
  CheckCircle2,
  CreditCard,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { menuApi, orderApi, tableApi, queryKeys } from '../../api/coffeeApi'
import { createOrderHubConnection } from '../../utils/signalrClient'
import { playOrderBell } from '../../utils/sound'
import {
  formatDateTime,
  formatVnd,
  ORDER_STATUS_META,
  ORDER_TYPE_LABEL,
  TABLE_STATUS_META,
} from '../../utils/format'
import Spinner from '../../components/Spinner'
import ErrorState from '../../components/ErrorState'
import EmptyState from '../../components/EmptyState'
import PrintBill from '../../components/PrintBill'

const TABS = [
  { id: 'pending', label: 'Chờ xác nhận', statuses: ['Pending'] },
  { id: 'brewing', label: 'Đang pha chế', statuses: ['Confirmed', 'Brewing'] },
  { id: 'ready', label: 'Chờ lấy / Phục vụ', statuses: ['Ready'] },
  { id: 'history', label: 'Lịch sử', statuses: ['Completed', 'Cancelled'] },
]

export default function PosPage() {
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState('pending')
  const [search, setSearch] = useState('')
  const [orderTypeFilter, setOrderTypeFilter] = useState('')
  const [dateFilter, setDateFilter] = useState('')
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [printOrder, setPrintOrder] = useState(null)
  const [quickOpen, setQuickOpen] = useState(false)

  const { data: ordersRes, isLoading, isError, error, refetch } = useQuery({
    queryKey: queryKeys.posOrders({}),
    queryFn: () => orderApi.getOrders({}),
  })

  const { data: tablesRes } = useQuery({
    queryKey: queryKeys.tables,
    queryFn: tableApi.getAll,
  })

  const orders = ordersRes?.data || []
  const tables = tablesRes?.data || []

  // Kết nối SignalR phòng nhân viên
  useEffect(() => {
    const conn = createOrderHubConnection()
    let mounted = true

    conn.on('OrderCreated', (newOrder) => {
      if (!mounted) return
      if (soundEnabled) playOrderBell()
      toast.success(`Đơn mới ${newOrder?.orderCode || ''}!`, { icon: '🔔' })
      queryClient.invalidateQueries({ queryKey: queryKeys.posOrders({}) })
      queryClient.invalidateQueries({ queryKey: queryKeys.tables })
    })

    conn.on('OrderStatusUpdated', () => {
      if (!mounted) return
      queryClient.invalidateQueries({ queryKey: queryKeys.posOrders({}) })
    })

    conn
      .start()
      .then(() => conn.invoke('JoinStaffRoom').catch(() => {}))
      .catch(() => {})

    return () => {
      mounted = false
      conn.stop().catch(() => {})
    }
  }, [queryClient, soundEnabled])

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => orderApi.updateStatus(id, status),
    onSuccess: () => {
      toast.success('Đã cập nhật trạng thái đơn.')
      queryClient.invalidateQueries({ queryKey: queryKeys.posOrders({}) })
      queryClient.invalidateQueries({ queryKey: queryKeys.tables })
    },
    onError: (err) => toast.error(err?.message || 'Cập nhật thất bại.'),
  })

  const paymentMutation = useMutation({
    mutationFn: (id) => orderApi.confirmPayment(id),
    onSuccess: () => {
      toast.success('Đã xác nhận thu tiền!')
      queryClient.invalidateQueries({ queryKey: queryKeys.posOrders({}) })
    },
    onError: (err) => toast.error(err?.message || 'Không thể xác nhận thanh toán.'),
  })

  const tableMutation = useMutation({
    mutationFn: ({ id, status }) => tableApi.updateStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.tables })
      toast.success('Đã đổi trạng thái bàn.')
    },
    onError: (err) => toast.error(err?.message || 'Không đổi được trạng thái bàn.'),
  })

  const handleCycleTable = (table) => {
    const currentCode = TABLE_STATUS_META[table.status]?.code ?? 0
    const nextCode = (currentCode + 1) % 3 // 0 -> 1 -> 2 -> 0
    tableMutation.mutate({ id: table.id, status: nextCode })
  }

  const handlePrint = (order) => {
    setPrintOrder(order)
    setTimeout(() => {
      window.print()
    }, 100)
  }

  const currentTabConfig = TABS.find((t) => t.id === activeTab) || TABS[0]

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase()
    return orders.filter((o) => {
      if (!currentTabConfig.statuses.includes(o.status)) return false
      if (orderTypeFilter && o.orderType !== orderTypeFilter) return false
      if (dateFilter && !String(o.createdAt || '').startsWith(dateFilter)) return false
      if (
        q &&
        !String(o.orderCode || '').toLowerCase().includes(q) &&
        !String(o.customerName || '').toLowerCase().includes(q)
      ) {
        return false
      }
      return true
    })
  }, [orders, currentTabConfig, orderTypeFilter, dateFilter, search])

  const tabCounts = useMemo(() => {
    const counts = {}
    TABS.forEach((t) => {
      counts[t.id] = orders.filter((o) => t.statuses.includes(o.status)).length
    })
    return counts
  }, [orders])

  return (
    <div className="space-y-6">
      {/* Header POS */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Màn hình Quầy POS &amp; Pha chế</h1>
          <p className="text-sm text-stone-500">
            Nhận đơn real-time qua SignalR, cập nhật tiến độ và quản lý sơ đồ bàn.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSoundEnabled((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50"
          >
            {soundEnabled ? <Volume2 size={15} className="text-emerald-600" /> : <VolumeX size={15} />}
            {soundEnabled ? 'Chuông: Bật' : 'Chuông: Tắt'}
          </button>
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50"
          >
            <RefreshCw size={15} /> Làm mới
          </button>
          <button
            type="button"
            onClick={() => setQuickOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-coffee-700 px-4 py-2 text-xs font-semibold text-white hover:bg-coffee-800"
          >
            <Plus size={16} /> Tạo đơn tại quầy
          </button>
        </div>
      </div>

      {/* Tabs trạng thái */}
      <div className="flex flex-wrap gap-2" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={activeTab === t.id}
            onClick={() => setActiveTab(t.id)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              activeTab === t.id
                ? 'bg-coffee-700 text-white shadow-sm'
                : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-50'
            }`}
          >
            <span>{t.label}</span>
            <span
              className={`rounded-full px-2 py-0.5 text-xs ${
                activeTab === t.id ? 'bg-white/20 text-white' : 'bg-stone-100 text-stone-700'
              }`}
            >
              {tabCounts[t.id] || 0}
            </span>
          </button>
        ))}
      </div>

      {/* Bộ lọc */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm mã đơn hoặc tên khách..."
            className="w-full rounded-xl border border-stone-300 bg-white pl-9 pr-3 py-2 text-sm focus:border-coffee-600 focus:outline-none"
          />
        </div>
        <select
          aria-label="Lọc hình thức"
          value={orderTypeFilter}
          onChange={(e) => setOrderTypeFilter(e.target.value)}
          className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm focus:border-coffee-600 focus:outline-none"
        >
          <option value="">Tất cả hình thức</option>
          <option value="DineIn">Tại bàn</option>
          <option value="TakeAway">Mang đi</option>
          <option value="Delivery">Giao hàng</option>
        </select>
        <input
          type="date"
          aria-label="Lọc theo ngày"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm focus:border-coffee-600 focus:outline-none"
        />
      </div>

      {/* Danh sách đơn */}
      {isLoading ? (
        <Spinner label="Đang tải danh sách đơn..." />
      ) : isError ? (
        <ErrorState message={error?.message} onRetry={refetch} />
      ) : filteredOrders.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="Chưa có đơn nào trong mục này"
          description="Đơn hàng mới sẽ tự động hiển thị tại đây ngay khi khách đặt."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredOrders.map((order) => {
            const meta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.Pending
            return (
              <article
                key={order.id}
                className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-4 shadow-xs space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-stone-900">{order.orderCode}</div>
                      <div className="text-xs text-stone-500">
                        {formatDateTime(order.createdAt)} • {ORDER_TYPE_LABEL[order.orderType] || order.orderType}
                        {order.tableName ? ` (${order.tableName})` : ''}
                      </div>
                      {order.customerName && (
                        <div className="text-xs text-stone-600 mt-0.5">
                          Khách: <strong>{order.customerName}</strong>
                          {order.customerPhone ? ` — ${order.customerPhone}` : ''}
                        </div>
                      )}
                    </div>
                    <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.color}`}>
                      {meta.label}
                    </span>
                  </div>

                  <ul className="space-y-1.5 border-y border-stone-100 py-2.5 text-xs">
                    {(order.items || []).map((item) => (
                      <li key={item.id}>
                        <div className="flex justify-between font-medium text-stone-800">
                          <span>
                            {item.quantity}x {item.productName} ({item.sizeName})
                          </span>
                          <span>{formatVnd(item.unitPrice * item.quantity)}</span>
                        </div>
                        <div className="text-stone-500">
                          Đá {item.iceLevel} • Đường {item.sugarLevel}
                          {item.toppings?.length > 0 &&
                            ` • +${item.toppings.map((t) => t.toppingName).join(', ')}`}
                        </div>
                        {item.note && <div className="italic text-amber-700">Ghi chú: {item.note}</div>}
                      </li>
                    ))}
                  </ul>

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-xs text-stone-500">
                      {order.paymentMethod} •{' '}
                      <strong className={order.paymentStatus === 'Paid' ? 'text-emerald-700' : 'text-amber-700'}>
                        {order.paymentStatus === 'Paid' ? 'Đã thu tiền' : 'Chưa thanh toán'}
                      </strong>
                    </span>
                    <span className="font-bold text-coffee-700">{formatVnd(order.totalAmount)}</span>
                  </div>
                </div>

                {/* Các nút thao tác */}
                <div className="flex flex-wrap gap-2 pt-2 border-t border-stone-100">
                  {order.status === 'Pending' && (
                    <>
                      <button
                        type="button"
                        onClick={() => statusMutation.mutate({ id: order.id, status: 1 })}
                        className="flex-1 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                      >
                        Nhận đơn
                      </button>
                      <button
                        type="button"
                        onClick={() => statusMutation.mutate({ id: order.id, status: 5 })}
                        className="rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                      >
                        Hủy
                      </button>
                    </>
                  )}
                  {order.status === 'Confirmed' && (
                    <button
                      type="button"
                      onClick={() => statusMutation.mutate({ id: order.id, status: 2 })}
                      className="flex-1 rounded-xl bg-purple-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-purple-700"
                    >
                      Bắt đầu pha chế
                    </button>
                  )}
                  {order.status === 'Brewing' && (
                    <button
                      type="button"
                      onClick={() => statusMutation.mutate({ id: order.id, status: 3 })}
                      className="flex-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      Pha xong (Sẵn sàng)
                    </button>
                  )}
                  {order.status === 'Ready' && (
                    <button
                      type="button"
                      onClick={() => statusMutation.mutate({ id: order.id, status: 4 })}
                      className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-coffee-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-coffee-800"
                    >
                      <CheckCircle2 size={14} /> Hoàn tất đơn
                    </button>
                  )}

                  {order.paymentStatus !== 'Paid' && order.status !== 'Cancelled' && (
                    <button
                      type="button"
                      onClick={() => paymentMutation.mutate(order.id)}
                      className="inline-flex items-center gap-1 rounded-xl border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                    >
                      <CreditCard size={14} /> Thu tiền
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handlePrint(order)}
                    className="inline-flex items-center gap-1 rounded-xl border border-stone-200 px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
                  >
                    <Printer size={14} /> In bill
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {/* Sơ đồ trạng thái bàn */}
      <section className="rounded-3xl border border-stone-200 bg-white p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-stone-900">Sơ đồ trạng thái bàn</h2>
            <p className="text-xs text-stone-500">
              Bấm vào bàn để chuyển nhanh: Trống → Đang có khách → Đặt trước → Trống.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          {tables.map((t) => {
            const meta = TABLE_STATUS_META[t.status] || TABLE_STATUS_META.Available
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => handleCycleTable(t)}
                className={`rounded-2xl border p-3 text-left transition hover:shadow-sm ${meta.color}`}
              >
                <div className="font-bold text-sm">{t.name}</div>
                <div className="text-xs opacity-80">{t.capacity} chỗ</div>
                <div className="mt-2 inline-block rounded-full bg-white/70 px-2 py-0.5 text-[11px] font-semibold">
                  {meta.label}
                </div>
              </button>
            )
          })}
        </div>
      </section>

      {/* Modal tạo đơn nhanh tại quầy */}
      {quickOpen && (
        <QuickPosOrderModal
          tables={tables}
          onClose={() => setQuickOpen(false)}
          onCreated={() => {
            setQuickOpen(false)
            queryClient.invalidateQueries({ queryKey: queryKeys.posOrders({}) })
            queryClient.invalidateQueries({ queryKey: queryKeys.tables })
          }}
        />
      )}

      <PrintBill order={printOrder} />
    </div>
  )
}

function QuickPosOrderModal({ tables, onClose, onCreated }) {
  const { data: prodRes } = useQuery({
    queryKey: queryKeys.products({ pageSize: 100 }),
    queryFn: () => menuApi.getProducts({ pageSize: 100 }),
  })
  const raw = prodRes?.data
  const products = (Array.isArray(raw) ? raw : raw?.items || []).filter((p) => p.isAvailable !== false)

  const [lines, setLines] = useState([])
  const [orderType, setOrderType] = useState(1) // 1=TakeAway, 0=DineIn
  const [tableId, setTableId] = useState('')
  const [paymentMethod, setPaymentMethod] = useState(0)
  const [customerName, setCustomerName] = useState('Khách tại quầy')
  const [submitting, setSubmitting] = useState(false)

  const addProductLine = (product) => {
    const variant = product.variants?.find((v) => v.isDefault) || product.variants?.[0]
    if (!variant) return
    setLines((prev) => {
      const idx = prev.findIndex((l) => l.productVariantId === variant.id)
      if (idx >= 0) {
        return prev.map((l, i) => (i === idx ? { ...l, quantity: l.quantity + 1 } : l))
      }
      return [
        ...prev,
        {
          productVariantId: variant.id,
          name: `${product.name} (${variant.sizeName})`,
          price: variant.price,
          quantity: 1,
        },
      ]
    })
  }

  const total = lines.reduce((sum, l) => sum + l.price * l.quantity, 0)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (lines.length === 0) {
      toast.error('Vui lòng chọn ít nhất 1 món.')
      return
    }
    if (orderType === 0 && !tableId) {
      toast.error('Vui lòng chọn bàn.')
      return
    }
    setSubmitting(true)
    try {
      const res = await orderApi.createOrder({
        orderType,
        tableId: orderType === 0 ? tableId : null,
        paymentMethod,
        customerName: customerName.trim() || 'Khách tại quầy',
        items: lines.map((l) => ({
          productVariantId: l.productVariantId,
          quantity: l.quantity,
          iceLevel: '100%',
          sugarLevel: '100%',
          toppingIds: [],
        })),
      })
      toast.success(`Đã tạo đơn ${res.data.orderCode}!`)
      onCreated()
    } catch (err) {
      toast.error(err?.message || 'Không tạo được đơn.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-stone-900">Tạo đơn nhanh tại quầy</h2>
          <button type="button" onClick={onClose} className="rounded-lg p-1 hover:bg-stone-100">
            <X size={18} />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-52 overflow-y-auto pr-1">
          {products.map((p) => {
            const v = p.variants?.find((x) => x.isDefault) || p.variants?.[0]
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => addProductLine(p)}
                className="rounded-xl border border-stone-200 p-2.5 text-left hover:border-coffee-600 hover:bg-coffee-50 transition"
              >
                <div className="text-xs font-semibold text-stone-900 line-clamp-1">{p.name}</div>
                <div className="text-xs text-coffee-700 mt-0.5">{formatVnd(v?.price || 0)}</div>
              </button>
            )
          })}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 border-t border-stone-100 pt-3">
          {lines.length > 0 && (
            <div className="space-y-1.5 rounded-xl bg-stone-50 p-3 text-xs">
              {lines.map((l) => (
                <div key={l.productVariantId} className="flex items-center justify-between">
                  <span>
                    <strong>{l.quantity}x</strong> {l.name}
                  </span>
                  <div className="flex items-center gap-2">
                    <span>{formatVnd(l.price * l.quantity)}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setLines((prev) => prev.filter((x) => x.productVariantId !== l.productVariantId))
                      }
                      className="text-red-500 hover:underline"
                    >
                      Xóa
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <select
              value={orderType}
              onChange={(e) => setOrderType(Number(e.target.value))}
              className="rounded-xl border border-stone-300 px-3 py-2 text-sm"
            >
              <option value={1}>Mang đi</option>
              <option value={0}>Tại bàn</option>
            </select>
            {orderType === 0 && (
              <select
                value={tableId}
                onChange={(e) => setTableId(e.target.value)}
                className="rounded-xl border border-stone-300 px-3 py-2 text-sm"
              >
                <option value="">-- Chọn bàn --</option>
                {tables.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            )}
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(Number(e.target.value))}
              className="rounded-xl border border-stone-300 px-3 py-2 text-sm"
            >
              <option value={0}>Tiền mặt</option>
              <option value={1}>VietQR</option>
            </select>
          </div>

          <input
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Tên khách hàng"
            className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
          />

          <div className="flex items-center justify-between pt-2">
            <span className="font-bold text-stone-900">
              Tổng: <span className="text-coffee-700">{formatVnd(total)}</span>
            </span>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-coffee-700 px-5 py-2 text-sm font-semibold text-white hover:bg-coffee-800 disabled:opacity-50"
            >
              {submitting ? 'Đang tạo...' : 'Tạo đơn ngay'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
