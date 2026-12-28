import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useMutation } from '@tanstack/react-query'
import { Trash2, Plus, Minus, Tag, CheckCircle2, Copy, ArrowRight, ShoppingBag } from 'lucide-react'
import toast from 'react-hot-toast'
import { orderApi, voucherApi, queryKeys } from '../../api/coffeeApi'
import { useCartStore } from '../../stores/cartStore'
import { useAuthStore } from '../../stores/authStore'
import { buildVietQrUrl, formatVnd, isValidPhone } from '../../utils/format'
import EmptyState from '../../components/EmptyState'
import Spinner from '../../components/Spinner'

export default function CheckoutPage() {
  const items = useCartStore((s) => s.items)
  const savedTableId = useCartStore((s) => s.tableId)
  const updateQuantity = useCartStore((s) => s.updateQuantity)
  const removeItem = useCartStore((s) => s.removeItem)
  const clearCart = useCartStore((s) => s.clearCart)
  const subTotal = useCartStore((s) => s.getSubTotal())

  const user = useAuthStore((s) => s.user)

  const [orderType, setOrderType] = useState(savedTableId ? 0 : 1) // 0=DineIn, 1=TakeAway, 2=Delivery
  const [tableId, setTableId] = useState(savedTableId || '')
  const [paymentMethod, setPaymentMethod] = useState(0) // 0=Cash, 1=VietQR, 3=VNPay
  const [customerName, setCustomerName] = useState(user?.fullName || '')
  const [customerPhone, setCustomerPhone] = useState(user?.phoneNumber || '')
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [note, setNote] = useState('')

  const [voucherCode, setVoucherCode] = useState('')
  const [appliedVoucher, setAppliedVoucher] = useState(null)
  const [voucherLoading, setVoucherLoading] = useState(false)

  const [createdOrder, setCreatedOrder] = useState(null)

  const { data: tablesRes } = useQuery({
    queryKey: queryKeys.tables,
    queryFn: orderApi.getTables,
  })
  const tables = tablesRes?.data || []

  useEffect(() => {
    if (savedTableId) {
      setTableId(savedTableId)
      setOrderType(0)
    }
  }, [savedTableId])

  // Tự động tính lại voucher khi giỏ hàng thay đổi tổng tiền
  useEffect(() => {
    if (!appliedVoucher?.code) return
    if (subTotal <= 0) {
      setAppliedVoucher(null)
      return
    }
    let cancelled = false
    voucherApi
      .preview({ code: appliedVoucher.code, subTotal })
      .then((res) => {
        if (!cancelled) setAppliedVoucher(res.data)
      })
      .catch((err) => {
        if (!cancelled) {
          setAppliedVoucher(null)
          toast.error(err?.message || 'Mã giảm giá không còn đủ điều kiện áp dụng.')
        }
      })
    return () => {
      cancelled = true
    }
  }, [subTotal, appliedVoucher?.code])

  const handleApplyVoucher = async () => {
    const code = voucherCode.trim().toUpperCase()
    if (!code) {
      toast.error('Vui lòng nhập mã giảm giá.')
      return
    }
    setVoucherLoading(true)
    try {
      const res = await voucherApi.preview({ code, subTotal })
      setAppliedVoucher(res.data)
      toast.success(`Áp dụng mã ${res.data.code}: giảm ${formatVnd(res.data.discountAmount)}!`)
    } catch (err) {
      setAppliedVoucher(null)
      toast.error(err?.message || 'Mã giảm giá không hợp lệ.')
    } finally {
      setVoucherLoading(false)
    }
  }

  const createMutation = useMutation({
    mutationFn: (payload) => orderApi.createOrder(payload),
    onSuccess: (res) => {
      setCreatedOrder(res.data)
      clearCart()
      setAppliedVoucher(null)
      setVoucherCode('')
      toast.success(`Đặt hàng thành công! Mã đơn: ${res.data.orderCode}`)
    },
    onError: (err) => {
      toast.error(err?.message || 'Đặt hàng thất bại.')
    },
  })

  const discountAmount = appliedVoucher?.discountAmount || 0
  const totalAmount = Math.max(0, subTotal - discountAmount)

  const handlePlaceOrder = (e) => {
    e.preventDefault()
    if (items.length === 0) return
    if (orderType === 0 && !tableId) {
      toast.error('Vui lòng chọn bàn phục vụ.')
      return
    }
    if (orderType === 2 && !deliveryAddress.trim()) {
      toast.error('Vui lòng nhập địa chỉ giao hàng.')
      return
    }
    if (customerPhone.trim() && !isValidPhone(customerPhone)) {
      toast.error('Số điện thoại không hợp lệ (VD: 0901234567).')
      return
    }

    createMutation.mutate({
      orderType,
      tableId: orderType === 0 ? tableId : null,
      voucherCode: appliedVoucher?.code || null,
      paymentMethod,
      note: note.trim() || null,
      deliveryAddress: orderType === 2 ? deliveryAddress.trim() : null,
      customerName: customerName.trim() || null,
      customerPhone: customerPhone.trim() || null,
      items: items.map((item) => ({
        productVariantId: item.productVariantId,
        quantity: item.quantity,
        iceLevel: item.iceLevel,
        sugarLevel: item.sugarLevel,
        note: item.note || null,
        toppingIds: item.toppingIds || [],
      })),
    })
  }

  const copyText = (text, label) => {
    navigator.clipboard?.writeText(String(text))
    toast.success(`Đã sao chép ${label}`)
  }

  if (createdOrder) {
    const isVietQr = createdOrder.paymentMethod === 'VietQR'
    const qrUrl = isVietQr
      ? buildVietQrUrl({ amount: createdOrder.totalAmount, orderCode: createdOrder.orderCode })
      : null

    return (
      <div className="max-w-xl mx-auto rounded-3xl border border-stone-200 bg-white p-6 sm:p-8 shadow-sm text-center space-y-5">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
          <CheckCircle2 size={32} />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Đặt hàng thành công!</h1>
          <p className="mt-1 text-sm text-stone-500">
            Đơn hàng của bạn đã được chuyển tới quầy pha chế.
          </p>
        </div>

        <div className="rounded-2xl bg-stone-50 p-4 text-left text-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-stone-500">Mã đơn hàng</span>
            <span className="flex items-center gap-1.5 font-bold text-coffee-800">
              {createdOrder.orderCode}
              <button
                type="button"
                onClick={() => copyText(createdOrder.orderCode, 'mã đơn')}
                className="text-stone-400 hover:text-coffee-700"
                aria-label="Sao chép mã đơn"
              >
                <Copy size={14} />
              </button>
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-stone-500">Tổng thanh toán</span>
            <span className="flex items-center gap-1.5 font-bold text-coffee-700">
              {formatVnd(createdOrder.totalAmount)}
              <button
                type="button"
                onClick={() => copyText(createdOrder.totalAmount, 'số tiền')}
                className="text-stone-400 hover:text-coffee-700"
                aria-label="Sao chép số tiền"
              >
                <Copy size={14} />
              </button>
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-stone-500">Phương thức</span>
            <span className="font-medium text-stone-800">{createdOrder.paymentMethod}</span>
          </div>
        </div>

        {isVietQr && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 space-y-3">
            <p className="text-sm font-semibold text-amber-900">
              Quét mã VietQR để thanh toán nhanh
            </p>
            <img
              src={qrUrl}
              alt={`Mã VietQR cho đơn ${createdOrder.orderCode}`}
              className="mx-auto w-56 rounded-xl border border-white shadow"
            />
            <p className="text-xs text-stone-600">
              Nội dung chuyển khoản: <strong>THANHTOAN {createdOrder.orderCode}</strong>
            </p>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <Link
            to={`/track/${createdOrder.orderCode}`}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-coffee-700 py-2.5 px-4 text-sm font-semibold text-white hover:bg-coffee-800"
          >
            Theo dõi đơn real-time <ArrowRight size={16} />
          </Link>
          <Link
            to="/"
            className="flex-1 rounded-xl border border-stone-300 py-2.5 px-4 text-sm font-semibold text-stone-700 hover:bg-stone-50"
          >
            Tiếp tục đặt món
          </Link>
        </div>
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={ShoppingBag}
        title="Giỏ hàng đang trống"
        description="Hãy chọn những ly cà phê và trà yêu thích từ thực đơn của Roast & Brew nhé."
        action={
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-xl bg-coffee-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-coffee-800"
          >
            Khám phá thực đơn
          </Link>
        }
      />
    )
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Cột trái: Danh sách món trong giỏ */}
      <section className="lg:col-span-7 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-stone-900">Giỏ hàng của bạn</h1>
          <button
            type="button"
            onClick={clearCart}
            className="text-xs font-medium text-red-600 hover:underline"
          >
            Xóa tất cả
          </button>
        </div>

        <div className="space-y-3">
          {items.map((item) => {
            const toppingSum = (item.toppings || []).reduce((s, t) => s + (t.price || 0), 0)
            const linePrice = (item.unitPrice + toppingSum) * item.quantity

            return (
              <div
                key={item.key}
                className="flex gap-3.5 rounded-2xl border border-stone-200 bg-white p-3.5 shadow-xs"
              >
                {item.imageUrl && (
                  <img
                    src={item.imageUrl}
                    alt={item.productName}
                    className="h-20 w-20 rounded-xl object-cover shrink-0 bg-stone-100"
                  />
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-semibold text-stone-900 truncate">
                      {item.productName}{' '}
                      <span className="text-xs font-normal text-stone-500">({item.sizeName})</span>
                    </h2>
                    <button
                      type="button"
                      onClick={() => removeItem(item.key)}
                      aria-label={`Xóa ${item.productName}`}
                      className="text-stone-400 hover:text-red-600"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  <p className="mt-0.5 text-xs text-stone-500">
                    Đá {item.iceLevel} • Đường {item.sugarLevel}
                  </p>
                  {item.toppings?.length > 0 && (
                    <p className="text-xs text-coffee-700">
                      + {item.toppings.map((t) => t.name).join(', ')}
                    </p>
                  )}
                  {item.note && <p className="text-xs italic text-stone-400">“{item.note}”</p>}

                  <div className="mt-2.5 flex items-center justify-between">
                    <div className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 p-0.5">
                      <button
                        type="button"
                        aria-label="Giảm số lượng"
                        onClick={() => updateQuantity(item.key, item.quantity - 1)}
                        className="rounded p-1 hover:bg-stone-100"
                      >
                        <Minus size={14} />
                      </button>
                      <span className="w-6 text-center text-xs font-semibold">{item.quantity}</span>
                      <button
                        type="button"
                        aria-label="Tăng số lượng"
                        onClick={() => updateQuantity(item.key, item.quantity + 1)}
                        className="rounded p-1 hover:bg-stone-100"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                    <span className="font-bold text-sm text-coffee-800">{formatVnd(linePrice)}</span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Cột phải: Thông tin thanh toán */}
      <section className="lg:col-span-5">
        <form
          onSubmit={handlePlaceOrder}
          className="rounded-3xl border border-stone-200 bg-white p-5 sm:p-6 shadow-sm space-y-5 lg:sticky lg:top-20"
        >
          <h2 className="text-lg font-bold text-stone-900">Thông tin đặt hàng</h2>

          {/* Hình thức phục vụ */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-500 mb-2">
              Hình thức
            </p>
            <div className="grid grid-cols-3 gap-2">
              {[
                { val: 0, label: 'Tại bàn' },
                { val: 1, label: 'Mang đi' },
                { val: 2, label: 'Giao hàng' },
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => setOrderType(opt.val)}
                  className={`rounded-xl border py-2 text-xs font-semibold transition ${
                    orderType === opt.val
                      ? 'border-coffee-700 bg-coffee-700 text-white'
                      : 'border-stone-200 text-stone-700 hover:bg-stone-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {orderType === 0 && (
            <div>
              <label htmlFor="table-select" className="block text-xs font-semibold text-stone-600 mb-1">
                Chọn bàn
              </label>
              <select
                id="table-select"
                value={tableId}
                onChange={(e) => setTableId(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-coffee-600 focus:outline-none"
              >
                <option value="">-- Chọn bàn đang ngồi --</option>
                {tables.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.tableCode} • {t.capacity} chỗ)
                  </option>
                ))}
              </select>
            </div>
          )}

          {orderType === 2 && (
            <div>
              <label htmlFor="delivery-address" className="block text-xs font-semibold text-stone-600 mb-1">
                Địa chỉ giao hàng *
              </label>
              <input
                id="delivery-address"
                type="text"
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                placeholder="Số nhà, đường, phường/quận..."
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-coffee-600 focus:outline-none"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="cust-name" className="block text-xs font-semibold text-stone-600 mb-1">
                Tên khách hàng
              </label>
              <input
                id="cust-name"
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Nguyễn Văn A"
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-coffee-600 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="cust-phone" className="block text-xs font-semibold text-stone-600 mb-1">
                Số điện thoại
              </label>
              <input
                id="cust-phone"
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="0901234567"
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-coffee-600 focus:outline-none"
              />
            </div>
          </div>

          {/* Phương thức thanh toán */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-500 mb-2">
              Thanh toán
            </p>
            <div className="grid grid-cols-3 gap-2">
              {[
                { val: 0, label: 'Tiền mặt' },
                { val: 1, label: 'VietQR' },
                { val: 3, label: 'VNPay' },
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => setPaymentMethod(opt.val)}
                  className={`rounded-xl border py-2 text-xs font-semibold transition ${
                    paymentMethod === opt.val
                      ? 'border-coffee-700 bg-coffee-50 text-coffee-900'
                      : 'border-stone-200 text-stone-700 hover:bg-stone-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Mã giảm giá */}
          <div>
            <label htmlFor="voucher-input" className="block text-xs font-semibold text-stone-600 mb-1">
              Mã giảm giá (VD: CHAOQUAN10, COFFEE20)
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                <input
                  id="voucher-input"
                  type="text"
                  value={voucherCode}
                  onChange={(e) => setVoucherCode(e.target.value.toUpperCase())}
                  placeholder="Nhập mã voucher"
                  className="w-full rounded-xl border border-stone-300 pl-9 pr-3 py-2 text-sm uppercase focus:border-coffee-600 focus:outline-none"
                />
              </div>
              <button
                type="button"
                disabled={voucherLoading}
                onClick={handleApplyVoucher}
                className="rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
              >
                {voucherLoading ? '...' : 'Áp dụng'}
              </button>
            </div>
            {appliedVoucher && (
              <div className="mt-1.5 flex items-center justify-between text-xs text-emerald-700">
                <span>
                  Đã áp dụng <strong>{appliedVoucher.code}</strong> (-{formatVnd(appliedVoucher.discountAmount)})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setAppliedVoucher(null)
                    setVoucherCode('')
                  }}
                  className="underline text-stone-500"
                >
                  Gỡ mã
                </button>
              </div>
            )}
          </div>

          <div>
            <label htmlFor="order-note" className="block text-xs font-semibold text-stone-600 mb-1">
              Ghi chú đơn hàng
            </label>
            <input
              id="order-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Gọi trước khi giao, không lấy ống hút..."
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-coffee-600 focus:outline-none"
            />
          </div>

          {/* Tổng kết tiền */}
          <div className="border-t border-stone-200 pt-4 space-y-2 text-sm">
            <div className="flex justify-between text-stone-600">
              <span>Tạm tính</span>
              <span>{formatVnd(subTotal)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Giảm giá ({appliedVoucher.code})</span>
                <span>-{formatVnd(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-bold text-stone-900 pt-1">
              <span>Thành tiền</span>
              <span className="text-coffee-700">{formatVnd(totalAmount)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={createMutation.isPending}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-coffee-700 py-3 text-sm font-semibold text-white hover:bg-coffee-800 disabled:opacity-60 transition"
          >
            {createMutation.isPending ? <Spinner size="sm" /> : 'Xác nhận đặt hàng'}
          </button>
        </form>
      </section>
    </div>
  )
}
