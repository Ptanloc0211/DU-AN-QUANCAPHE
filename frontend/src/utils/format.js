export const formatVnd = (amount) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount || 0)

export const ORDER_STATUS_META = {
  Pending: { label: 'Cho xac nhan', color: 'bg-amber-100 text-amber-800' },
  Confirmed: { label: 'Da nhan don', color: 'bg-blue-100 text-blue-800' },
  Brewing: { label: 'Dang pha che', color: 'bg-purple-100 text-purple-800' },
  Ready: { label: 'San sang', color: 'bg-emerald-100 text-emerald-800' },
  Completed: { label: 'Hoan tat', color: 'bg-stone-200 text-stone-700' },
  Cancelled: { label: 'Da huy', color: 'bg-red-100 text-red-700' },
}
