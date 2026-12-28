import { create } from 'zustand'
import { persist } from 'zustand/middleware'

const makeKey = (item) =>
  `${item.productVariantId}-${item.iceLevel}-${item.sugarLevel}-${(item.toppingIds || [])
    .slice()
    .sort()
    .join(',')}-${(item.note || '').trim()}`

export const useCartStore = create(
  persist(
    (set, get) => ({
      items: [],
      tableId: '',

      setTableId: (tableId) => set({ tableId: tableId ? String(tableId) : '' }),

      addItem: (item) => {
        const key = makeKey(item)
        set((state) => {
          const existing = state.items.find((x) => x.key === key)
          if (existing) {
            return {
              items: state.items.map((x) =>
                x.key === key ? { ...x, quantity: x.quantity + (item.quantity || 1) } : x
              ),
            }
          }
          return { items: [...state.items, { ...item, key, quantity: item.quantity || 1 }] }
        })
      },

      addManyItems: (list) => {
        set((state) => {
          const next = [...state.items]
          list.forEach((raw) => {
            const key = makeKey(raw)
            const idx = next.findIndex((x) => x.key === key)
            if (idx >= 0) {
              next[idx] = { ...next[idx], quantity: next[idx].quantity + (raw.quantity || 1) }
            } else {
              next.push({ ...raw, key, quantity: raw.quantity || 1 })
            }
          })
          return { items: next }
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
          const toppingSum = (item.toppings || []).reduce((tSum, t) => tSum + (t.price || 0), 0)
          return sum + (item.unitPrice + toppingSum) * item.quantity
        }, 0),
    }),
    {
      name: 'coffee-cart-storage',
    }
  )
)
