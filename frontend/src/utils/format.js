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

export const ORDER_TYPE_LABELS = {
  DineIn: 'Tại bàn',
  TakeAway: 'Mang đi',
  Delivery: 'Giao hàng',
}

export const PAYMENT_STATUS_META = {
  Unpaid: { label: 'Chưa thu', color: 'bg-amber-50 text-amber-700 border border-amber-200' },
  Paid: { label: 'Đã thanh toán', color: 'bg-emerald-50 text-emerald-700 border border-emerald-200' },
  Refunded: { label: 'Hoàn tiền', color: 'bg-stone-100 text-stone-700 border border-stone-200' },
}

export const TABLE_STATUS_META = {
  Available: { label: 'Trống', color: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  Occupied: { label: 'Có khách', color: 'bg-amber-50 text-amber-800 border-amber-200' },
  Reserved: { label: 'Đã đặt', color: 'bg-blue-50 text-blue-800 border-blue-200' },
}

export function playOrderBell() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const now = ctx.currentTime

    const playTone = (freq, startOffset, duration) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, now + startOffset)
      gain.gain.setValueAtTime(0.001, now + startOffset)
      gain.gain.exponentialRampToValueAtTime(0.18, now + startOffset + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + startOffset)
      osc.stop(now + startOffset + duration)
    }

    playTone(784, 0, 0.18)
    playTone(1046.5, 0.14, 0.28)
    setTimeout(() => ctx.close().catch(() => {}), 700)
  } catch {
    // Ignore audio context errors when browser blocks autoplay
  }
}
