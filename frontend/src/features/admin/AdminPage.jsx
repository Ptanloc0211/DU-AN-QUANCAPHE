import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BarChart3, Coffee, Plus, QrCode, Trash2 } from 'lucide-react'
import { dashboardApi, menuApi } from '../../api/coffeeApi'
import { formatVnd } from '../../utils/format'
import AdminOverviewTab from './AdminOverviewTab'
import AdminTablesTab from './AdminTablesTab'

const ADMIN_TABS = [
  { key: 'overview', label: 'Tổng quan & Báo cáo', icon: BarChart3 },
  { key: 'menu', label: 'Quản lý Menu', icon: Coffee },
  { key: 'tables', label: 'Quản lý Bàn & QR', icon: QrCode },
]

export default function AdminPage() {
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState('overview')
  const [menuError, setMenuError] = useState('')
  const [form, setForm] = useState({
    categoryId: '',
    name: '',
    description: '',
    imageUrl: '',
    priceM: 45000,
    priceL: 52000,
  })

  const { data: summaryRes } = useQuery({
    queryKey: ['dashboard-summary'],
    queryFn: dashboardApi.getSummary,
  })
  const { data: categoriesRes } = useQuery({
    queryKey: ['categories'],
    queryFn: menuApi.getCategories,
  })
  const { data: productsRes } = useQuery({
    queryKey: ['admin-products'],
    queryFn: () => menuApi.getProducts(),
  })

  const createMutation = useMutation({
    mutationFn: menuApi.createProduct,
    onSuccess: () => {
      setMenuError('')
      queryClient.invalidateQueries({ queryKey: ['admin-products'] })
      queryClient.invalidateQueries({ queryKey: ['products'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] })
      setForm({
        categoryId: '',
        name: '',
        description: '',
        imageUrl: '',
        priceM: 45000,
        priceL: 52000,
      })
    },
    onError: (err) => setMenuError(err.message),
  })

  const deleteMutation = useMutation({
    mutationFn: menuApi.deleteProduct,
    onSuccess: () => {
      setMenuError('')
      queryClient.invalidateQueries({ queryKey: ['admin-products'] })
      queryClient.invalidateQueries({ queryKey: ['products'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] })
    },
    onError: (err) => setMenuError(err.message),
  })

  const summary = summaryRes?.data
  const categories = categoriesRes?.data || []
  const products = productsRes?.data || []

  const handleCreate = (e) => {
    e.preventDefault()
    const selectedCategoryId = form.categoryId || categories[0]?.id
    if (!selectedCategoryId) return
    createMutation.mutate({
      categoryId: selectedCategoryId,
      name: form.name,
      description: form.description,
      imageUrl: form.imageUrl || null,
      variants: [
        { sizeName: 'M', price: Number(form.priceM), isDefault: true },
        { sizeName: 'L', price: Number(form.priceL), isDefault: false },
      ],
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-coffee-900">Dashboard Quản Trị</h1>

        <div className="flex flex-wrap gap-2">
          {ADMIN_TABS.map((tab) => {
            const Icon = tab.icon
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition ${
                  activeTab === tab.key
                    ? 'bg-coffee-700 text-white'
                    : 'bg-white border border-coffee-200 text-stone-700 hover:bg-coffee-50'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-coffee-200">
          <p className="text-xs text-stone-500 uppercase">Doanh thu hôm nay</p>
          <p className="text-2xl font-bold text-coffee-700 mt-1">
            {formatVnd(summary?.todayRevenue || 0)}
          </p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-coffee-200">
          <p className="text-xs text-stone-500 uppercase">Đơn hôm nay</p>
          <p className="text-2xl font-bold text-coffee-900 mt-1">
            {summary?.todayOrdersCount || 0}
          </p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-coffee-200">
          <p className="text-xs text-stone-500 uppercase">Đơn đang xử lý</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">
            {summary?.pendingOrdersCount || 0}
          </p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-coffee-200">
          <p className="text-xs text-stone-500 uppercase">Món đang mở bán</p>
          <p className="text-2xl font-bold text-emerald-700 mt-1">
            {summary?.activeProductsCount || 0}
          </p>
        </div>
      </div>

      {activeTab === 'overview' && <AdminOverviewTab />}

      {activeTab === 'tables' && <AdminTablesTab />}

      {activeTab === 'menu' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleCreate}
            className="bg-white p-6 rounded-2xl border border-coffee-200 space-y-4 h-fit"
          >
            <h2 className="text-lg font-bold text-coffee-900 flex items-center gap-2">
              <Plus className="w-5 h-5" />
              <span>Thêm món mới</span>
            </h2>

            {menuError && (
              <div className="p-3 rounded-lg bg-red-50 text-red-700 text-xs border border-red-200">
                {menuError}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium mb-1">Danh mục</label>
              <select
                required
                value={form.categoryId || categories[0]?.id || ''}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Tên món</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Mô tả</label>
              <input
                type="text"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium mb-1">Giá Size M</label>
                <input
                  type="number"
                  required
                  value={form.priceM}
                  onChange={(e) => setForm({ ...form, priceM: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Giá Size L</label>
                <input
                  type="number"
                  required
                  value={form.priceL}
                  onChange={(e) => setForm({ ...form, priceL: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 text-sm"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="w-full py-2.5 rounded-xl bg-coffee-700 text-white font-semibold hover:bg-coffee-900 transition disabled:opacity-50"
            >
              {createMutation.isPending ? 'Đang lưu...' : 'Lưu món mới'}
            </button>
          </form>

          <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-coffee-200">
            <h2 className="text-lg font-bold text-coffee-900 mb-4">
              Danh sách Menu ({products.length})
            </h2>
            <div className="divide-y divide-stone-100">
              {products.map((p) => (
                <div key={p.id} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <div className="font-semibold text-coffee-900">{p.name}</div>
                    <div className="text-xs text-stone-500">
                      {p.categoryName} ·{' '}
                      {p.variants.map((v) => `${v.sizeName}: ${formatVnd(v.price)}`).join(' | ')}
                    </div>
                  </div>
                  <button
                    onClick={() => deleteMutation.mutate(p.id)}
                    className="p-2 text-stone-400 hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
