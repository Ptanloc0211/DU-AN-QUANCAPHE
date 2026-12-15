import { useState } from 'react'
import { X, Plus, Minus } from 'lucide-react'
import { formatVnd } from '../../utils/format'
import { useCartStore } from '../../stores/cartStore'

export default function ProductModal({ product, toppings, onClose }) {
  const defaultVariant = product.variants.find((v) => v.isDefault) || product.variants[0]
  const [selectedVariant, setSelectedVariant] = useState(defaultVariant)
  const [selectedToppingIds, setSelectedToppingIds] = useState([])
  const [iceLevel, setIceLevel] = useState(100)
  const [sugarLevel, setSugarLevel] = useState(100)
  const [quantity, setQuantity] = useState(1)
  const [note, setNote] = useState('')

  const addItem = useCartStore((s) => s.addItem)

  const toggleTopping = (id) => {
    setSelectedToppingIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  const chosenToppings = toppings.filter((t) => selectedToppingIds.includes(t.id))
  const toppingTotal = chosenToppings.reduce((sum, t) => sum + t.price, 0)
  const totalPrice = (selectedVariant.price + toppingTotal) * quantity

  const handleAddToCart = () => {
    addItem({
      productId: product.id,
      productVariantId: selectedVariant.id,
      productName: product.Name ?? product.name,
      sizeName: selectedVariant.sizeName,
      unitPrice: selectedVariant.price,
      quantity,
      iceLevel,
      sugarLevel,
      note,
      toppingIds: selectedToppingIds,
      toppings: chosenToppings,
    })
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-stone-100"
        >
          <X className="w-5 h-5" />
        </button>

        <h2 className="text-xl font-bold text-coffee-900 pr-8">{product.name}</h2>
        <p className="text-sm text-stone-500 mt-1">{product.description}</p>

        <div className="mt-5">
          <h3 className="text-sm font-semibold mb-2">Chon Size</h3>
          <div className="flex flex-wrap gap-2">
            {product.variants.map((variant) => (
              <button
                key={variant.id}
                onClick={() => setSelectedVariant(variant)}
                className={`px-4 py-2 rounded-lg border text-sm font-medium transition ${
                  selectedVariant.id === variant.id
                    ? 'border-coffee-700 bg-coffee-50 text-coffee-900'
                    : 'border-stone-200 hover:border-coffee-300'
                }`}
              >
                {variant.sizeName} - {formatVnd(variant.price)}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-4">
          <div>
            <h3 className="text-sm font-semibold mb-2">Muc Da</h3>
            <div className="flex gap-2">
              {[0, 50, 100].map((val) => (
                <button
                  key={val}
                  onClick={() => setIceLevel(val)}
                  className={`flex-1 py-1.5 rounded-lg border text-xs font-medium ${
                    iceLevel === val
                      ? 'border-coffee-700 bg-coffee-700 text-white'
                      : 'border-stone-200'
                  }`}
                >
                  {val}%
                </button>
              ))}
            </div>
          </div>
          <div>
            <h3 className="text-sm font-semibold mb-2">Muc Duong</h3>
            <div className="flex gap-2">
              {[0, 50, 100].map((val) => (
                <button
                  key={val}
                  onClick={() => setSugarLevel(val)}
                  className={`flex-1 py-1.5 rounded-lg border text-xs font-medium ${
                    sugarLevel === val
                      ? 'border-coffee-700 bg-coffee-700 text-white'
                      : 'border-stone-200'
                  }`}
                >
                  {val}%
                </button>
              ))}
            </div>
          </div>
        </div>

        {toppings.length > 0 && (
          <div className="mt-5">
            <h3 className="text-sm font-semibold mb-2">Them Topping</h3>
            <div className="space-y-2">
              {toppings.map((topping) => (
                <label
                  key={topping.id}
                  className="flex items-center justify-between p-2.5 rounded-lg border border-stone-200 cursor-pointer hover:bg-coffee-50"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={selectedToppingIds.includes(topping.id)}
                      onChange={() => toggleTopping(topping.id)}
                      className="accent-coffee-700"
                    />
                    <span className="text-sm">{topping.name}</span>
                  </div>
                  <span className="text-sm font-medium text-coffee-700">
                    +{formatVnd(topping.price)}
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}

        <div className="mt-5">
          <label className="block text-sm font-semibold mb-1">Ghi chu cho quan</label>
          <input
            type="text"
            placeholder="Vi du: it ngot, mang di..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
          />
        </div>

        <div className="mt-6 pt-4 border-t border-stone-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="p-2 rounded-lg border border-stone-300 hover:bg-stone-100"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="font-semibold w-6 text-center">{quantity}</span>
            <button
              onClick={() => setQuantity((q) => q + 1)}
              className="p-2 rounded-lg border border-stone-300 hover:bg-stone-100"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={handleAddToCart}
            className="flex-1 py-3 px-4 rounded-xl bg-coffee-700 text-white font-semibold hover:bg-coffee-900 transition"
          >
            Them vao gio - {formatVnd(totalPrice)}
          </button>
        </div>
      </div>
    </div>
  )
}
