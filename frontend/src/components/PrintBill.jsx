import { formatDateTime, formatVnd, ORDER_TYPE_LABEL } from '../utils/format'

export default function PrintBill({ order }) {
  if (!order) return null

  return (
    <div id="printable-bill" className="hidden print:block">
      <div className="text-center">
        <h2 className="text-base font-bold">ROAST &amp; BREW — QUANCAPHE</h2>
        <p className="text-[11px]">783 Phạm Hữu Lầu, TP. Cao Lãnh, Đồng Tháp</p>
        <p className="text-[11px]">Hotline: 0901 234 567</p>
        <hr className="my-2 border-dashed border-black" />
        <h3 className="text-sm font-bold">HÓA ĐƠN THANH TOÁN</h3>
        <p className="text-[11px]">Mã đơn: {order.orderCode}</p>
        <p className="text-[11px]">Thời gian: {formatDateTime(order.createdAt)}</p>
        <p className="text-[11px]">
          Hình thức: {ORDER_TYPE_LABEL[order.orderType] || order.orderType}
          {order.tableName ? ` (${order.tableName})` : ''}
        </p>
      </div>

      <hr className="my-2 border-dashed border-black" />
      <table className="w-full text-[11px]">
        <thead>
          <tr className="border-b border-black text-left">
            <th className="py-1">Món</th>
            <th className="py-1 text-center">SL</th>
            <th className="py-1 text-right">Thành tiền</th>
          </tr>
        </thead>
        <tbody>
          {(order.items || []).map((item, idx) => {
            const topSum = (item.toppings || []).reduce((s, t) => s + (t.toppingPrice || 0), 0)
            return (
              <tr key={item.id || idx} className="border-b border-dotted border-stone-400">
                <td className="py-1 pr-1">
                  <div className="font-semibold">
                    {item.productName} ({item.sizeName})
                  </div>
                  <div className="text-[10px]">
                    Đá {item.iceLevel}% · Đường {item.sugarLevel}%
                    {item.toppings?.length
                      ? ` · +${item.toppings.map((t) => t.toppingName).join(', ')}`
                      : ''}
                  </div>
                  {item.note && <div className="text-[10px] italic">Ghi chú: {item.note}</div>}
                </td>
                <td className="py-1 text-center align-top">{item.quantity}</td>
                <td className="py-1 text-right align-top">
                  {formatVnd((item.unitPrice + topSum) * item.quantity)}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>

      <div className="mt-2 space-y-1 text-[11px]">
        <div className="flex justify-between">
          <span>Tạm tính:</span>
          <span>{formatVnd(order.subTotal)}</span>
        </div>
        {order.discountAmount > 0 && (
          <div className="flex justify-between">
            <span>Giảm giá:</span>
            <span>-{formatVnd(order.discountAmount)}</span>
          </div>
        )}
        <div className="flex justify-between border-t border-black pt-1 text-xs font-bold">
          <span>TỔNG CỘNG:</span>
          <span>{formatVnd(order.totalAmount)}</span>
        </div>
        <div className="flex justify-between">
          <span>Thanh toán:</span>
          <span>
            {order.paymentMethod} ({order.paymentStatus === 'Paid' ? 'Đã thu' : 'Chưa thu'})
          </span>
        </div>
      </div>

      <hr className="my-2 border-dashed border-black" />
      <p className="text-center text-[11px]">Cảm ơn quý khách và hẹn gặp lại!</p>
    </div>
  )
}
