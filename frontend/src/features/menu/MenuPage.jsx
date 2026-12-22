import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Plus,
  Search,
  SlidersHorizontal,
  X,
  QrCode,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { menuApi } from '../../api/coffeeApi'
import { useCartStore } from '../../stores/cartStore'
import { formatVnd } from '../../utils/format'
import ProductImage from '../../components/ProductImage'
import Pagination from '../../components/Pagination'
import MenuCardSkeleton from '../../components/MenuCardSkeleton'
import ProductModal from './ProductModal'

const PAGE_SIZE = 12

const SORT_OPTIONS = [
  { value: '', label: 'Mặc định' },
  { value: 'price_asc', label: 'Giá: Thấp đến Cao' },
  { value: 'price_desc', label: 'Giá: Cao đến Thấp' },
  { value: 'name_asc', label: 'Tên: A – Z' },
  { value: 'newest', label: 'Mới nhất' },
]

export default function MenuPage() {
  const [searchParams] = useSearchParams()
  const setTableId = useCartStore((s) => s.setTableId)
  const tableId = useCartStore((s) => s.tableId)

  const [selectedCategory, setSelectedCategory] = useState(null)
  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [sortBy, setSortBy] = useState('')
  const [page, setPage] = useState(1)
  const [activeProduct, setActiveProduct] = useState(null)

  // Đọc ?tableId=... khi khách quét mã QR tại bàn (phối hợp Cặp 3 & Cặp 4)
  useEffect(() => {
    const qrTableId = searchParams.get('tableId')
    if (qrTableId) {
      setTableId(qrTableId)
      toast.success('Đã ghi nhận bàn từ mã QR!')
    }
  }, [searchParams, setTableId])

  // Debounce 300ms cho ô tìm kiếm
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchInput])

  const { data: categoriesRes } = useQuery({
    queryKey: ['categories'],
    queryFn: () => menuApi.getCategories(),
  })

  const queryParams = {
    categoryId: selectedCategory || undefined,
    search: debouncedSearch || undefined,
    minPrice: minPrice !== '' ? Number(minPrice) : undefined,
    maxPrice: maxPrice !== '' ? Number(maxPrice) : undefined,
    sortBy: sortBy || undefined,
    includeUnavailable: true,
    page,
    pageSize: PAGE_SIZE,
  }

  const { data: productsRes, isLoading, isFetching } = useQuery({
    queryKey: ['products', queryParams],
    queryFn: () => menuApi.getProducts(queryParams),
    placeholderData: (prev) => prev,
  })

  const { data: toppingsRes } = useQuery({
    queryKey: ['toppings'],
    queryFn: () => menuApi.getToppings(),
  })

  const categories = categoriesRes?.data || []
  const pagedData = productsRes?.data
  const products = pagedData?.items || []
  const totalItems = pagedData?.totalItems || 0
  const totalPages = pagedData?.totalPages || 0
  const toppings = toppingsRes?.data || []

  const hasActiveFilters = Boolean(
    selectedCategory || debouncedSearch || minPrice !== '' || maxPrice !== '' || sortBy
  )

  const handleResetFilters = () => {
    setSelectedCategory(null)
    setSearchInput('')
    setDebouncedSearch('')
    setMinPrice('')
    setMaxPrice('')
    setSortBy('')
    setPage(1)
  }

  return (
    <div>
      <section className="rounded-2xl bg-gradient-to-r from-coffee-900 to-coffee-700 text-white p-8 mb-6">
        <h1 className="text-3xl font-bold">Hương vị cà phê rang mộc mỗi ngày</h1>
        <p className="text-coffee-100 mt-2 max-w-xl">
          Chọn món yêu thích, tùy chỉnh Size, lượng đá/đường và topping theo gu của bạn.
        </p>
        {tableId && (
          <div className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/15 text-sm">
            <QrCode className="w-4 h-4" />
            <span>Đang đặt món tại bàn (đã quét QR)</span>
          </div>
        )}
      </section>

      {/* Thanh tìm kiếm, lọc giá & sắp xếp */}
      <div className="bg-white p-4 rounded-2xl border border-coffee-200 mb-5 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Tìm món theo tên hoặc mô tả..."
              className="w-full pl-9 pr-8 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-coffee-500"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
                aria-label="Xóa từ khóa"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="md:col-span-4 flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-stone-400 shrink-0 hidden sm:block" />
            <input
              type="number"
              min="0"
              step="1000"
              value={minPrice}
              onChange={(e) => {
                setMinPrice(e.target.value)
                setPage(1)
              }}
              placeholder="Giá từ (đ)"
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-coffee-500"
            />
            <span className="text-stone-400 text-sm">–</span>
            <input
              type="number"
              min="0"
              step="1000"
              value={maxPrice}
              onChange={(e) => {
                setMaxPrice(e.target.value)
                setPage(1)
              }}
              placeholder="Đến (đ)"
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-coffee-500"
            />
          </div>

          <div className="md:col-span-3 flex items-center gap-2">
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value)
                setPage(1)
              }}
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-coffee-500"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                title="Xóa bộ lọc"
                className="px-3 py-2 rounded-xl border border-stone-300 text-xs font-medium text-stone-600 hover:bg-stone-100 shrink-0"
              >
                Đặt lại
              </button>
            )}
          </div>
        </div>

        {/* Bộ lọc danh mục */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => {
                setSelectedCategory(null)
                setPage(1)
              }}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition ${
                selectedCategory === null
                  ? 'bg-coffee-700 text-white'
                  : 'bg-coffee-50 border border-coffee-200 hover:bg-coffee-100 text-stone-700'
              }`}
            >
              Tất cả
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => {
                  setSelectedCategory(cat.id)
                  setPage(1)
                }}
                className={`px-4 py-1.5 rounded-full text-sm font-medium transition ${
                  selectedCategory === cat.id
                    ? 'bg-coffee-700 text-white'
                    : 'bg-coffee-50 border border-coffee-200 hover:bg-coffee-100 text-stone-700'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
          {!isLoading && (
            <span className="text-xs text-stone-500">
              {isFetching ? 'Đang cập nhật...' : `Hiển thị ${products.length} / ${totalItems} món`}
            </span>
          )}
        </div>
      </div>

      {/* Danh sách sản phẩm */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, idx) => (
            <MenuCardSkeleton key={idx} />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="bg-white rounded-2xl border border-coffee-200 p-12 text-center">
          <p className="text-stone-600 font-medium">Không tìm thấy món phù hợp với bộ lọc hiện tại.</p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-4 px-4 py-2 rounded-xl bg-coffee-700 text-white text-sm font-medium hover:bg-coffee-900 transition"
            >
              Xem toàn bộ Menu
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((product) => {
              const defaultVariant =
                product.variants.find((v) => v.isDefault) || product.variants[0]
              const isUnavailable = !product.isAvailable

              return (
                <div
                  key={product.id}
                  className={`bg-white rounded-2xl border border-coffee-200 overflow-hidden shadow-sm transition flex flex-col ${
                    isUnavailable ? 'opacity-70' : 'hover:shadow-md'
                  }`}
                >
                  <div className="relative">
                    <ProductImage
                      src={product.imageUrl}
                      alt={product.name}
                      className={`w-full h-48 object-cover ${isUnavailable ? 'grayscale' : ''}`}
                    />
                    {isUnavailable && (
                      <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                        <span className="px-3.5 py-1.5 rounded-full bg-red-600 text-white text-xs font-bold uppercase tracking-wider shadow">
                          Hết món
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="p-5 flex-1 flex flex-col">
                    <span className="text-xs font-medium text-coffee-700 uppercase tracking-wider">
                      {product.categoryName}
                    </span>
                    <h3 className="text-lg font-bold text-coffee-900 mt-1">{product.name}</h3>
                    <p className="text-sm text-stone-500 mt-1 line-clamp-2 flex-1">
                      {product.description}
                    </p>
                    <div className="mt-4 flex items-center justify-between">
                      <span className="text-lg font-bold text-coffee-700">
                        {defaultVariant ? formatVnd(defaultVariant.price) : '--'}
                      </span>
                      <button
                        disabled={isUnavailable}
                        onClick={() => setActiveProduct(product)}
                        className={`flex items-center gap-1 px-3.5 py-2 rounded-xl text-sm font-medium transition ${
                          isUnavailable
                            ? 'bg-stone-200 text-stone-500 cursor-not-allowed'
                            : 'bg-coffee-700 text-white hover:bg-coffee-900'
                        }`}
                      >
                        {!isUnavailable && <Plus className="w-4 h-4" />}
                        <span>{isUnavailable ? 'Hết món' : 'Chọn món'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Phân trang */}
          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}

      {activeProduct && (
        <ProductModal
          product={activeProduct}
          toppings={toppings}
          onClose={() => setActiveProduct(null)}
        />
      )}
    </div>
  )
}
