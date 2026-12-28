import { useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { RotateCcw, XCircle, Receipt, ExternalLink } from 'lucide-react'
import toast from 'react-hot-toast'
import { menuApi, orderApi, queryKeys } from '../../api/coffeeApi'
import { useCartStore } from '../../stores/cartStore'
import { createOrderHubConnection } from '../../utils/signalrClient'
import { formatDateTime, formatVnd, ORDER_STATUS_META, ORDER_STEPS, ORDER_TYPE_LABEL } from '../../utils/format'
import Spinner from '../../components/Spinner'
import ErrorState from '../../components/ErrorState'
import EmptyState from '../../components/EmptyState'

export default function MyOrdersPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const addManyItems = useCartStore((s) => s.addManyItems)

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: queryKeys.myOrders,
    queryFn: orderApi.getMyOrders,
  })

  const orders = data?.data || []
  const orderCodesRef = useRef(new Set())
  orderCodesRef.current = new Set(orders.map((o) => o.orderCode))

  // SignalR cập nhật trạng thái đơn real-time
  useEffect(() => {
    const conn = createOrderHubConnection()
    let mounted = true

    conn.on('OrderStatusUpdated', (updated) => {
      if (!mounted) return
      if (updated?.orderCode && orderCodesRef.current.has(updated.orderCode)) {
        const meta = ORDER_STATUS_META[updated.status]
        toast.success(`Đơn ${updated.orderCode}: ${meta?.label || updated.status}`)
        queryClient.invalidateQueries({ queryKey: queryKeys.myOrders })
      }
    })

    conn
      .start()
      .then(() => {
        orders.forEach((o) => {
          if (o.status !== 'Completed' && o.status !== 'Cancelled') {
            conn.invoke('JoinOrderRoom', o.orderCode).catch(() => {})
          }
        })
      })
      .catch(() => {})

    return () => {
      mounted = false
      conn.stop().catch(() => {})
    }
  }, [orders.length, queryClient])

  const cancelMutation = useMutation({
    mutationFn: (id) => orderApi.cancelOrder(id),
    onSuccess: () => {
      toast.success('Đã hủy đơn hàng.')
      queryClient.invalidateQueries({ queryKey: queryKeys.myOrders })
    },
    onError: (err) => toast.error(err?.message || 'Không thể hủy đơn.'),
  })

  const handleReorder = async (order) => {
    try {
      const [prodRes, topRes] = await Promise.all([
        menuApi.getProducts({ pageSize: 200 }),
        menuApi.getToppings(),
      ])
      const raw = prodRes?.data
      const products = Array.isArray(raw) ? raw : raw?.items || []
      const toppings = topRes?.data || []

      const toAdd = []
      for (const item of order.items || []) {
        const prod = products.find((p) => p.name === item.productName)
        const variant = prod?.variants?.find((v) => v.sizeName === item.sizeName) || prod?.variants?.[0]
        if (!prod || !variant || prod.isAvailable === false) continue

        const matchedToppings = (item.toppings || [])
          .map((t) => toppings.find((x) => x.name === t.toppingName))
          .filter(Boolean)

        toAdd.push({
          productId: prod.id,
          productName: prod.name,
          imageUrl: prod.imageUrl,
          productVariantId: variant.id,
          sizeName: variant.sizeName,
          unitPrice: variant.price,
          iceLevel: item.iceLevel || '100%',
          sugarLevel: item.sugarLevel || '100%',
          toppingIds: matchedToppings.map((t) => t.id),
          toppings: matchedToppings.map((t) => ({ id: t.id, name: t.name, price: t.price })),
          note: item.note || '',
          quantity: item.quantity,
        })
      }

      if (toAdd.length === 0) {
        toast.error('Các món trong đơn cũ hiện không còn bán.')
        return
      }
      addManyItems(toAdd)
      toast.success(`Đã thêm ${toAdd.length} món vào giỏ hàng!`)
      navigate('/checkout')
    } catch {
      toast.error('Không thể đặt lại đơn hàng.')
    }
  }

  if (isLoading) return <Spinner label="Đang tải lịch sử đơn hàng..." />
  if (isError) return <ErrorState message={error?.message} onRetry={refetch} />

  if (orders.length === 0) {
    return (
      <EmptyState
        icon={Receipt}
        title="Bạn chưa có đơn hàng nào"
        description="Hãy đặt ly cà phê đầu tiên để tích điểm thành viên nhé."
        action={
          <Link
            to="/"
            className="rounded-xl bg-coffee-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-coffee-800"
          >
            Xem thực đơn
          </Link>
        }
      />
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Đơn hàng của tôi</h1>
          <p className="text-sm text-stone-500">Trạng thái được cập nhật tự động theo thời gian thực.</p>
        </div>
        <Link to="/track" className="text-sm font-medium text-coffee-700 hover:underline">
          Tra cứu theo mã đơn →
        </Link>
      </div>

      <div className="space-y-4">
        {orders.map((order) => {
          const meta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.Pending
          const activeStep = meta.step

          return (
            <article
              key={order.id}
              className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-stone-900">{order.orderCode}</span>
                    <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.color}`}>
                      {meta.label}
                    </span>
                  </div>
                  <p className="text-xs text-stone-500 mt-0.5">
                    {formatDateTime(order.createdAt)} • {ORDER_TYPE_LABEL[order.orderType] || order.orderType}
                    {order.tableName ? ` (${order.tableName})` : ''}
                  </p>
                </div>

                <div className="text-right">
                  <div className="font-bold text-coffee-700">{formatVnd(order.totalAmount)}</div>
                  <div className="text-xs text-stone-500">
                    {order.paymentMethod} • {order.paymentStatus === 'Paid' ? 'Đã thanh toán' : 'Chưa thanh toán'}
                  </div>
                </div>
              </div>

              {/* Thanh tiến trình 5 bước */}
              {order.status !== 'Cancelled' && (
                <div className="grid grid-cols-5 gap-1.5">
                  {ORDER_STEPS.map((st, idx) => {
                    const done = idx <= activeStep
                    return (
                      <div key={st} className="text-center">
                        <div
                          className={`h-1.5 rounded-full transition ${
                            done ? 'bg-coffee-700' : 'bg-stone-200'
                          }`}
                        />
                        <span
                          className={`mt-1 block text-[11px] ${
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

              {/* Danh sách món */}
              <ul className="space-y-1.5 text-sm">
                {(order.items || []).map((item) => (
                  <li key={item.id} className="flex justify-between gap-2 text-stone-700">
                    <span>
                      <strong>{item.quantity}x</strong> {item.productName} ({item.sizeName})
                      <span className="text-xs text-stone-400">
                        {' '}
                        • Đá {item.iceLevel}, Đường {item.sugarLevel}
                      </span>
                      {item.toppings?.length > 0 && (
                        <span className="text-xs text-coffee-700">
                          {' '}
                          + {item.toppings.map((t) => t.toppingName).join(', ')}
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 font-medium">
                      {formatVnd(
                        (item.unitPrice +
                          (item.toppings || []).reduce((s, t) => s + (t.toppingPrice || 0), 0)) *
                          item.quantity
                      )}
                    </span>
                  </li>
                ))}
              </ul>

              {/* Hành động */}
              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-stone-100">
                <Link
                  to={`/track/${order.orderCode}`}
                  className="inline-flex items-center gap-1 rounded-xl border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
                >
                  <ExternalLink size={14} /> Chi tiết
                </Link>
                <button
                  type="button"
                  onClick={() => handleReorder(order)}
                  className="inline-flex items-center gap-1 rounded-xl border border-coffee-300 bg-coffee-50 px-3 py-1.5 text-xs font-semibold text-coffee-800 hover:bg-coffee-100"
                >
                  <RotateCcw size={14} /> Đặt lại
                </button>
                {order.status === 'Pending' && (
                  <button
                    type="button"
                    disabled={cancelMutation.isPending}
                    onClick={() => cancelMutation.mutate(order.id)}
                    className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                  >
                    <XCircle size={14} /> Hủy đơn
                  </button>
                )}
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}
