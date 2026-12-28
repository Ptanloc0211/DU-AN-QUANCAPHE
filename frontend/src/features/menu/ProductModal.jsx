import { useEffect, useState } from 'react'
import { X, Plus, Minus } from 'lucide-react'
import toast from 'react-hot-toast'
import { useCartStore } from '../../stores/cartStore'
import { formatVnd } from '../../utils/format'

const ICE_LEVELS = ['0%', '30%', '50%', '70%', '100%']
const SUGAR_LEVELS = ['0%', '30%', '50%', '70%', '100%']

export default function ProductModal({ product, toppings = [], onClose }) {
  const variants = product.variants || []
  const defaultVariant = variants.find((v) => v.isDefault) || variants[0]

  const [selectedVariant, setSelectedVariant] = useState(defaultVariant)
  const [iceLevel, setIceLevel] = useState('100%')
  const [sugarLevel, setSugarLevel] = useState('100%')
  const [selectedToppingIds, setSelectedToppingIds] = useState([])
  const [note, setNote] = useState('')
  const [quantity, setQuantity] = useState(1)

  const addItem = useCartStore((s) => s.addItem)

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const toggleTopping = (id) => {
    setSelectedToppingIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  const chosenToppings = toppings.filter((t) => selectedToppingIds.includes(t.id))
  const toppingSum = chosenToppings.reduce((sum, t) => sum + (t.price || 0), 0)
  const unitPrice = selectedVariant?.price || 0
  const lineTotal = (unitPrice + toppingSum) * quantity

  const handleAdd = () => {
    if (!selectedVariant) {
      toast.error('Món này chưa có thông tin size.')
      return
    }
    addItem({
      productId: product.id,
      productName: product.name,
      imageUrl: product.imageUrl,
      productVariantId: selectedVariant.id,
      sizeName: selectedVariant.sizeName,
      unitPrice,
      iceLevel,
      sugarLevel,
      toppingIds: selectedToppingIds,
      toppings: chosenToppings.map((t) => ({ id: t.id, name: t.name, price: t.price })),
      note: note.trim(),
      quantity,
    })
    toast.success(`Đã thêm ${product.name} (${selectedVariant.sizeName}) vào giỏ!`)
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header ảnh món */}
        <div className="relative h-48 bg-stone-100">
          <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ"
            className="absolute top-3 right-3 rounded-full bg-white/90 p-2 text-stone-700 shadow hover:bg-white"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          <div>
            <h2 id="product-modal-title" className="text-xl font-bold text-stone-900">
              {product.name}
            </h2>
            {product.description && (
              <p className="mt-1 text-sm text-stone-500">{product.description}</p>
            )}
          </div>

          {/* Chọn Size */}
          <div>
            <p className="text-sm font-semibold text-stone-800 mb-2">Chọn Size</p>
            <div className="grid grid-cols-3 gap-2">
              {variants.map((v) => {
                const active = selectedVariant?.id === v.id
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVariant(v)}
                    className={`rounded-xl border px-3 py-2 text-center transition ${
                      active
                        ? 'border-coffee-700 bg-coffee-50 text-coffee-900 font-semibold'
                        : 'border-stone-200 text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    <div className="text-sm">Size {v.sizeName}</div>
                    <div className="text-xs text-coffee-700">{formatVnd(v.price)}</div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Chọn Đá */}
          <div>
            <p className="text-sm font-semibold text-stone-800 mb-2">Mức đá</p>
            <div className="flex flex-wrap gap-2">
              {ICE_LEVELS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setIceLevel(lvl)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                    iceLevel === lvl
                      ? 'border-coffee-700 bg-coffee-700 text-white'
                      : 'border-stone-200 text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          {/* Chọn Đường */}
          <div>
            <p className="text-sm font-semibold text-stone-800 mb-2">Mức đường</p>
            <div className="flex flex-wrap gap-2">
              {SUGAR_LEVELS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setSugarLevel(lvl)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                    sugarLevel === lvl
                      ? 'border-coffee-700 bg-coffee-700 text-white'
                      : 'border-stone-200 text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          {/* Topping */}
          {toppings.length > 0 && (
            <div>
              <p className="text-sm font-semibold text-stone-800 mb-2">Thêm Topping</p>
              <div className="space-y-2">
                {toppings.map((t) => {
                  const checked = selectedToppingIds.includes(t.id)
                  return (
                    <label
                      key={t.id}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2 text-sm cursor-pointer transition ${
                        checked ? 'border-coffee-600 bg-coffee-50' : 'border-stone-200 hover:bg-stone-50'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleTopping(t.id)}
                          className="accent-coffee-700 h-4 w-4"
                        />
                        <span>{t.name}</span>
                      </span>
                      <span className="font-medium text-coffee-700">+{formatVnd(t.price)}</span>
                    </label>
                  )
                })}
              </div>
            </div>
          )}

          {/* Ghi chú */}
          <div>
            <label htmlFor="item-note" className="block text-sm font-semibold text-stone-800 mb-1.5">
              Ghi chú cho barista
            </label>
            <input
              id="item-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="VD: Ít bọt sữa, để đá riêng..."
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm focus:border-coffee-600 focus:outline-none"
            />
          </div>

          {/* Số lượng & Nút thêm */}
          <div className="flex items-center justify-between gap-4 pt-2 border-t border-stone-100">
            <div className="flex items-center gap-2 rounded-xl border border-stone-200 p-1">
              <button
                type="button"
                aria-label="Giảm số lượng"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="rounded-lg p-1.5 text-stone-700 hover:bg-stone-100"
              >
                <Minus size={16} />
              </button>
              <span className="w-8 text-center font-semibold text-sm">{quantity}</span>
              <button
                type="button"
                aria-label="Tăng số lượng"
                onClick={() => setQuantity((q) => q + 1)}
                className="rounded-lg p-1.5 text-stone-700 hover:bg-stone-100"
              >
                <Plus size={16} />
              </button>
            </div>

            <button
              type="button"
              onClick={handleAdd}
              className="flex-1 rounded-xl bg-coffee-700 py-3 px-4 text-sm font-semibold text-white hover:bg-coffee-800 transition"
            >
              Thêm vào giỏ • {formatVnd(lineTotal)}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
