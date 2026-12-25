export function formatShortDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return ''
  const parts = dateStr.split('-')
  if (parts.length !== 3) return dateStr
  return `${parts[2]}/${parts[1]}`
}

export function buildTableQrUrl(origin, tableId) {
  const cleanOrigin = (origin || '').replace(/\/+$/, '')
  return `${cleanOrigin}/?tableId=${encodeURIComponent(tableId || '')}`
}

export function summarizeRevenueSeries(series) {
  if (!Array.isArray(series) || series.length === 0) {
    return { totalRevenue: 0, totalOrders: 0, peakDay: null }
  }

  let totalRevenue = 0
  let totalOrders = 0
  let peakDay = null

  for (const item of series) {
    const rev = Number(item.revenue || 0)
    const count = Number(item.ordersCount || 0)
    totalRevenue += rev
    totalOrders += count
    if (!peakDay || rev > Number(peakDay.revenue || 0)) {
      peakDay = item
    }
  }

  return { totalRevenue, totalOrders, peakDay }
}
