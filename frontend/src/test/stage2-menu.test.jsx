import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { mockBackend } from '../api/mockDb'
import { useCartStore } from '../stores/cartStore'
import ProductModal from '../features/menu/ProductModal'

describe('Stage 2 — Menu filtering, sorting, availability & ProductModal', () => {
  beforeEach(() => {
    useCartStore.getState().clearCart()
  })

  it('filters by search and sorts products by price ascending', async () => {
    const searchRes = await mockBackend.getProducts({ search: 'Muối' })
    expect(searchRes.data.items.length).toBeGreaterThan(0)
    expect(searchRes.data.items[0].name.toLowerCase()).toContain('muối')

    const sortedRes = await mockBackend.getProducts({ sort: 'price_asc', pageSize: 50 })
    const minPrices = sortedRes.data.items.map((p) => Math.min(...p.variants.map((v) => v.price)))
    for (let i = 1; i < minPrices.length; i++) {
      expect(minPrices[i]).toBeGreaterThanOrEqual(minPrices[i - 1])
    }
  })

  it('toggles product availability (Còn hàng / Hết món)', async () => {
    const res = await mockBackend.getProducts({ pageSize: 10 })
    const target = res.data.items[0]
    const initial = target.isAvailable
    const toggled = await mockBackend.toggleAvailability(target.id)
    expect(toggled.data.isAvailable).toBe(!initial)
    // restore
    await mockBackend.toggleAvailability(target.id)
  })

  it('adds customized product with size, ice, sugar and topping into cartStore', () => {
    const product = {
      id: 'p-test',
      name: 'Cà phê Muối',
      imageUrl: 'https://example.com/a.jpg',
      variants: [
        { id: 'v-m', sizeName: 'M', price: 39000, isDefault: true },
        { id: 'v-l', sizeName: 'L', price: 45000, isDefault: false },
      ],
    }
    const toppings = [{ id: 't-1', name: 'Kem phô mai', price: 12000 }]
    const onClose = () => {}

    render(<ProductModal product={product} toppings={toppings} onClose={onClose} />)

    fireEvent.click(screen.getByText('Size L'))
    fireEvent.click(screen.getByText('Kem phô mai'))
    fireEvent.click(screen.getByRole('button', { name: /Thêm vào giỏ/i }))

    const items = useCartStore.getState().items
    expect(items).toHaveLength(1)
    expect(items[0].sizeName).toBe('L')
    expect(items[0].toppings).toHaveLength(1)
    expect(useCartStore.getState().getSubTotal()).toBe(57000)
  })
})
