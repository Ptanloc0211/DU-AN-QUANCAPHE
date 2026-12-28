import { describe, it, expect } from 'vitest'
import { mockBackend } from '../api/mockDb'

describe('Stage 4 — POS Order Lifecycle, Payment, Table Cycle, Dashboard & Staff', () => {
  it('enforces valid order status transitions and rejects invalid jumps', async () => {
    const prodRes = await mockBackend.getProducts({ pageSize: 5 })
    const variantId = prodRes.data.items[0].variants[0].id

    const created = await mockBackend.createOrder({
      orderType: 1,
      paymentMethod: 0,
      customerName: 'POS Guest',
      items: [{ productVariantId: variantId, quantity: 1, iceLevel: '100%', sugarLevel: '100%', toppingIds: [] }],
    })
    const id = created.data.id

    // Invalid jump: Pending (0) -> Ready (3)
    await expect(mockBackend.updateOrderStatus(id, 3)).rejects.toThrow()

    // Valid transitions: Pending -> Confirmed -> Brewing -> Ready -> Completed
    expect((await mockBackend.updateOrderStatus(id, 1)).data.status).toBe('Confirmed')
    expect((await mockBackend.updateOrderStatus(id, 2)).data.status).toBe('Brewing')
    expect((await mockBackend.updateOrderStatus(id, 3)).data.status).toBe('Ready')
    expect((await mockBackend.confirmPayment(id)).data.paymentStatus).toBe('Paid')
    expect((await mockBackend.updateOrderStatus(id, 4)).data.status).toBe('Completed')

    // Terminal state cannot transition
    await expect(mockBackend.updateOrderStatus(id, 5)).rejects.toThrow()
  })

  it('cycles table status across Available (0), Occupied (1), and Reserved (2)', async () => {
    const tables = (await mockBackend.getTables()).data
    const t = tables[0]
    expect((await mockBackend.updateTableStatus(t.id, 1)).data.status).toBe('Occupied')
    expect((await mockBackend.updateTableStatus(t.id, 2)).data.status).toBe('Reserved')
    expect((await mockBackend.updateTableStatus(t.id, 0)).data.status).toBe('Available')
  })

  it('returns dashboard summary, 7-day revenue, top products and supports creating staff', async () => {
    const summary = await mockBackend.getSummary()
    expect(typeof summary.data.todayRevenue).toBe('number')

    const rev = await mockBackend.getRevenue(7)
    expect(rev.data).toHaveLength(7)

    const top = await mockBackend.getTopProducts(5)
    expect(Array.isArray(top.data)).toBe(true)

    const staff = await mockBackend.createStaff({
      fullName: 'Barista Test',
      email: `staff_${Date.now()}@coffeeshop.vn`,
      phoneNumber: '0909111222',
      password: 'Password123',
    })
    expect(staff.data.role).toBe('Staff')
  })
})
