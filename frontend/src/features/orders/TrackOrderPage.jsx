import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Search, XCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import { orderApi, queryKeys } from '../../api/coffeeApi'
import { createOrderHubConnection } from '../../utils/signalrClient'
import {
  buildVietQrUrl,
  formatDateTime,
  formatVnd,
  ORDER_STATUS_META,
  ORDER_STEPS,
  ORDER_TYPE_LABEL,
} from '../../utils/format'
import Spinner from '../../components/Spinner'
import ErrorState from '../../components/ErrorState'

export default function TrackOrderPage() {
  const { orderCode = '' } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [inputCode, setInputCode] = useState(orderCode)

  useEffect(() => {
    setInputCode(orderCode)
  }, [orderCode])

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: queryKeys.trackOrder(orderCode),
    queryFn: () => orderApi.trackOrder(orderCode),
    enabled: Boolean(orderCode),
  })

  const order = data?.data

  useEffect(() => {
    if (!orderCode) return
    const conn = createOrderHubConnection()
    let mounted = true

    conn.on('OrderStatusUpdated', (updated) => {
      if (!mounted) return
      if (updated?.orderCode?.toUpperCase() === orderCode.toUpperCase()) {
        const meta = ORDER_STATUS_META[updated.status]
        toast.success(`Trạng thái mới: ${meta?.label || updated.status}`)
        queryClient.invalidateQueries({ queryKey: queryKeys.trackOrder(orderCode) })
      }
    })

    conn
      .start()
      .then(() => conn.invoke('JoinOrderRoom', orderCode).catch(() => {}))
      .catch(() => {})

    return () => {
      mounted = false
      conn.stop().catch(() => {})
    }
  }, [orderCode, queryClient])

  const cancelMutation = useMutation({
    mutationFn: (id) => orderApi.cancelOrder(id),
    onSuccess: () => {
      toast.success('Đã hủy đơn hàng.')
      queryClient.invalidateQueries({ queryKey: queryKeys.trackOrder(orderCode) })
    },
    onError: (err) => toast.error(err?.message || 'Không thể hủy đơn.'),
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    const clean = inputCode.trim().toUpperCase()
    if (!clean) return
    navigate(`/track/${encodeURIComponent(clean)}`)
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-xs">
        <h1 className="text-2xl font-bold text-stone-900">Tra cứu đơn hàng</h1>
        <p className="mt-1 text-sm text-stone-500">
          Nhập mã đơn hàng (VD: <code className="font-mono">ORD-20260401-001</code>) để xem tiến độ pha chế trực tiếp.
        </p>
        <form onSubmit={handleSubmit} className="mt-4 flex gap-2">
          <div className="relative flex-1">
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value)}
              placeholder="Nhập mã đơn hàng..."
              className="w-full rounded-xl border border-stone-300 pl-10 pr-4 py-2.5 text-sm uppercase focus:border-coffee-600 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-coffee-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-coffee-800"
          >
            Tra cứu
          </button>
        </form>
      </div>

      {orderCode && isLoading && <Spinner label="Đang tìm thông tin đơn hàng..." />}
      {orderCode && isError && (
        <ErrorState message={error?.message || 'Không tìm thấy đơn hàng.'} onRetry={refetch} />
      )}

      {order && (
        <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-stone-900">{order.orderCode}</h2>
              <p className="text-xs text-stone-500">
                {formatDateTime(order.createdAt)} • {ORDER_TYPE_LABEL[order.orderType] || order.orderType}
                {order.tableName ? ` (${order.tableName})` : ''}
              </p>
            </div>
            <span
              className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                (ORDER_STATUS_META[order.status] || ORDER_STATUS_META.Pending).color
              }`}
            >
              {(ORDER_STATUS_META[order.status] || ORDER_STATUS_META.Pending).label}
            </span>
          </div>

          {order.status !== 'Cancelled' && (
            <div className="grid grid-cols-5 gap-2">
              {ORDER_STEPS.map((st, idx) => {
                const currentStep = (ORDER_STATUS_META[order.status] || ORDER_STATUS_META.Pending).step
                const done = idx <= currentStep
                return (
                  <div key={st} className="text-center">
                    <div className={`h-2 rounded-full ${done ? 'bg-coffee-700' : 'bg-stone-200'}`} />
                    <span
                      className={`mt-1.5 block text-[11px] ${
                        done ? 'font-semibold text-coffee-800' : 'text-stone-400'
                      }`}
                    >
                      {ORDER_STATUS_META[st].label}
                    </span>
                  </div>
                )
              })}
            </div>
          )}

          <div className="space-y-2 text-sm">
            {(order.items || []).map((item) => (
              <div key={item.id} className="flex justify-between">
                <span>
                  <strong>{item.quantity}x</strong> {item.productName} ({item.sizeName})
                  {item.toppings?.length > 0 && (
                    <span className="text-xs text-coffee-700">
                      {' '}
                      + {item.toppings.map((t) => t.toppingName).join(', ')}
                    </span>
                  )}
                </span>
                <span className="font-medium">
                  {formatVnd(
                    (item.unitPrice +
                      (item.toppings || []).reduce((s, t) => s + (t.toppingPrice || 0), 0)) *
                      item.quantity
                  )}
                </span>
              </div>
            ))}
          </div>

          <div className="border-t border-stone-100 pt-3 flex justify-between font-bold text-stone-900">
            <span>Tổng cộng</span>
            <span className="text-coffee-700">{formatVnd(order.totalAmount)}</span>
          </div>

          {order.paymentMethod === 'VietQR' && order.paymentStatus !== 'Paid' && order.status !== 'Cancelled' && (
            <div className="rounded-2xl bg-amber-50 p-4 text-center space-y-2">
              <p className="text-xs font-semibold text-amber-900">Quét mã VietQR để hoàn tất thanh toán</p>
              <img
                src={buildVietQrUrl({ amount: order.totalAmount, orderCode: order.orderCode })}
                alt="VietQR"
                className="mx-auto w-48 rounded-xl border bg-white"
              />
            </div>
          )}

          {order.status === 'Pending' && (
            <div className="flex justify-end">
              <button
                type="button"
                disabled={cancelMutation.isPending}
                onClick={() => cancelMutation.mutate(order.id)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
              >
                <XCircle size={15} /> Hủy đơn hàng
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
