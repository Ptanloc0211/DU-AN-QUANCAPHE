import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Plus,
  Pencil,
  Trash2,
  Upload,
  Search,
  X,
  Coffee,
  FolderTree,
  Sparkles,
  CheckCircle2,
  XCircle,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { menuApi } from '../../api/coffeeApi'
import { formatVnd } from '../../utils/format'
import ProductImage from '../../components/ProductImage'

const TABS = [
  { id: 'products', label: 'Sản phẩm', icon: Coffee },
  { id: 'categories', label: 'Danh mục', icon: FolderTree },
  { id: 'toppings', label: 'Topping', icon: Sparkles },
]

// ==================== TAB 1: SẢN PHẨM ====================

function ProductFormModal({ product, categories, onClose, onSaved }) {
  const isEdit = Boolean(product)
  const [name, setName] = useState(product?.name || '')
  const [categoryId, setCategoryId] = useState(product?.categoryId || categories[0]?.id || '')
  const [description, setDescription] = useState(product?.description || '')
  const [imageUrl, setImageUrl] = useState(product?.imageUrl || '')
  const [isAvailable, setIsAvailable] = useState(product?.isAvailable ?? true)
  const [variants, setVariants] = useState(
    product?.variants?.length > 0
      ? product.variants.map((v) => ({
          id: v.id,
          sizeName: v.sizeName,
          price: v.price,
          isDefault: v.isDefault,
        }))
      : [
          { id: null, sizeName: 'M', price: 35000, isDefault: true },
          { id: null, sizeName: 'L', price: 42000, isDefault: false },
        ]
  )
  const [uploading, setUploading] = useState(false)

  useEffect(() => {
    if (!categoryId && categories.length > 0) {
      setCategoryId(categories[0].id)
    }
  }, [categoryId, categories])

  const saveMutation = useMutation({
    mutationFn: (payload) =>
      isEdit ? menuApi.updateProduct(product.id, payload) : menuApi.createProduct(payload),
    onSuccess: (res) => {
      toast.success(res.message || (isEdit ? 'Đã cập nhật sản phẩm.' : 'Đã thêm sản phẩm mới.'))
      onSaved()
    },
    onError: (err) => toast.error(err.message),
  })

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    const validTypes = ['image/jpeg', 'image/png', 'image/webp']
    if (!validTypes.includes(file.type)) {
      toast.error('Chỉ hỗ trợ ảnh JPG, PNG hoặc WEBP.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Dung lượng ảnh tối đa là 5MB.')
      return
    }

    setUploading(true)
    try {
      const res = await menuApi.uploadImage(file)
      setImageUrl(res.data.imageUrl)
      toast.success('Đã tải ảnh lên thành công!')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const handleVariantChange = (idx, field, value) => {
    setVariants((prev) =>
      prev.map((v, i) => {
        if (field === 'isDefault') {
          return { ...v, isDefault: i === idx }
        }
        return i === idx ? { ...v, [field]: value } : v
      })
    )
  }

  const handleAddVariant = () => {
    setVariants((prev) => [
      ...prev,
      { id: null, sizeName: '', price: 35000, isDefault: prev.length === 0 },
    ])
  }

  const handleRemoveVariant = (idx) => {
    setVariants((prev) => {
      if (prev.length <= 1) {
        toast.error('Sản phẩm cần ít nhất 1 kích cỡ (size).')
        return prev
      }
      const next = prev.filter((_, i) => i !== idx)
      if (!next.some((v) => v.isDefault)) {
        next[0] = { ...next[0], isDefault: true }
      }
      return next
    })
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!categoryId) {
      toast.error('Vui lòng chọn danh mục.')
      return
    }
    if (!name.trim()) {
      toast.error('Vui lòng nhập tên món.')
      return
    }

    const cleanedVariants = variants.map((v) => ({
      ...(isEdit ? { id: v.id || null } : {}),
      sizeName: v.sizeName.trim(),
      price: Number(v.price),
      isDefault: v.isDefault,
    }))

    if (cleanedVariants.some((v) => !v.sizeName || Number.isNaN(v.price) || v.price <= 0)) {
      toast.error('Vui lòng nhập đầy đủ tên size và giá lớn hơn 0.')
      return
    }

    saveMutation.mutate({
      categoryId,
      name: name.trim(),
      description: description.trim() || null,
      imageUrl: imageUrl.trim() || null,
      ...(isEdit ? { isAvailable } : {}),
      variants: cleanedVariants,
    })
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-stone-100"
          aria-label="Đóng"
        >
          <X className="w-5 h-5" />
        </button>

        <h3 className="text-xl font-bold text-coffee-900 mb-4">
          {isEdit ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm mới'}
        </h3>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Danh mục *</label>
              <select
                required
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {!c.isActive ? '(Đang ẩn)' : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Tên món *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="VD: Cà phê muối"
                className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Mô tả</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mô tả ngắn gọn về hương vị món..."
              className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
            />
          </div>

          {/* Ảnh sản phẩm: Upload hoặc dán URL */}
          <div>
            <label className="block text-sm font-medium mb-1">Hình ảnh sản phẩm</label>
            <div className="flex flex-col sm:flex-row gap-3 items-start">
              <ProductImage
                src={imageUrl}
                alt="Preview"
                className="w-24 h-24 rounded-xl object-cover border border-stone-200 shrink-0"
              />
              <div className="flex-1 w-full space-y-2">
                <div className="flex gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-coffee-50 border border-coffee-200 text-coffee-900 text-sm font-medium cursor-pointer hover:bg-coffee-100">
                    <Upload className="w-4 h-4" />
                    <span>{uploading ? 'Đang tải...' : 'Tải ảnh từ máy'}</span>
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp"
                      disabled={uploading}
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                  {imageUrl && (
                    <button
                      type="button"
                      onClick={() => setImageUrl('')}
                      className="px-3 py-2 rounded-lg border border-stone-200 text-xs text-stone-600 hover:bg-stone-100"
                    >
                      Xóa ảnh
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="Hoặc dán đường dẫn URL ảnh (https://...)"
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
                />
                <p className="text-xs text-stone-400">
                  Hỗ trợ JPG, PNG, WEBP tối đa 5MB hoặc dán link ảnh trực tiếp.
                </p>
              </div>
            </div>
          </div>

          {/* Danh sách kích cỡ (Variants) động */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium">Kích cỡ &amp; Giá bán *</label>
              <button
                type="button"
                onClick={handleAddVariant}
                className="inline-flex items-center gap-1 text-xs font-medium text-coffee-700 hover:underline"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm size</span>
              </button>
            </div>
            <div className="space-y-2">
              {variants.map((variant, idx) => (
                <div
                  key={variant.id || `new-${idx}`}
                  className="grid grid-cols-12 gap-2 items-center bg-stone-50 p-2.5 rounded-xl border border-stone-200"
                >
                  <div className="col-span-4">
                    <input
                      type="text"
                      required
                      value={variant.sizeName}
                      onChange={(e) => handleVariantChange(idx, 'sizeName', e.target.value)}
                      placeholder="Size (S, M, L...)"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 text-sm bg-white"
                    />
                  </div>
                  <div className="col-span-4">
                    <input
                      type="number"
                      required
                      min="1000"
                      step="1000"
                      value={variant.price}
                      onChange={(e) => handleVariantChange(idx, 'price', e.target.value)}
                      placeholder="Giá (VNĐ)"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 text-sm bg-white"
                    />
                  </div>
                  <label className="col-span-3 flex items-center gap-1.5 text-xs text-stone-700 cursor-pointer">
                    <input
                      type="radio"
                      name="defaultVariant"
                      checked={variant.isDefault}
                      onChange={() => handleVariantChange(idx, 'isDefault', true)}
                      className="accent-coffee-700"
                    />
                    <span>Mặc định</span>
                  </label>
                  <div className="col-span-1 text-right">
                    <button
                      type="button"
                      onClick={() => handleRemoveVariant(idx)}
                      className="p-1 text-stone-400 hover:text-red-600"
                      title="Xóa size"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {isEdit && (
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(e) => setIsAvailable(e.target.checked)}
                className="accent-coffee-700 w-4 h-4"
              />
              <span>Đang mở bán (bỏ chọn để đánh dấu tạm hết hàng)</span>
            </label>
          )}

          <div className="pt-4 border-t border-stone-200 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-stone-300 text-sm font-medium hover:bg-stone-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saveMutation.isPending || uploading}
              className="px-5 py-2 rounded-xl bg-coffee-700 text-white text-sm font-semibold hover:bg-coffee-900 transition disabled:opacity-50"
            >
              {saveMutation.isPending ? 'Đang lưu...' : isEdit ? 'Lưu thay đổi' : 'Thêm sản phẩm'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function ProductsTab() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [modalProduct, setModalProduct] = useState(undefined) // undefined = closed, null = create, obj = edit

  const { data: categoriesRes } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: () => menuApi.getCategories({ includeInactive: true }),
  })

  const { data: productsRes, isLoading } = useQuery({
    queryKey: ['admin-products', search, categoryFilter],
    queryFn: () =>
      menuApi.getProducts({
        search: search.trim() || undefined,
        categoryId: categoryFilter || undefined,
        includeUnavailable: true,
        page: 1,
        pageSize: 100,
      }),
  })

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-products'] })
    queryClient.invalidateQueries({ queryKey: ['products'] })
    queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] })
    queryClient.invalidateQueries({ queryKey: ['admin-categories'] })
  }

  const toggleMutation = useMutation({
    mutationFn: ({ id, isAvailable }) => menuApi.updateProductAvailability(id, isAvailable),
    onSuccess: (res) => {
      toast.success(res.message)
      invalidateAll()
    },
    onError: (err) => toast.error(err.message),
  })

  const deleteMutation = useMutation({
    mutationFn: menuApi.deleteProduct,
    onSuccess: (res) => {
      toast.success(res.message || 'Đã xóa sản phẩm.')
      invalidateAll()
    },
    onError: (err) => toast.error(err.message),
  })

  const categories = categoriesRes?.data || []
  const products = productsRes?.data?.items || []

  const handleDelete = (product) => {
    if (!window.confirm(`Bạn có chắc muốn xóa món "${product.name}"?`)) return
    deleteMutation.mutate(product.id)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3 justify-between">
        <div className="flex flex-1 gap-2">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm món..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white"
          >
            <option value="">Tất cả danh mục</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => setModalProduct(null)}
          disabled={categories.length === 0}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-coffee-700 text-white text-sm font-semibold hover:bg-coffee-900 transition disabled:opacity-50"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm món mới</span>
        </button>
      </div>

      {isLoading ? (
        <div className="text-center py-10 text-stone-500 text-sm">Đang tải danh sách sản phẩm...</div>
      ) : products.length === 0 ? (
        <div className="text-center py-10 text-stone-500 text-sm">Chưa có sản phẩm nào.</div>
      ) : (
        <div className="divide-y divide-stone-100">
          {products.map((p) => (
            <div
              key={p.id}
              className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <ProductImage
                  src={p.imageUrl}
                  alt={p.name}
                  className={`w-14 h-14 rounded-xl object-cover border border-stone-200 shrink-0 ${
                    !p.isAvailable ? 'grayscale opacity-60' : ''
                  }`}
                />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-coffee-900">{p.name}</span>
                    {!p.isAvailable && (
                      <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[11px] font-semibold">
                        Hết món
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-stone-500 mt-0.5">
                    {p.categoryName} ·{' '}
                    {p.variants.map((v) => `${v.sizeName}: ${formatVnd(v.price)}`).join(' | ')}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-center">
                <button
                  type="button"
                  disabled={toggleMutation.isPending}
                  onClick={() =>
                    toggleMutation.mutate({ id: p.id, isAvailable: !p.isAvailable })
                  }
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                    p.isAvailable
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      : 'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100'
                  }`}
                  title={p.isAvailable ? 'Bấm để báo hết món' : 'Bấm để mở bán lại'}
                >
                  {p.isAvailable ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Đang bán</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Tạm hết</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setModalProduct(p)}
                  className="p-2 rounded-lg text-stone-500 hover:bg-coffee-50 hover:text-coffee-700"
                  title="Chỉnh sửa"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(p)}
                  className="p-2 rounded-lg text-stone-400 hover:bg-red-50 hover:text-red-600"
                  title="Xóa món"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalProduct !== undefined && (
        <ProductFormModal
          product={modalProduct}
          categories={categories}
          onClose={() => setModalProduct(undefined)}
          onSaved={() => {
            setModalProduct(undefined)
            invalidateAll()
          }}
        />
      )}
    </div>
  )
}

// ==================== TAB 2: DANH MỤC ====================

function CategoriesTab() {
  const queryClient = useQueryClient()
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState({ name: '', description: '', displayOrder: 0, isActive: true })

  const { data: categoriesRes, isLoading } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: () => menuApi.getCategories({ includeInactive: true }),
  })

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-categories'] })
    queryClient.invalidateQueries({ queryKey: ['categories'] })
    queryClient.invalidateQueries({ queryKey: ['products'] })
  }

  const saveMutation = useMutation({
    mutationFn: (payload) =>
      editingId ? menuApi.updateCategory(editingId, payload) : menuApi.createCategory(payload),
    onSuccess: (res) => {
      toast.success(res.message)
      setEditingId(null)
      setForm({ name: '', description: '', displayOrder: 0, isActive: true })
      invalidate()
    },
    onError: (err) => toast.error(err.message),
  })

  const deleteMutation = useMutation({
    mutationFn: menuApi.deleteCategory,
    onSuccess: (res) => {
      toast.success(res.message || 'Đã xóa danh mục.')
      invalidate()
    },
    onError: (err) => toast.error(err.message),
  })

  const categories = categoriesRes?.data || []

  const handleSubmit = (e) => {
    e.preventDefault()
    saveMutation.mutate({
      name: form.name.trim(),
      description: form.description.trim() || null,
      displayOrder: Number(form.displayOrder) || 0,
      isActive: form.isActive,
    })
  }

  const startEdit = (cat) => {
    setEditingId(cat.id)
    setForm({
      name: cat.name,
      description: cat.description || '',
      displayOrder: cat.displayOrder,
      isActive: cat.isActive,
    })
  }

  const cancelEdit = () => {
    setEditingId(null)
    setForm({ name: '', description: '', displayOrder: 0, isActive: true })
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <form
        onSubmit={handleSubmit}
        className="bg-stone-50 p-5 rounded-xl border border-stone-200 space-y-3 h-fit"
      >
        <h3 className="font-bold text-coffee-900">
          {editingId ? 'Sửa danh mục' : 'Thêm danh mục mới'}
        </h3>
        <div>
          <label className="block text-sm font-medium mb-1">Tên danh mục *</label>
          <input
            type="text"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="VD: Đá xay"
            className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Mô tả</label>
          <input
            type="text"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Thứ tự hiển thị</label>
          <input
            type="number"
            value={form.displayOrder}
            onChange={(e) => setForm({ ...form, displayOrder: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
          />
        </div>
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={form.isActive}
            onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
            className="accent-coffee-700 w-4 h-4"
          />
          <span>Hiển thị trên Menu</span>
        </label>
        <div className="flex gap-2 pt-1">
          <button
            type="submit"
            disabled={saveMutation.isPending}
            className="flex-1 py-2 rounded-xl bg-coffee-700 text-white text-sm font-semibold hover:bg-coffee-900 transition"
          >
            {editingId ? 'Lưu cập nhật' : 'Thêm danh mục'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={cancelEdit}
              className="px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white hover:bg-stone-100"
            >
              Hủy
            </button>
          )}
        </div>
      </form>

      <div className="lg:col-span-2 divide-y divide-stone-100">
        {isLoading ? (
          <div className="text-center py-8 text-stone-500 text-sm">Đang tải danh mục...</div>
        ) : (
          categories.map((cat) => (
            <div key={cat.id} className="py-3 flex items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-coffee-900">{cat.name}</span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-stone-100 text-stone-600">
                    Thứ tự: {cat.displayOrder}
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-coffee-50 text-coffee-700">
                    {cat.productCount} món
                  </span>
                  {!cat.isActive && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-stone-200 text-stone-600">
                      Đang ẩn
                    </span>
                  )}
                </div>
                {cat.description && <p className="text-xs text-stone-500 mt-0.5">{cat.description}</p>}
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => startEdit(cat)}
                  className="p-2 rounded-lg text-stone-500 hover:bg-coffee-50 hover:text-coffee-700"
                  title="Sửa danh mục"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!window.confirm(`Xóa danh mục "${cat.name}"?`)) return
                    deleteMutation.mutate(cat.id)
                  }}
                  className="p-2 rounded-lg text-stone-400 hover:bg-red-50 hover:text-red-600"
                  title="Xóa danh mục"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

// ==================== TAB 3: TOPPING ====================

function ToppingsTab() {
  const queryClient = useQueryClient()
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState({ name: '', price: 10000, isAvailable: true })

  const { data: toppingsRes, isLoading } = useQuery({
    queryKey: ['admin-toppings'],
    queryFn: () => menuApi.getToppings({ includeUnavailable: true }),
  })

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-toppings'] })
    queryClient.invalidateQueries({ queryKey: ['toppings'] })
  }

  const saveMutation = useMutation({
    mutationFn: (payload) =>
      editingId ? menuApi.updateTopping(editingId, payload) : menuApi.createTopping(payload),
    onSuccess: (res) => {
      toast.success(res.message)
      setEditingId(null)
      setForm({ name: '', price: 10000, isAvailable: true })
      invalidate()
    },
    onError: (err) => toast.error(err.message),
  })

  const deleteMutation = useMutation({
    mutationFn: menuApi.deleteTopping,
    onSuccess: (res) => {
      toast.success(res.message || 'Đã xóa topping.')
      invalidate()
    },
    onError: (err) => toast.error(err.message),
  })

  const toppings = toppingsRes?.data || []

  const handleSubmit = (e) => {
    e.preventDefault()
    saveMutation.mutate({
      name: form.name.trim(),
      price: Number(form.price),
      isAvailable: form.isAvailable,
    })
  }

  const startEdit = (t) => {
    setEditingId(t.id)
    setForm({ name: t.name, price: t.price, isAvailable: t.isAvailable })
  }

  const cancelEdit = () => {
    setEditingId(null)
    setForm({ name: '', price: 10000, isAvailable: true })
  }

  const toggleAvailable = (t) => {
    menuApi
      .updateTopping(t.id, { name: t.name, price: t.price, isAvailable: !t.isAvailable })
      .then(() => {
        toast.success(t.isAvailable ? 'Đã tạm ẩn topping.' : 'Đã mở lại topping.')
        invalidate()
      })
      .catch((err) => toast.error(err.message))
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <form
        onSubmit={handleSubmit}
        className="bg-stone-50 p-5 rounded-xl border border-stone-200 space-y-3 h-fit"
      >
        <h3 className="font-bold text-coffee-900">
          {editingId ? 'Sửa topping' : 'Thêm topping mới'}
        </h3>
        <div>
          <label className="block text-sm font-medium mb-1">Tên topping *</label>
          <input
            type="text"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="VD: Trân châu đường đen"
            className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Giá (VNĐ) *</label>
          <input
            type="number"
            required
            min="0"
            step="1000"
            value={form.price}
            onChange={(e) => setForm({ ...form, price: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm bg-white"
          />
        </div>
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={form.isAvailable}
            onChange={(e) => setForm({ ...form, isAvailable: e.target.checked })}
            className="accent-coffee-700 w-4 h-4"
          />
          <span>Còn hàng</span>
        </label>
        <div className="flex gap-2 pt-1">
          <button
            type="submit"
            disabled={saveMutation.isPending}
            className="flex-1 py-2 rounded-xl bg-coffee-700 text-white text-sm font-semibold hover:bg-coffee-900 transition"
          >
            {editingId ? 'Lưu cập nhật' : 'Thêm topping'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={cancelEdit}
              className="px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white hover:bg-stone-100"
            >
              Hủy
            </button>
          )}
        </div>
      </form>

      <div className="lg:col-span-2 divide-y divide-stone-100">
        {isLoading ? (
          <div className="text-center py-8 text-stone-500 text-sm">Đang tải topping...</div>
        ) : (
          toppings.map((t) => (
            <div key={t.id} className="py-3 flex items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-coffee-900">{t.name}</span>
                  {!t.isAvailable && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-700">
                      Hết hàng
                    </span>
                  )}
                </div>
                <div className="text-xs font-medium text-coffee-700 mt-0.5">
                  +{formatVnd(t.price)}
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => toggleAvailable(t)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium border ${
                    t.isAvailable
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'border-amber-200 bg-amber-50 text-amber-700'
                  }`}
                >
                  {t.isAvailable ? 'Còn hàng' : 'Tạm hết'}
                </button>
                <button
                  type="button"
                  onClick={() => startEdit(t)}
                  className="p-2 rounded-lg text-stone-500 hover:bg-coffee-50 hover:text-coffee-700"
                  title="Sửa topping"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!window.confirm(`Xóa topping "${t.name}"?`)) return
                    deleteMutation.mutate(t.id)
                  }}
                  className="p-2 rounded-lg text-stone-400 hover:bg-red-50 hover:text-red-600"
                  title="Xóa topping"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

// ==================== COMPONENT CHÍNH (NHÚNG VÀO AdminPage) ====================

export default function MenuManagement() {
  const [activeTab, setActiveTab] = useState('products')

  return (
    <div className="bg-white rounded-2xl border border-coffee-200 overflow-hidden">
      <div className="px-6 pt-5 pb-0 border-b border-stone-200 flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-lg font-bold text-coffee-900 pb-3">Quản lý Thực đơn &amp; Danh mục</h2>
        <div className="flex gap-1">
          {TABS.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition ${
                  isActive
                    ? 'border-coffee-700 text-coffee-900'
                    : 'border-transparent text-stone-500 hover:text-stone-800'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="p-6">
        {activeTab === 'products' && <ProductsTab />}
        {activeTab === 'categories' && <CategoriesTab />}
        {activeTab === 'toppings' && <ToppingsTab />}
      </div>
    </div>
  )
}
