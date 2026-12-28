import { describe, it, expect, beforeEach } from 'vitest'
import { useCartStore } from '../stores/cartStore'
import { mockBackend } from '../api/mockDb'
import { buildVietQrUrl } from '../utils/format'

describe('Stage 3 — Cart, Voucher, VietQR, Order creation, Tracking & Cancel', () => {
  beforeEach(() => {
    useCartStore.getState().clearCart()
  })

  it('calculates cart subtotal accurately with toppings and quantities', () => {
    const store = useCartStore.getState()
    store.addItem({
      productVariantId: 'v-1',
      productName: 'Bạc Xỉu',
      sizeName: 'M',
      unitPrice: 35000,
      iceLevel: '50%',
      sugarLevel: '70%',
      toppingIds: ['t1'],
      toppings: [{ id: 't1', name: 'Trân châu', price: 10000 }],
      quantity: 2,
    })
    expect(useCartStore.getState().getSubTotal()).toBe(90000)
  })

  it('previews CHAOQUAN10 voucher and rejects when below minOrderValue', async () => {
    const ok = await mockBackend.previewVoucher({ code: 'CHAOQUAN10', subTotal: 100000 })
    expect(ok.data.discountAmount).toBe(10000)

    await expect(
      mockBackend.previewVoucher({ code: 'COFFEE20', subTotal: 30000 })
    ).rejects.toThrow()
  })

  it('builds valid VietQR URL with amount and orderCode', () => {
    const url = buildVietQrUrl({ amount: 55000, orderCode: 'ORD-TEST-01' })
    expect(url).toContain('amount=55000')
    expect(url).toContain('ORD-TEST-01')
  })

  it('creates order, tracks by code, and cancels while Pending', async () => {
    const prodRes = await mockBackend.getProducts({ pageSize: 5 })
    const variantId = prodRes.data.items[0].variants[0].id

    const created = await mockBackend.createOrder(
      {
        orderType: 1,
        paymentMethod: 1,
        customerName: 'Khách Test',
        customerPhone: '0901234567',
        voucherCode: 'CHAOQUAN10',
        items: [
          {
            productVariantId: variantId,
            quantity: 2,
            iceLevel: '100%',
            sugarLevel: '70%',
            toppingIds: [],
          },
        ],
      },
      null
    )
    expect(created.data.status).toBe('Pending')
    expect(created.data.paymentMethod).toBe('VietQR')

    const tracked = await mockBackend.trackOrder(created.data.orderCode)
    expect(tracked.data.id).toBe(created.data.id)

    const cancelled = await mockBackend.cancelOrder(created.data.id)
    expect(cancelled.data.status).toBe('Cancelled')
  })
})
