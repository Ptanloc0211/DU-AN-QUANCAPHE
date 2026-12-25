import { useQuery } from '@tanstack/react-query'
import { orderApi } from '../../api/coffeeApi'
import { formatVnd, ORDER_STATUS_META } from '../../utils/format'

export default function MyOrdersPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['my-orders'],
    queryFn: orderApi.getMyOrders,
    refetchInterval: 10000,
  })

  const orders = data?.data || []

  if (isLoading) {
    return <div className="text-center py-12 text-stone-500">Đang tải đơn hàng...</div>
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-coffee-900">Đơn hàng của tôi</h1>
      {orders.length === 0 ? (
        <div className="bg-white p-8 rounded-2xl border border-coffee-200 text-center text-stone-500">
          Bạn chưa có đơn hàng nào.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const statusInfo = ORDER_STATUS_META[order.status] || {
              label: order.status,
              color: 'bg-stone-100 text-stone-800',
            }
            return (
              <div
                key={order.id}
                className="bg-white p-5 rounded-2xl border border-coffee-200 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-100">
                  <div>
                    <span className="font-bold text-coffee-900">{order.orderCode}</span>
                    <span className="text-xs text-stone-500 ml-3">
                      {new Date(order.createdAt).toLocaleString('vi-VN')}
                    </span>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${statusInfo.color}`}>
                    {statusInfo.label}
                  </span>
                </div>

                <div className="py-3 space-y-1.5">
                  {order.items.map((item) => {
                    const toppingSum = (item.toppings || []).reduce(
                      (sum, t) => sum + t.toppingPrice,
                      0
                    )
                    return (
                      <div key={item.id} className="flex justify-between text-sm">
                        <span>
                          {item.quantity}x {item.productName} ({item.sizeName})
                          {item.toppings?.length > 0 &&
                            ` + ${item.toppings.map((t) => t.toppingName).join(', ')}`}
                        </span>
                        <span className="font-medium">
                          {formatVnd((item.unitPrice + toppingSum) * item.quantity)}
                        </span>
                      </div>
                    )
                  })}
                </div>

                <div className="pt-3 border-t border-stone-100 flex justify-between items-center text-sm">
                  <span className="text-stone-500">
                    {order.orderType} {order.tableName ? `· ${order.tableName}` : ''} ·{' '}
                    {order.paymentMethod}
                  </span>
                  <span className="text-base font-bold text-coffee-700">
                    Tổng: {formatVnd(order.totalAmount)}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
