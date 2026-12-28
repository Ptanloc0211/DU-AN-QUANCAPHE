export const formatVnd = (amount) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(amount) || 0)

export const formatDateTime = (isoString) => {
  if (!isoString) return '—'
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return isoString
  return new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date)
}

export const formatShortDate = (isoDate) => {
  if (!isoDate) return ''
  const parts = String(isoDate).split('-')
  return parts.length === 3 ? `${parts[2]}/${parts[1]}` : isoDate
}

export const isValidEmail = (email) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim())

export const isValidPhone = (phone) =>
  /^(0|\+84)[35789]\d{8}$/.test(String(phone || '').replace(/\s+/g, ''))

export const buildVietQrUrl = ({ amount, orderCode }) => {
  const bank = import.meta.env.VITE_VIETQR_BANK || 'MB'
  const account = import.meta.env.VITE_VIETQR_ACCOUNT || '0123456789'
  const name = encodeURIComponent(import.meta.env.VITE_VIETQR_NAME || 'ROAST AND BREW')
  const info = encodeURIComponent(`THANHTOAN ${orderCode}`)
  return `https://img.vietqr.io/image/${bank}-${account}-compact2.png?amount=${Math.round(amount || 0)}&addInfo=${info}&accountName=${name}`
}

export const ORDER_STATUS_META = {
  Pending: { label: 'Chờ xác nhận', color: 'bg-amber-100 text-amber-800 border-amber-200', step: 0, code: 0 },
  Confirmed: { label: 'Đã nhận đơn', color: 'bg-blue-100 text-blue-800 border-blue-200', step: 1, code: 1 },
  Brewing: { label: 'Đang pha chế', color: 'bg-purple-100 text-purple-800 border-purple-200', step: 2, code: 2 },
  Ready: { label: 'Sẵn sàng', color: 'bg-emerald-100 text-emerald-800 border-emerald-200', step: 3, code: 3 },
  Completed: { label: 'Hoàn tất', color: 'bg-stone-200 text-stone-700 border-stone-300', step: 4, code: 4 },
  Cancelled: { label: 'Đã hủy', color: 'bg-red-100 text-red-700 border-red-200', step: -1, code: 5 },
}

export const ORDER_STEPS = ['Pending', 'Confirmed', 'Brewing', 'Ready', 'Completed']

export const ORDER_TYPE_LABEL = {
  DineIn: 'Tại bàn',
  TakeAway: 'Mang đi',
  Delivery: 'Giao hàng',
}

export const TABLE_STATUS_META = {
  Available: { code: 0, label: 'Trống', color: 'bg-emerald-50 border-emerald-300 text-emerald-800' },
  Occupied: { code: 1, label: 'Đang có khách', color: 'bg-rose-50 border-rose-300 text-rose-800' },
  Reserved: { code: 2, label: 'Đặt trước', color: 'bg-amber-50 border-amber-300 text-amber-800' },
}
