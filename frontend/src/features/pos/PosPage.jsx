import { useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as signalR from '@microsoft/signalr'
import { orderApi } from '../../api/coffeeApi'
import { useAuthStore } from '../../stores/authStore'
import { formatVnd, ORDER_STATUS_META } from '../../utils/format'

const NEXT_STATUS_ACTION = {
  Pending: { label: 'Xac nhan don', next: 1 },
  Confirmed: { label: 'Bat dau pha che', next: 2 },
  Brewing: { label: 'Bao san sang', next: 3 },
  Ready: { label: 'Hoan tat & Thu tien', next: 4 },
}

export default function PosPage() {
  const queryClient = useQueryClient()
  const accessToken = useAuthStore((s) => s.accessToken)

  const { data, isLoading } = useQuery({
    queryKey: ['pos-orders'],
    queryFn: () => orderApi.getOrders(),
  })

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => orderApi.updateStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pos-orders'] })
    },
  })

  useEffect(() => {
    const hubUrl = import.meta.env.VITE_HUB_URL || 'http://localhost:5000/hubs/orders'
    const connection = new signalR.HubConnectionBuilder()
      .withUrl(hubUrl, { accessTokenFactory: () => accessToken || '' })
      .withAutomaticReconnect()
      .build()

    connection.on('OrderCreated', () => {
      queryClient.invalidateQueries({ queryKey: ['pos-orders'] })
    })
    connection.on('OrderStatusUpdated', () => {
      queryClient.invalidateQueries({ queryKey: ['pos-orders'] })
    })

    connection
      .start()
      .then(() => connection.invoke('JoinStaffRoom'))
      .catch(() => {})

    return () => {
      connection.stop()
    }
  }, [accessToken, queryClient])

  const orders = data?.data || []

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-coffee-900">Man hinh Quay POS &amp; Pha che</h1>
          <p className="text-sm text-stone-500">Tu dong cap nhat don hang real-time qua SignalR</p>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-stone-500">Dang tai danh sach don...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {orders.map((order) => {
            const statusMeta = ORDER_STATUS_META[order.status] || {
              label: order.status,
              color: 'bg-stone-100 text-stone-800',
            }
            const nextAction = NEXT_STATUS_ACTION[order.status]

            return (
              <div
                key={order.id}
                className="bg-white p-5 rounded-2xl border border-coffee-200 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-bold text-coffee-900">{order.orderCode}</span>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${statusMeta.color}`}>
                      {statusMeta.label}
                    </span>
                  </div>

                  <div className="text-xs text-stone-500 mb-3">
                    {order.orderType} {order.tableName ? `· ${order.tableName}` : ''} ·{' '}
                    {order.customerName || 'Khach vang lai'}
                  </div>

                  <div className="space-y-2 border-t border-b border-stone-100 py-3">
                    {order.items.map((item) => (
                      <div key={item.id} className="text-sm">
                        <div className="font-medium">
                          {item.quantity}x {item.productName} ({item.sizeName})
                        </div>
                        <div className="text-xs text-stone-500">
                          Da {item.iceLevel}% · Duong {item.sugarLevel}%
                          {item.toppings?.length > 0 &&
                            ` · ${item.toppings.map((t) => t.toppingName).join(', ')}`}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-4">
                  <div className="flex justify-between font-bold text-sm mb-3">
                    <span>Tong tien</span>
                    <span className="text-coffee-700">{formatVnd(order.totalAmount)}</span>
                  </div>

                  <div className="flex gap-2">
                    {nextAction && (
                      <button
                        onClick={() =>
                          statusMutation.mutate({ id: order.id, status: nextAction.next })
                        }
                        disabled={statusMutation.isPending}
                        className="flex-1 py-2 rounded-xl bg-coffee-700 text-white text-sm font-medium hover:bg-coffee-900 transition"
                      >
                        {nextAction.label}
                      </button>
                    )}
                    {order.status !== 'Completed' && order.status !== 'Cancelled' && (
                      <button
                        onClick={() => statusMutation.mutate({ id: order.id, status: 5 })}
                        className="px-3 py-2 rounded-xl border border-red-200 text-red-600 text-sm hover:bg-red-50"
                      >
                        Huy
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
