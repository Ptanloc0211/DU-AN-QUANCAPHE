import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { Trash2 } from 'lucide-react'
import { orderApi } from '../../api/coffeeApi'
import { useCartStore } from '../../stores/cartStore'
import { useAuthStore } from '../../stores/authStore'
import { formatVnd } from '../../utils/format'

export default function CheckoutPage() {
  const { items, updateQuantity, removeItem, clearCart, getSubTotal } = useCartStore()
  const user = useAuthStore((s) => s.user)
  const navigate = useNavigate()

  const [orderType, setOrderType] = useState(0) // 0: DineIn, 1: TakeAway, 2: Delivery
  const [tableId, setTableId] = useState('')
  const [paymentMethod, setPaymentMethod] = useState(0) // 0: Cash, 1: VietQR
  const [voucherCode, setVoucherCode] = useState('')
  const [customerName, setCustomerName] = useState(user?.fullName || '')
  const [customerPhone, setCustomerPhone] = useState(user?.phoneNumber || '')
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [createdOrder, setCreatedOrder] = useState(null)

  const { data: tablesRes } = useQuery({
    queryKey: ['tables'],
    queryFn: orderApi.getTables,
  })
  const tables = tablesRes?.data || []
  const subTotal = getSubTotal()

  const handleCheckout = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const payload = {
        orderType: Number(orderType),
        tableId: Number(orderType) === 0 ? tableId || null : null,
        voucherCode: voucherCode.trim() || null,
        paymentMethod: Number(paymentMethod),
        note,
        deliveryAddress: Number(orderType) === 2 ? deliveryAddress : null,
        customerName,
        customerPhone,
        items: items.map((item) => ({
          productVariantId: item.productVariantId,
          quantity: item.quantity,
          iceLevel: item.iceLevel,
          sugarLevel: item.sugarLevel,
          note: item.note,
          toppingIds: item.toppingIds,
        })),
      }
      const res = await orderApi.createOrder(payload)
      clearCart()
      setCreatedOrder(res.data)
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  if (createdOrder) {
    return (
      <div className="max-w-lg mx-auto bg-white p-8 rounded-2xl border border-coffee-200 text-center">
        <h2 className="text-2xl font-bold text-emerald-700">Đặt đơn thành công!</h2>
        <p className="mt-2 text-stone-600">
          Mã đơn hàng: <strong className="text-coffee-900">{createdOrder.orderCode}</strong>
        </p>
        <p className="mt-1 text-stone-600">
          Tổng thanh toán: <strong>{formatVnd(createdOrder.totalAmount)}</strong>
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            onClick={() => navigate('/')}
            className="px-5 py-2.5 rounded-xl bg-coffee-700 text-white font-medium"
          >
            Về Menu
          </button>
          {user && (
            <button
              onClick={() => navigate('/orders')}
              className="px-5 py-2.5 rounded-xl border border-coffee-300 font-medium"
            >
              Xem đơn của tôi
            </button>
          )}
        </div>
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="text-center py-16 bg-white rounded-2xl border border-coffee-200">
        <p className="text-stone-500 mb-4">Giỏ hàng của bạn đang trống.</p>
        <button
          onClick={() => navigate('/')}
          className="px-5 py-2.5 rounded-xl bg-coffee-700 text-white font-medium"
        >
          Khám phá Menu
        </button>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 space-y-4">
        <h1 className="text-2xl font-bold text-coffee-900">Giỏ hàng</h1>
        {items.map((item) => {
          const toppingSum = (item.toppings || []).reduce((s, t) => s + t.price, 0)
          return (
            <div
              key={item.key}
              className="bg-white p-4 rounded-xl border border-coffee-200 flex items-center justify-between gap-4"
            >
              <div>
                <h3 className="font-bold text-coffee-900">
                  {item.productName} ({item.sizeName})
                </h3>
                <p className="text-xs text-stone-500">
                  Đá {item.iceLevel}% · Đường {item.sugarLevel}%
                  {item.toppings?.length > 0 &&
                    ` · Topping: ${item.toppings.map((t) => t.name).join(', ')}`}
                </p>
                {item.note && <p className="text-xs text-coffee-700 mt-1">Ghi chú: {item.note}</p>}
              </div>

              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => updateQuantity(item.key, item.quantity - 1)}
                    className="w-7 h-7 rounded border border-stone-300"
                  >
                    -
                  </button>
                  <span className="w-6 text-center text-sm font-semibold">{item.quantity}</span>
                  <button
                    onClick={() => updateQuantity(item.key, item.quantity + 1)}
                    className="w-7 h-7 rounded border border-stone-300"
                  >
                    +
                  </button>
                </div>
                <span className="font-bold text-coffee-700 w-24 text-right">
                  {formatVnd((item.unitPrice + toppingSum) * item.quantity)}
                </span>
                <button
                  onClick={() => removeItem(item.key)}
                  className="text-stone-400 hover:text-red-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          )
        })}
      </div>

      <form
        onSubmit={handleCheckout}
        className="bg-white p-6 rounded-2xl border border-coffee-200 h-fit space-y-4"
      >
        <h2 className="text-lg font-bold text-coffee-900">Thông tin đặt hàng</h2>
        {error && (
          <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm border border-red-200">
            {error}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium mb-1">Hình thức</label>
          <select
            value={orderType}
            onChange={(e) => setOrderType(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
          >
            <option value={0}>Uống tại bàn (Dine-in)</option>
            <option value={1}>Mang đi (Take-away)</option>
            <option value={2}>Giao hàng (Delivery)</option>
          </select>
        </div>

        {orderType === 0 && (
          <div>
            <label className="block text-sm font-medium mb-1">Chọn bàn</label>
            <select
              required
              value={tableId}
              onChange={(e) => setTableId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
            >
              <option value="">-- Chọn bàn --</option>
              {tables.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.capacity} chỗ - {t.status})
                </option>
              ))}
            </select>
          </div>
        )}

        {orderType === 2 && (
          <div>
            <label className="block text-sm font-medium mb-1">Địa chỉ giao hàng</label>
            <input
              type="text"
              required
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
            />
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium mb-1">Tên khách</label>
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">SĐT</label>
            <input
              type="text"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Mã Voucher (VD: CHAOQUAN10)</label>
          <input
            type="text"
            value={voucherCode}
            onChange={(e) => setVoucherCode(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm uppercase"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Thanh toán</label>
          <select
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
          >
            <option value={0}>Tiền mặt</option>
            <option value={1}>Chuyển khoản VietQR</option>
            <option value={2}>VNPay</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Ghi chú đơn hàng</label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
          />
        </div>

        <div className="pt-3 border-t border-stone-200 flex justify-between font-bold text-lg">
          <span>Tạm tính</span>
          <span className="text-coffee-700">{formatVnd(subTotal)}</span>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3 rounded-xl bg-coffee-700 text-white font-semibold hover:bg-coffee-900 transition disabled:opacity-50"
        >
          {submitting ? 'Đang tạo đơn...' : 'Xác nhận đặt đơn'}
        </button>
      </form>
    </div>
  )
}
