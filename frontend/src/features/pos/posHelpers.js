export const POS_TABS = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'Pending', label: 'Chờ xác nhận' },
  { key: 'Confirmed', label: 'Đã nhận' },
  { key: 'Brewing', label: 'Đang pha' },
  { key: 'Ready', label: 'Sẵn sàng' },
  { key: 'HISTORY', label: 'Hoàn tất / Hủy' },
]

export function filterPosOrders(orders, { tab = 'ALL', orderType = 'ALL', search = '' } = {}) {
  const term = search.trim().toLowerCase()

  return (orders || []).filter((order) => {
    if (tab === 'HISTORY') {
      if (order.status !== 'Completed' && order.status !== 'Cancelled') return false
    } else if (tab !== 'ALL' && order.status !== tab) {
      return false
    }

    if (orderType !== 'ALL' && order.orderType !== orderType) {
      return false
    }

    if (term) {
      const matchCode = (order.orderCode || '').toLowerCase().includes(term)
      const matchName = (order.customerName || '').toLowerCase().includes(term)
      const matchPhone = (order.customerPhone || '').toLowerCase().includes(term)
      if (!matchCode && !matchName && !matchPhone) return false
    }

    return true
  })
}

export function countOrdersByTab(orders) {
  const counts = {
    ALL: 0,
    Pending: 0,
    Confirmed: 0,
    Brewing: 0,
    Ready: 0,
    HISTORY: 0,
  }

  for (const order of orders || []) {
    counts.ALL += 1
    if (order.status === 'Completed' || order.status === 'Cancelled') {
      counts.HISTORY += 1
    } else if (Object.hasOwn(counts, order.status)) {
      counts[order.status] += 1
    }
  }

  return counts
}

export function computeOrderItemLineTotal(item) {
  const toppingSum = (item.toppings || []).reduce(
    (sum, t) => sum + (t.toppingPrice ?? t.price ?? 0),
    0
  )
  return (item.unitPrice + toppingSum) * item.quantity
}
