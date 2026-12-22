import { useQuery } from '@tanstack/react-query'
import { dashboardApi } from '../../api/coffeeApi'
import { formatVnd } from '../../utils/format'
import MenuManagement from './MenuManagement'

export default function AdminPage() {
  const { data: summaryRes } = useQuery({
    queryKey: ['dashboard-summary'],
    queryFn: dashboardApi.getSummary,
  })

  const summary = summaryRes?.data

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-coffee-900">Dashboard Quản Trị</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-coffee-200">
          <p className="text-xs text-stone-500 uppercase">Doanh thu hôm nay</p>
          <p className="text-2xl font-bold text-coffee-700 mt-1">
            {formatVnd(summary?.todayRevenue || 0)}
          </p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-coffee-200">
          <p className="text-xs text-stone-500 uppercase">Đơn hôm nay</p>
          <p className="text-2xl font-bold text-coffee-900 mt-1">{summary?.todayOrdersCount || 0}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-coffee-200">
          <p className="text-xs text-stone-500 uppercase">Đơn đang xử lý</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">{summary?.pendingOrdersCount || 0}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-coffee-200">
          <p className="text-xs text-stone-500 uppercase">Món đang mở bán</p>
          <p className="text-2xl font-bold text-emerald-700 mt-1">{summary?.activeProductsCount || 0}</p>
        </div>
      </div>

      {/* Component độc lập của Cặp 2 (Catalog: Sản phẩm, Danh mục, Topping) */}
      <MenuManagement />
    </div>
  )
}
