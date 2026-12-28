import { useEffect, useMemo, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Search, SlidersHorizontal, ShoppingBag, Coffee, MapPin, ChevronLeft, ChevronRight } from 'lucide-react'
import { menuApi, orderApi, queryKeys } from '../../api/coffeeApi'
import { useCartStore } from '../../stores/cartStore'
import { formatVnd } from '../../utils/format'
import SkeletonCard from '../../components/SkeletonCard'
import ErrorState from '../../components/ErrorState'
import EmptyState from '../../components/EmptyState'
import ProductModal from './ProductModal'

const PAGE_SIZE = 8

export default function MenuPage() {
  const [searchParams] = useSearchParams()
  const [selectedCat, setSelectedCat] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [sort, setSort] = useState('')
  const [page, setPage] = useState(1)
  const [selectedProduct, setSelectedProduct] = useState(null)

  const tableId = useCartStore((s) => s.tableId)
  const setTableId = useCartStore((s) => s.setTableId)
  const cartCount = useCartStore((s) => s.items.reduce((sum, x) => sum + x.quantity, 0))
  const subTotal = useCartStore((s) => s.getSubTotal())

  // Đọc ?tableId= từ mã QR bàn
  useEffect(() => {
    const qrTableId = searchParams.get('tableId')
    if (qrTableId) {
      setTableId(qrTableId)
    }
  }, [searchParams, setTableId])

  // Debounce 300ms cho tìm kiếm
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchInput])

  const { data: catRes } = useQuery({
    queryKey: queryKeys.categories,
    queryFn: menuApi.getCategories,
  })

  const { data: topRes } = useQuery({
    queryKey: queryKeys.toppings,
    queryFn: menuApi.getToppings,
  })

  const { data: tablesRes } = useQuery({
    queryKey: queryKeys.tables,
    queryFn: orderApi.getTables,
    enabled: Boolean(tableId),
  })

  const queryParams = useMemo(
    () => ({
      categoryId: selectedCat || undefined,
      search: debouncedSearch || undefined,
      sort: sort || undefined,
      page,
      pageSize: PAGE_SIZE,
    }),
    [selectedCat, debouncedSearch, sort, page]
  )

  const {
    data: prodRes,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: queryKeys.products(queryParams),
    queryFn: () => menuApi.getProducts(queryParams),
    placeholderData: (prev) => prev,
  })

  const categories = catRes?.data || []
  const toppings = topRes?.data || []
  const tables = tablesRes?.data || []
  const currentTable = tables.find((t) => String(t.id) === String(tableId))

  // Tương thích cả 2 kiểu response: { items, totalCount } hoặc mảng ProductDto[] từ BE starter
  const rawData = prodRes?.data
  const products = Array.isArray(rawData) ? rawData : rawData?.items || []
  const totalCount = Array.isArray(rawData) ? rawData.length : rawData?.totalCount ?? products.length
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE))

  const handleResetFilters = () => {
    setSelectedCat('')
    setSearchInput('')
    setDebouncedSearch('')
    setSort('')
    setPage(1)
  }

  return (
    <div className="space-y-6">
      {/* Banner Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-coffee-900 via-coffee-800 to-amber-900 p-6 sm:p-8 text-white shadow-lg">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-amber-200">
            <Coffee size={14} /> Hạt rang mộc mới mỗi ngày
          </span>
          <h1 className="mt-3 text-2xl sm:text-4xl font-bold tracking-tight">
            Roast &amp; Brew — Hương vị cà phê nguyên bản
          </h1>
          <p className="mt-2 text-sm sm:text-base text-amber-100/90">
            Tùy chỉnh size, lượng đá, độ ngọt và topping yêu thích. Đặt tại bàn qua QR hoặc mang đi nhanh chóng.
          </p>
        </div>

        {tableId && (
          <div className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-500/20 border border-emerald-300/40 px-3.5 py-2 text-sm text-emerald-100">
            <MapPin size={16} />
            <span>
              Đang đặt món cho <strong>{currentTable ? currentTable.name : `Bàn #${tableId.slice(0, 6)}`}</strong>
            </span>
            <button
              type="button"
              onClick={() => setTableId('')}
              className="ml-2 text-xs underline hover:text-white"
            >
              Đổi
            </button>
          </div>
        )}
      </section>

      {/* Thanh tìm kiếm & sắp xếp */}
      <section aria-label="Bộ lọc thực đơn" className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Tìm món (VD: Cà phê muối, Matcha, Trà đào...)"
              aria-label="Tìm kiếm món"
              className="w-full rounded-xl border border-stone-300 bg-white pl-10 pr-4 py-2.5 text-sm focus:border-coffee-600 focus:outline-none focus:ring-2 focus:ring-coffee-200"
            />
          </div>

          <div className="flex items-center gap-2">
            <SlidersHorizontal size={16} className="text-stone-500 shrink-0" />
            <select
              aria-label="Sắp xếp thực đơn"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value)
                setPage(1)
              }}
              className="w-full sm:w-48 rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm focus:border-coffee-600 focus:outline-none"
            >
              <option value="">Sắp xếp: Mặc định</option>
              <option value="price_asc">Giá: Thấp → Cao</option>
              <option value="price_desc">Giá: Cao → Thấp</option>
              <option value="name">Tên: A → Z</option>
            </select>
          </div>
        </div>

        {/* Danh mục dạng pills */}
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Danh mục đồ uống">
          <button
            type="button"
            role="tab"
            aria-selected={selectedCat === ''}
            onClick={() => {
              setSelectedCat('')
              setPage(1)
            }}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition ${
              selectedCat === ''
                ? 'bg-coffee-700 text-white shadow-sm'
                : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-100'
            }`}
          >
            Tất cả
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={selectedCat === cat.id}
              onClick={() => {
                setSelectedCat(cat.id)
                setPage(1)
              }}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition ${
                selectedCat === cat.id
                  ? 'bg-coffee-700 text-white shadow-sm'
                  : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-100'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </section>

      {/* Danh sách món */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {Array.from({ length: 8 }).map((_, idx) => (
            <SkeletonCard key={idx} />
          ))}
        </div>
      ) : isError ? (
        <ErrorState message={error?.message || 'Không tải được thực đơn.'} onRetry={refetch} />
      ) : products.length === 0 ? (
        <EmptyState
          title="Không tìm thấy món phù hợp"
          description="Hãy thử đổi từ khóa tìm kiếm hoặc chọn danh mục khác."
          action={
            <button
              type="button"
              onClick={handleResetFilters}
              className="rounded-xl bg-coffee-700 px-4 py-2 text-sm font-medium text-white hover:bg-coffee-800"
            >
              Xem tất cả thực đơn
            </button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {products.map((product) => {
              const variants = product.variants || []
              const minPrice = variants.length ? Math.min(...variants.map((v) => v.price)) : 0
              const unavailable = product.isAvailable === false

              return (
                <article
                  key={product.id}
                  className={`group flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition ${
                    unavailable ? 'opacity-75' : 'hover:shadow-md hover:-translate-y-0.5'
                  }`}
                >
                  <div className="relative h-44 bg-stone-100 overflow-hidden">
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      loading="lazy"
                      className={`h-full w-full object-cover transition duration-300 ${
                        unavailable ? 'grayscale' : 'group-hover:scale-105'
                      }`}
                    />
                    <span className="absolute top-2.5 left-2.5 rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-medium text-stone-700 shadow-sm">
                      {product.categoryName || 'Đồ uống'}
                    </span>
                    {unavailable && (
                      <div className="absolute inset-0 bg-stone-900/45 flex items-center justify-center">
                        <span className="rounded-full bg-red-600 px-3.5 py-1 text-xs font-bold uppercase tracking-wide text-white shadow">
                          Hết món
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col p-4">
                    <h2 className="font-semibold text-stone-900 line-clamp-1">{product.name}</h2>
                    <p className="mt-1 text-xs text-stone-500 line-clamp-2 flex-1">
                      {product.description || 'Thức uống pha chế tươi mỗi ngày.'}
                    </p>
                    <div className="mt-4 flex items-center justify-between gap-2">
                      <div>
                        <span className="text-xs text-stone-400 block">Giá từ</span>
                        <span className="font-bold text-coffee-700">{formatVnd(minPrice)}</span>
                      </div>
                      <button
                        type="button"
                        disabled={unavailable}
                        onClick={() => setSelectedProduct(product)}
                        className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                          unavailable
                            ? 'bg-stone-200 text-stone-500 cursor-not-allowed'
                            : 'bg-coffee-700 text-white hover:bg-coffee-800'
                        }`}
                      >
                        {unavailable ? 'Tạm hết' : '+ Chọn món'}
                      </button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>

          {/* Phân trang */}
          {totalPages > 1 && (
            <nav aria-label="Phân trang thực đơn" className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-sm disabled:opacity-40 hover:bg-stone-100"
              >
                <ChevronLeft size={16} /> Trước
              </button>
              <span className="px-3 text-sm text-stone-600">
                Trang <strong>{page}</strong> / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-sm disabled:opacity-40 hover:bg-stone-100"
              >
                Sau <ChevronRight size={16} />
              </button>
            </nav>
          )}
        </>
      )}

      {/* Thanh giỏ hàng nổi trên mobile */}
      {cartCount > 0 && (
        <div className="fixed bottom-4 inset-x-4 sm:left-auto sm:right-6 sm:w-80 z-30 no-print">
          <Link
            to="/checkout"
            className="flex items-center justify-between rounded-2xl bg-coffee-800 px-4 py-3 text-white shadow-xl hover:bg-coffee-900 transition"
          >
            <span className="flex items-center gap-2 text-sm font-semibold">
              <ShoppingBag size={18} />
              Giỏ hàng ({cartCount} món)
            </span>
            <span className="font-bold text-amber-200">{formatVnd(subTotal)}</span>
          </Link>
        </div>
      )}

      {selectedProduct && (
        <ProductModal
          product={selectedProduct}
          toppings={toppings}
          onClose={() => setSelectedProduct(null)}
        />
      )}
    </div>
  )
}
