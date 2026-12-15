import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { menuApi } from '../../api/coffeeApi'
import { formatVnd } from '../../utils/format'
import ProductModal from './ProductModal'

export default function MenuPage() {
  const [selectedCategory, setSelectedCategory] = useState(null)
  const [activeProduct, setActiveProduct] = useState(null)

  const { data: categoriesRes } = useQuery({
    queryKey: ['categories'],
    queryFn: menuApi.getCategories,
  })

  const { data: productsRes, isLoading } = useQuery({
    queryKey: ['products', selectedCategory],
    queryFn: () => menuApi.getProducts(selectedCategory),
  })

  const { data: toppingsRes } = useQuery({
    queryKey: ['toppings'],
    queryFn: menuApi.getToppings,
  })

  const categories = categoriesRes?.data || []
  const products = productsRes?.data || []
  const toppings = toppingsRes?.data || []

  return (
    <div>
      <section className="rounded-2xl bg-gradient-to-r from-coffee-900 to-coffee-700 text-white p-8 mb-8">
        <h1 className="text-3xl font-bold">Huong vi ca phe rang moc moi ngay</h1>
        <p className="text-coffee-100 mt-2 max-w-xl">
          Chon mon yeu thich, tuy chinh Size, luong da/duong va topping theo gu cua ban.
        </p>
      </section>

      <div className="flex flex-wrap gap-2 mb-6">
        <button
          onClick={() => setSelectedCategory(null)}
          className={`px-4 py-2 rounded-full text-sm font-medium transition ${
            selectedCategory === null
              ? 'bg-coffee-700 text-white'
              : 'bg-white border border-coffee-200 hover:bg-coffee-100'
          }`}
        >
          Tat ca
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setSelectedCategory(cat.id)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition ${
              selectedCategory === cat.id
                ? 'bg-coffee-700 text-white'
                : 'bg-white border border-coffee-200 hover:bg-coffee-100'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-stone-500">Dang tai menu...</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((product) => {
            const defaultVariant =
              product.variants.find((v) => v.isDefault) || product.variants[0]
            return (
              <div
                key={product.id}
                className="bg-white rounded-2xl border border-coffee-200 overflow-hidden shadow-sm hover:shadow-md transition flex flex-col"
              >
                <img
                  src={
                    product.imageUrl ||
                    'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=600'
                  }
                  alt={product.name}
                  className="w-full h-48 object-cover"
                />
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
                      onClick={() => setActiveProduct(product)}
                      className="flex items-center gap-1 px-3.5 py-2 rounded-xl bg-coffee-700 text-white text-sm font-medium hover:bg-coffee-900 transition"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Chon mon</span>
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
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
