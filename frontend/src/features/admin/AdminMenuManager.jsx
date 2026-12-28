import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2, Upload, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { menuApi, queryKeys } from '../../api/coffeeApi'
import { formatVnd } from '../../utils/format'
import Spinner from '../../components/Spinner'

export default function AdminMenuManager() {
  const queryClient = useQueryClient()
  const [subTab, setSubTab] = useState('products') // products | categories | toppings
  const [editingProduct, setEditingProduct] = useState(null)

  const { data: prodRes, isLoading } = useQuery({
    queryKey: queryKeys.products({ pageSize: 200 }),
    queryFn: () => menuApi.getProducts({ pageSize: 200 }),
  })
  const { data: catRes } = useQuery({
    queryKey: queryKeys.categories,
    queryFn: menuApi.getCategories,
  })
  const { data: topRes } = useQuery({
    queryKey: queryKeys.toppings,
    queryFn: menuApi.getToppings,
  })

  const raw = prodRes?.data
  const products = Array.isArray(raw) ? raw : raw?.items || []
  const categories = catRes?.data || []
  const toppings = topRes?.data || []

  const invalidateMenu = () => {
    queryClient.invalidateQueries({ queryKey: ['products'] })
    queryClient.invalidateQueries({ queryKey: queryKeys.categories })
    queryClient.invalidateQueries({ queryKey: queryKeys.toppings })
  }

  const toggleAvailMutation = useMutation({
    mutationFn: (id) => menuApi.toggleAvailability(id),
    onSuccess: () => {
      invalidateMenu()
      toast.success('Đã cập nhật trạng thái còn/hết món.')
    },
    onError: (err) => toast.error(err?.message || 'Thao tác thất bại.'),
  })

  const deleteProductMutation = useMutation({
    mutationFn: (id) => menuApi.deleteProduct(id),
    onSuccess: () => {
      invalidateMenu()
      toast.success('Đã xóa món.')
    },
    onError: (err) => toast.error(err?.message || 'Không xóa được món.'),
  })

  // Danh mục state
  const [catName, setCatName] = useState('')
  const [catOrder, setCatOrder] = useState(1)
  const saveCatMutation = useMutation({
    mutationFn: (cat) => menuApi.saveCategory(cat),
    onSuccess: () => {
      setCatName('')
      invalidateMenu()
      toast.success('Đã lưu danh mục.')
    },
    onError: (err) => toast.error(err?.message || 'Không lưu được danh mục.'),
  })
  const deleteCatMutation = useMutation({
    mutationFn: (id) => menuApi.deleteCategory(id),
    onSuccess: () => {
      invalidateMenu()
      toast.success('Đã xóa danh mục.')
    },
  })

  // Topping state
  const [topName, setTopName] = useState('')
  const [topPrice, setTopPrice] = useState(10000)
  const saveTopMutation = useMutation({
    mutationFn: (top) => menuApi.saveTopping(top),
    onSuccess: () => {
      setTopName('')
      setTopPrice(10000)
      invalidateMenu()
      toast.success('Đã lưu topping.')
    },
  })
  const deleteTopMutation = useMutation({
    mutationFn: (id) => menuApi.deleteTopping(id),
    onSuccess: () => {
      invalidateMenu()
      toast.success('Đã xóa topping.')
    },
  })

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {[
            { id: 'products', label: `Sản phẩm (${products.length})` },
            { id: 'categories', label: `Danh mục (${categories.length})` },
            { id: 'toppings', label: `Topping (${toppings.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                subTab === t.id
                  ? 'bg-coffee-700 text-white'
                  : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-50'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {subTab === 'products' && (
          <button
            type="button"
            onClick={() =>
              setEditingProduct({
                name: '',
                categoryId: categories[0]?.id || '',
                description: '',
                imageUrl: '',
                isAvailable: true,
                variants: [
                  { sizeName: 'M', price: 45000, isDefault: true },
                  { sizeName: 'L', price: 55000, isDefault: false },
                ],
              })
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-coffee-700 px-4 py-2 text-xs font-semibold text-white hover:bg-coffee-800"
          >
            <Plus size={15} /> Thêm món mới
          </button>
        )}
      </div>

      {/* Sub-tab: Sản phẩm */}
      {subTab === 'products' &&
        (isLoading ? (
          <Spinner label="Đang tải thực đơn..." />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase text-stone-500">
                <tr>
                  <th className="px-4 py-3">Sản phẩm</th>
                  <th className="px-4 py-3">Danh mục</th>
                  <th className="px-4 py-3">Giá theo Size</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-stone-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={p.imageUrl}
                          alt={p.name}
                          className="h-11 w-11 rounded-xl object-cover bg-stone-100 shrink-0"
                        />
                        <div>
                          <div className="font-semibold text-stone-900">{p.name}</div>
                          <div className="text-xs text-stone-500 line-clamp-1 max-w-xs">{p.description}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-stone-600">{p.categoryName}</td>
                    <td className="px-4 py-3 text-xs">
                      {(p.variants || []).map((v) => (
                        <span
                          key={v.id || v.sizeName}
                          className="mr-1.5 mb-1 inline-block rounded-lg bg-stone-100 px-2 py-0.5 font-medium"
                        >
                          {v.sizeName}: {formatVnd(v.price)}
                        </span>
                      ))}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleAvailMutation.mutate(p.id)}
                        className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                          p.isAvailable !== false
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                            : 'bg-red-100 text-red-700 hover:bg-red-200'
                        }`}
                      >
                        {p.isAvailable !== false ? 'Còn hàng' : 'Hết món'}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setEditingProduct(p)}
                          aria-label={`Sửa ${p.name}`}
                          className="rounded-lg p-1.5 text-stone-600 hover:bg-stone-100"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteProductMutation.mutate(p.id)}
                          aria-label={`Xóa ${p.name}`}
                          className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}

      {/* Sub-tab: Danh mục */}
      {subTab === 'categories' && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (!catName.trim()) return
              saveCatMutation.mutate({ name: catName.trim(), displayOrder: Number(catOrder) || 1 })
            }}
            className="flex flex-wrap gap-2 rounded-2xl border border-stone-200 bg-white p-4"
          >
            <input
              type="text"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Tên danh mục mới..."
              className="flex-1 min-w-[200px] rounded-xl border border-stone-300 px-3 py-2 text-sm"
            />
            <input
              type="number"
              value={catOrder}
              onChange={(e) => setCatOrder(e.target.value)}
              min={1}
              className="w-24 rounded-xl border border-stone-300 px-3 py-2 text-sm"
              aria-label="Thứ tự hiển thị"
            />
            <button
              type="submit"
              className="rounded-xl bg-coffee-700 px-4 py-2 text-sm font-semibold text-white hover:bg-coffee-800"
            >
              Thêm danh mục
            </button>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {categories.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between rounded-2xl border border-stone-200 bg-white p-4"
              >
                <div>
                  <div className="font-semibold text-stone-900">{c.name}</div>
                  <div className="text-xs text-stone-500">Thứ tự: {c.displayOrder}</div>
                </div>
                <button
                  type="button"
                  onClick={() => deleteCatMutation.mutate(c.id)}
                  className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                  aria-label={`Xóa danh mục ${c.name}`}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sub-tab: Topping */}
      {subTab === 'toppings' && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (!topName.trim()) return
              saveTopMutation.mutate({ name: topName.trim(), price: Number(topPrice) || 0 })
            }}
            className="flex flex-wrap gap-2 rounded-2xl border border-stone-200 bg-white p-4"
          >
            <input
              type="text"
              value={topName}
              onChange={(e) => setTopName(e.target.value)}
              placeholder="Tên topping mới..."
              className="flex-1 min-w-[200px] rounded-xl border border-stone-300 px-3 py-2 text-sm"
            />
            <input
              type="number"
              value={topPrice}
              onChange={(e) => setTopPrice(e.target.value)}
              step={1000}
              min={0}
              className="w-32 rounded-xl border border-stone-300 px-3 py-2 text-sm"
              aria-label="Giá topping"
            />
            <button
              type="submit"
              className="rounded-xl bg-coffee-700 px-4 py-2 text-sm font-semibold text-white hover:bg-coffee-800"
            >
              Thêm topping
            </button>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {toppings.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between rounded-2xl border border-stone-200 bg-white p-4"
              >
                <div>
                  <div className="font-semibold text-stone-900">{t.name}</div>
                  <div className="text-xs font-medium text-coffee-700">{formatVnd(t.price)}</div>
                </div>
                <button
                  type="button"
                  onClick={() => deleteTopMutation.mutate(t.id)}
                  className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                  aria-label={`Xóa topping ${t.name}`}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal thêm/sửa sản phẩm */}
      {editingProduct && (
        <ProductFormModal
          initial={editingProduct}
          categories={categories}
          onClose={() => setEditingProduct(null)}
          onSaved={() => {
            setEditingProduct(null)
            invalidateMenu()
          }}
        />
      )}
    </div>
  )
}

function ProductFormModal({ initial, categories, onClose, onSaved }) {
  const [name, setName] = useState(initial.name || '')
  const [categoryId, setCategoryId] = useState(initial.categoryId || categories[0]?.id || '')
  const [description, setDescription] = useState(initial.description || '')
  const [imageUrl, setImageUrl] = useState(initial.imageUrl || '')
  const [variants, setVariants] = useState(
    initial.variants?.length
      ? initial.variants.map((v) => ({ ...v }))
      : [{ sizeName: 'M', price: 45000, isDefault: true }]
  )
  const [saving, setSaving] = useState(false)

  const handleUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const res = await menuApi.uploadImage(file)
      setImageUrl(res.data?.imageUrl || '')
      toast.success('Đã tải ảnh lên!')
    } catch (err) {
      toast.error(err?.message || 'Upload ảnh thất bại.')
    }
  }

  const updateVariant = (idx, field, val) => {
    setVariants((prev) =>
      prev.map((v, i) => (i === idx ? { ...v, [field]: field === 'price' ? Number(val) : val } : v))
    )
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!name.trim()) {
      toast.error('Vui lòng nhập tên món.')
      return
    }
    setSaving(true)
    try {
      const payload = {
        name: name.trim(),
        categoryId,
        description: description.trim(),
        imageUrl: imageUrl.trim(),
        isAvailable: initial.isAvailable !== false,
        variants,
      }
      if (initial.id) {
        await menuApi.updateProduct(initial.id, payload)
      } else {
        await menuApi.createProduct(payload)
      }
      toast.success('Đã lưu sản phẩm!')
      onSaved()
    } catch (err) {
      toast.error(err?.message || 'Không lưu được sản phẩm.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-stone-900">
            {initial.id ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm mới'}
          </h2>
          <button type="button" onClick={onClose} className="rounded-lg p-1 hover:bg-stone-100">
            <X size={18} />
          </button>
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1">Tên món *</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1">Danh mục</label>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1">Mô tả</label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1">Hình ảnh</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="URL ảnh hoặc bấm Tải ảnh..."
              className="flex-1 rounded-xl border border-stone-300 px-3 py-2 text-sm"
            />
            <label className="inline-flex items-center gap-1 rounded-xl border border-stone-300 px-3 py-2 text-xs font-semibold cursor-pointer hover:bg-stone-50">
              <Upload size={14} /> Tải ảnh
              <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
            </label>
          </div>
          {imageUrl && (
            <img src={imageUrl} alt="Preview" className="mt-2 h-24 w-36 rounded-xl object-cover border" />
          )}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-stone-600">Biến thể (Size &amp; Giá)</span>
            <button
              type="button"
              onClick={() => setVariants((p) => [...p, { sizeName: 'XL', price: 60000, isDefault: false }])}
              className="text-xs font-semibold text-coffee-700 hover:underline"
            >
              + Thêm size
            </button>
          </div>
          {variants.map((v, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <input
                type="text"
                value={v.sizeName}
                onChange={(e) => updateVariant(idx, 'sizeName', e.target.value)}
                placeholder="Size"
                className="w-20 rounded-xl border border-stone-300 px-2.5 py-1.5 text-sm"
              />
              <input
                type="number"
                value={v.price}
                onChange={(e) => updateVariant(idx, 'price', e.target.value)}
                step={1000}
                className="flex-1 rounded-xl border border-stone-300 px-2.5 py-1.5 text-sm"
              />
              {variants.length > 1 && (
                <button
                  type="button"
                  onClick={() => setVariants((p) => p.filter((_, i) => i !== idx))}
                  className="text-red-500 p-1"
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-stone-200 px-4 py-2 text-sm text-stone-700"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-coffee-700 px-5 py-2 text-sm font-semibold text-white hover:bg-coffee-800 disabled:opacity-50"
          >
            {saving ? 'Đang lưu...' : 'Lưu sản phẩm'}
          </button>
        </div>
      </form>
    </div>
  )
}
