export const DEFAULT_PRODUCT_IMAGE =
  'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=600'

const API_ORIGIN = (() => {
  const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'
  try {
    return new URL(apiBase).origin
  } catch {
    return 'http://localhost:5000'
  }
})()

export const resolveImageUrl = (url) => {
  if (!url) return DEFAULT_PRODUCT_IMAGE
  if (/^https?:\/\//i.test(url) || url.startsWith('data:') || url.startsWith('blob:')) {
    return url
  }
  const normalized = url.startsWith('/') ? url : `/${url}`
  return `${API_ORIGIN}${normalized}`
}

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
