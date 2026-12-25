import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Minus, Plus, Search, Trash2, X } from 'lucide-react'
import { menuApi, orderApi } from '../../api/coffeeApi'
import { formatVnd } from '../../utils/format'

export default function PosCounterOrderModal({ tables, onClose, onCreated }) {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [selectedVariantId, setSelectedVariantId] = useState('')
  const [selectedToppingIds, setSelectedToppingIds] = useState([])
  const [iceLevel, setIceLevel] = useState(100)
  const [sugarLevel, setSugarLevel] = useState(100)
  const [draftItems, setDraftItems] = useState([])

  const [orderType, setOrderType] = useState(1) // 0: DineIn, 1: TakeAway
  const [tableId, setTableId] = useState('')
  const [paymentMethod, setPaymentMethod] = useState(0) // 0: Cash, 1: VietQR
  const [customerName, setCustomerName] = useState('Khách tại quầy')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')

  const { data: productsRes } = useQuery({
    queryKey: ['pos-menu-products'],
    queryFn: () => menuApi.getProducts(),
  })

  const { data: toppingsRes } = useQuery({
    queryKey: ['pos-menu-toppings'],
    queryFn: menuApi.getToppings,
  })

  const products = productsRes?.data || []
  const toppings = toppingsRes?.data || []

  const filteredProducts = products.filter((p) =>
    p.name.toLowerCase().includes(search.trim().toLowerCase())
  )

  const openCustomize = (product) => {
    const def = product.variants.find((v) => v.isDefault) || product.variants[0]
    setSelectedProduct(product)
    setSelectedVariantId(def?.id || '')
    setSelectedToppingIds([])
    setIceLevel(100)
    setSugarLevel(100)
  }

  const toggleTopping = (id) => {
    setSelectedToppingIds((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    )
  }

  const addDraftItem = () => {
    if (!selectedProduct) return
    const variant = selectedProduct.variants.find((v) => v.id === selectedVariantId)
    if (!variant) return

    const chosenToppings = toppings.filter((t) => selectedToppingIds.includes(t.id))
    const key = `${variant.id}-${iceLevel}-${sugarLevel}-${selectedToppingIds.slice().sort().join(',')}`

    setDraftItems((prev) => {
      const existing = prev.find((i) => i.key === key)
      if (existing) {
        return prev.map((i) => (i.key === key ? { ...i, quantity: i.quantity + 1 } : i))
      }
      return [
        ...prev,
        {
          key,
          productVariantId: variant.id,
          productName: selectedProduct.name,
          sizeName: variant.sizeName,
          unitPrice: variant.price,
          quantity: 1,
          iceLevel,
          sugarLevel,
          toppingIds: selectedToppingIds,
          toppings: chosenToppings,
        },
      ]
    })
    setSelectedProduct(null)
  }

  const updateDraftQty = (key, delta) => {
    setDraftItems((prev) =>
      prev
        .map((item) => (item.key === key ? { ...item, quantity: item.quantity + delta } : item))
        .filter((item) => item.quantity > 0)
    )
  }

  const draftSubTotal = draftItems.reduce((sum, item) => {
    const toppingSum = item.toppings.reduce((s, t) => s + t.price, 0)
    return sum + (item.unitPrice + toppingSum) * item.quantity
  }, 0)

  const createMutation = useMutation({
    mutationFn: orderApi.createOrder,
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['pos-orders'] })
      queryClient.invalidateQueries({ queryKey: ['pos-tables'] })
      onCreated?.(res.data)
      onClose()
    },
    onError: (err) => setError(err.message),
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')
    if (draftItems.length === 0) {
      setError('Vui lòng chọn ít nhất 1 món.')
      return
    }
    if (Number(orderType) === 0 && !tableId) {
      setError('Vui lòng chọn bàn cho đơn tại bàn.')
      return
    }

    createMutation.mutate({
      orderType: Number(orderType),
      tableId: Number(orderType) === 0 ? tableId : null,
      voucherCode: null,
      paymentMethod: Number(paymentMethod),
      note: note.trim() || null,
      deliveryAddress: null,
      customerName: customerName.trim() || 'Khách tại quầy',
      customerPhone: null,
      items: draftItems.map((i) => ({
        productVariantId: i.productVariantId,
        quantity: i.quantity,
        iceLevel: i.iceLevel,
        sugarLevel: i.sugarLevel,
        note: null,
        toppingIds: i.toppingIds,
      })),
    })
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-5xl w-full max-h-[92vh] overflow-hidden flex flex-col shadow-xl">
        <div className="px-6 py-4 border-b border-coffee-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-coffee-900">Tạo đơn nhanh tại quầy (POS)</h2>
            <p className="text-xs text-stone-500">Chọn món và gửi thẳng xuống pha chế</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-stone-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-5 divide-y lg:divide-y-0 lg:divide-x divide-stone-200">
          <div className="lg:col-span-3 p-5 space-y-4">
            <div className="relative">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Tìm món nhanh..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>

            {selectedProduct ? (
              <div className="p-4 rounded-2xl border border-coffee-300 bg-coffee-50 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-coffee-900">{selectedProduct.name}</h3>
                  <button
                    onClick={() => setSelectedProduct(null)}
                    className="text-xs text-stone-500 hover:underline"
                  >
                    Quay lại danh sách
                  </button>
                </div>

                <div>
                  <p className="text-xs font-semibold mb-1.5">Size</p>
                  <div className="flex flex-wrap gap-2">
                    {selectedProduct.variants.map((v) => (
                      <button
                        type="button"
                        key={v.id}
                        onClick={() => setSelectedVariantId(v.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                          selectedVariantId === v.id
                            ? 'bg-coffee-700 text-white border-coffee-700'
                            : 'bg-white border-stone-300'
                        }`}
                      >
                        {v.sizeName} - {formatVnd(v.price)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs font-semibold mb-1">Đá (%)</p>
                    <div className="flex gap-1.5">
                      {[0, 50, 100].map((val) => (
                        <button
                          type="button"
                          key={val}
                          onClick={() => setIceLevel(val)}
                          className={`flex-1 py-1 rounded text-xs border ${
                            iceLevel === val
                              ? 'bg-coffee-700 text-white border-coffee-700'
                              : 'bg-white border-stone-300'
                          }`}
                        >
                          {val}%
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-semibold mb-1">Đường (%)</p>
                    <div className="flex gap-1.5">
                      {[0, 50, 100].map((val) => (
                        <button
                          type="button"
                          key={val}
                          onClick={() => setSugarLevel(val)}
                          className={`flex-1 py-1 rounded text-xs border ${
                            sugarLevel === val
                              ? 'bg-coffee-700 text-white border-coffee-700'
                              : 'bg-white border-stone-300'
                          }`}
                        >
                          {val}%
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {toppings.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold mb-1.5">Topping</p>
                    <div className="grid grid-cols-2 gap-2">
                      {toppings.map((t) => (
                        <label
                          key={t.id}
                          className="flex items-center justify-between p-2 rounded-lg bg-white border border-stone-200 text-xs cursor-pointer"
                        >
                          <span className="flex items-center gap-1.5">
                            <input
                              type="checkbox"
                              checked={selectedToppingIds.includes(t.id)}
                              onChange={() => toggleTopping(t.id)}
                              className="accent-coffee-700"
                            />
                            {t.name}
                          </span>
                          <span className="font-medium">+{formatVnd(t.price)}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={addDraftItem}
                  className="w-full py-2.5 rounded-xl bg-coffee-700 text-white text-sm font-semibold hover:bg-coffee-900"
                >
                  Thêm vào đơn POS
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {filteredProducts.map((product) => {
                  const def = product.variants.find((v) => v.isDefault) || product.variants[0]
                  return (
                    <button
                      type="button"
                      key={product.id}
                      onClick={() => openCustomize(product)}
                      className="text-left p-3 rounded-xl border border-coffee-200 hover:border-coffee-500 hover:bg-coffee-50 transition"
                    >
                      <div className="font-semibold text-sm text-coffee-900 line-clamp-1">
                        {product.name}
                      </div>
                      <div className="text-xs text-stone-500">{product.categoryName}</div>
                      <div className="text-sm font-bold text-coffee-700 mt-1">
                        {def ? formatVnd(def.price) : '--'}
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="lg:col-span-2 p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <h3 className="font-bold text-coffee-900">Chi tiết đơn quầy ({draftItems.length})</h3>
              {error && (
                <div className="p-2.5 rounded-lg bg-red-50 text-red-700 text-xs border border-red-200">
                  {error}
                </div>
              )}

              {draftItems.length === 0 ? (
                <p className="text-xs text-stone-500 py-4 text-center border border-dashed rounded-xl">
                  Chưa chọn món nào bên trái.
                </p>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {draftItems.map((item) => {
                    const topSum = item.toppings.reduce((s, t) => s + t.price, 0)
                    return (
                      <div
                        key={item.key}
                        className="p-2.5 rounded-xl border border-stone-200 flex items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <div className="font-semibold text-coffee-900">
                            {item.productName} ({item.sizeName})
                          </div>
                          <div className="text-stone-500">
                            Đá {item.iceLevel}% · Đường {item.sugarLevel}%
                            {item.toppings.length > 0 &&
                              ` · ${item.toppings.map((t) => t.name).join(', ')}`}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => updateDraftQty(item.key, -1)}
                            className="p-1 rounded border"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-5 text-center font-semibold">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateDraftQty(item.key, 1)}
                            className="p-1 rounded border"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                          <span className="font-bold text-coffee-700 w-16 text-right">
                            {formatVnd((item.unitPrice + topSum) * item.quantity)}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateDraftQty(item.key, -item.quantity)}
                            className="text-stone-400 hover:text-red-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 pt-2">
                <div>
                  <label className="block text-xs font-medium mb-1">Hình thức</label>
                  <select
                    value={orderType}
                    onChange={(e) => setOrderType(Number(e.target.value))}
                    className="w-full px-2.5 py-2 rounded-lg border border-stone-300 text-xs"
                  >
                    <option value={1}>Mang đi</option>
                    <option value={0}>Tại bàn</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Thanh toán</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(Number(e.target.value))}
                    className="w-full px-2.5 py-2 rounded-lg border border-stone-300 text-xs"
                  >
                    <option value={0}>Tiền mặt</option>
                    <option value={1}>VietQR</option>
                  </select>
                </div>
              </div>

              {Number(orderType) === 0 && (
                <div>
                  <label className="block text-xs font-medium mb-1">Chọn bàn</label>
                  <select
                    value={tableId}
                    onChange={(e) => setTableId(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-stone-300 text-xs"
                  >
                    <option value="">-- Chọn bàn --</option>
                    {tables.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.status})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Tên khách"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="px-2.5 py-2 rounded-lg border border-stone-300 text-xs"
                />
                <input
                  type="text"
                  placeholder="Ghi chú đơn..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="px-2.5 py-2 rounded-lg border border-stone-300 text-xs"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-stone-200 space-y-3">
              <div className="flex justify-between font-bold text-base">
                <span>Tổng cộng</span>
                <span className="text-coffee-700">{formatVnd(draftSubTotal)}</span>
              </div>
              <button
                type="submit"
                disabled={createMutation.isPending}
                className="w-full py-2.5 rounded-xl bg-coffee-700 text-white text-sm font-semibold hover:bg-coffee-900 disabled:opacity-50"
              >
                {createMutation.isPending ? 'Đang gửi đơn...' : 'Tạo đơn & Gửi pha chế'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
