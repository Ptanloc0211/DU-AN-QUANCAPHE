import { create } from 'zustand'

export const useCartStore = create((set, get) => ({
  items: [],
  tableId: null,

  setTableId: (tableId) => set({ tableId: tableId || null }),

  addItem: (item) => {
    const key = `${item.productVariantId}-${item.iceLevel}-${item.sugarLevel}-${(item.toppingIds || [])
      .slice()
      .sort()
      .join(',')}`

    set((state) => {
      const existing = state.items.find((x) => x.key === key)
      if (existing) {
        return {
          items: state.items.map((x) =>
            x.key === key ? { ...x, quantity: x.quantity + item.quantity } : x
          ),
        }
      }
      return { items: [...state.items, { ...item, key }] }
    })
  },

  updateQuantity: (key, quantity) =>
    set((state) => ({
      items:
        quantity <= 0
          ? state.items.filter((x) => x.key !== key)
          : state.items.map((x) => (x.key === key ? { ...x, quantity } : x)),
    })),

  removeItem: (key) =>
    set((state) => ({
      items: state.items.filter((x) => x.key !== key),
    })),

  clearCart: () => set({ items: [] }),

  getSubTotal: () =>
    get().items.reduce((sum, item) => {
      const toppingSum = (item.toppings || []).reduce((tSum, t) => tSum + t.price, 0)
      return sum + (item.unitPrice + toppingSum) * item.quantity
    }, 0),
}))
