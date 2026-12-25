import { Printer, X } from 'lucide-react'
import { formatVnd, ORDER_TYPE_LABELS, PAYMENT_STATUS_META } from '../../utils/format'
import { computeOrderItemLineTotal } from './posHelpers'

export default function PosReceiptModal({ order, onClose }) {
  if (!order) return null

  const paymentMeta = PAYMENT_STATUS_META[order.paymentStatus] || {
    label: order.paymentStatus,
    color: 'bg-stone-100 text-stone-700',
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 relative shadow-xl">
        <button
          onClick={onClose}
          className="no-print absolute top-4 right-4 p-1.5 rounded-full hover:bg-stone-100"
          aria-label="Đóng"
        >
          <X className="w-5 h-5" />
        </button>

        <div id="pos-print-receipt" className="text-stone-800 text-sm">
          <div className="text-center border-b border-dashed border-stone-300 pb-3">
            <h2 className="text-lg font-bold tracking-wide text-coffee-900">ROAST &amp; BREW</h2>
            <p className="text-xs text-stone-500">Hóa đơn bán hàng tại quầy</p>
            <p className="text-xs font-semibold mt-1">{order.orderCode}</p>
            <p className="text-xs text-stone-500">
              {new Date(order.createdAt).toLocaleString('vi-VN')}
            </p>
          </div>

          <div className="py-3 border-b border-dashed border-stone-300 space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="text-stone-500">Hình thức:</span>
              <span className="font-medium">
                {ORDER_TYPE_LABELS[order.orderType] || order.orderType}
                {order.tableName ? ` (${order.tableName})` : ''}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-500">Khách hàng:</span>
              <span className="font-medium">{order.customerName || 'Khách vãng lai'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-500">Thanh toán:</span>
              <span className="font-medium">
                {order.paymentMethod} · {paymentMeta.label}
              </span>
            </div>
          </div>

          <div className="py-3 border-b border-dashed border-stone-300 space-y-2">
            {order.items.map((item) => (
              <div key={item.id}>
                <div className="flex justify-between font-medium">
                  <span>
                    {item.quantity}x {item.productName} ({item.sizeName})
                  </span>
                  <span>{formatVnd(computeOrderItemLineTotal(item))}</span>
                </div>
                <div className="text-xs text-stone-500">
                  Đá {item.iceLevel}% · Đường {item.sugarLevel}%
                  {item.toppings?.length > 0 &&
                    ` · ${item.toppings.map((t) => t.toppingName).join(', ')}`}
                </div>
                {item.note && <div className="text-xs italic text-stone-500">Ghi chú: {item.note}</div>}
              </div>
            ))}
          </div>

          <div className="py-3 space-y-1 text-sm">
            <div className="flex justify-between text-stone-600">
              <span>Tạm tính</span>
              <span>{formatVnd(order.subTotal)}</span>
            </div>
            {order.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Giảm giá</span>
                <span>-{formatVnd(order.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-base text-coffee-900 pt-1">
              <span>Tổng thanh toán</span>
              <span>{formatVnd(order.totalAmount)}</span>
            </div>
          </div>

          {order.note && (
            <div className="text-xs text-stone-500 border-t border-dashed border-stone-300 pt-2">
              Ghi chú đơn: {order.note}
            </div>
          )}

          <p className="text-center text-xs text-stone-500 mt-4">
            Cảm ơn quý khách &amp; hẹn gặp lại!
          </p>
        </div>

        <div className="no-print mt-5 flex gap-2">
          <button
            onClick={() => window.print()}
            className="flex-1 py-2.5 rounded-xl bg-coffee-700 text-white font-semibold hover:bg-coffee-900 transition flex items-center justify-center gap-2"
          >
            <Printer className="w-4 h-4" />
            <span>In hóa đơn</span>
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-stone-300 text-sm font-medium hover:bg-stone-50"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  )
}
