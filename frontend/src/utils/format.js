export const formatVnd = (amount) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount || 0)

export const ORDER_STATUS_META = {
  Pending: { label: 'Chờ xác nhận', color: 'bg-amber-100 text-amber-800' },
  Confirmed: { label: 'Đã nhận đơn', color: 'bg-blue-100 text-blue-800' },
  Brewing: { label: 'Đang pha chế', color: 'bg-purple-100 text-purple-800' },
  Ready: { label: 'Sẵn sàng', color: 'bg-emerald-100 text-emerald-800' },
  Completed: { label: 'Hoàn tất', color: 'bg-stone-200 text-stone-700' },
  Cancelled: { label: 'Đã hủy', color: 'bg-red-100 text-red-700' },
}
