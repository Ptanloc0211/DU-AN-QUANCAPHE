import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { TrendingUp, Award } from 'lucide-react'
import { dashboardApi } from '../../api/coffeeApi'
import { formatVnd } from '../../utils/format'
import { formatShortDate, summarizeRevenueSeries } from './adminHelpers'

export default function AdminOverviewTab() {
  const [days, setDays] = useState(7)

  const { data: revenueRes, isLoading: loadingRevenue } = useQuery({
    queryKey: ['dashboard-revenue', days],
    queryFn: () => dashboardApi.getRevenue(days),
  })

  const { data: topProductsRes, isLoading: loadingTop } = useQuery({
    queryKey: ['dashboard-top-products'],
    queryFn: () => dashboardApi.getTopProducts(5),
  })

  const revenueSeries = revenueRes?.data || []
  const topProducts = topProductsRes?.data || []

  const chartData = useMemo(
    () =>
      revenueSeries.map((d) => ({
        ...d,
        label: formatShortDate(d.date),
      })),
    [revenueSeries]
  )

  const periodSummary = useMemo(() => summarizeRevenueSeries(revenueSeries), [revenueSeries])
  const maxTopQty = topProducts[0]?.totalQuantity || 1

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-coffee-200 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-coffee-900 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-coffee-700" />
              <span>Biểu đồ doanh thu {days} ngày gần nhất</span>
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Tổng {periodSummary.totalOrders} đơn · {formatVnd(periodSummary.totalRevenue)}
              {periodSummary.peakDay && periodSummary.peakDay.revenue > 0
                ? ` · Cao nhất: ${formatShortDate(periodSummary.peakDay.date)} (${formatVnd(
                    periodSummary.peakDay.revenue
                  )})`
                : ''}
            </p>
          </div>

          <div className="flex rounded-xl border border-coffee-200 overflow-hidden text-xs font-semibold">
            {[7, 30].map((d) => (
              <button
                key={d}
                onClick={() => setDays(d)}
                className={`px-3 py-1.5 transition ${
                  days === d ? 'bg-coffee-700 text-white' : 'bg-white text-stone-600 hover:bg-coffee-50'
                }`}
              >
                {d} ngày
              </button>
            ))}
          </div>
        </div>

        {loadingRevenue ? (
          <div className="h-72 flex items-center justify-center text-sm text-stone-500">
            Đang tải biểu đồ doanh thu...
          </div>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1d4b2" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#57534e' }} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#57534e' }}
                  tickFormatter={(val) => (val >= 1000 ? `${Math.round(val / 1000)}k` : val)}
                />
                <Tooltip
                  formatter={(value) => [formatVnd(value), 'Doanh thu']}
                  labelFormatter={(label, payload) => {
                    const row = payload?.[0]?.payload
                    return row ? `Ngày ${label} (${row.ordersCount} đơn)` : label
                  }}
                />
                <Bar dataKey="revenue" fill="#7a4018" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="bg-white p-6 rounded-2xl border border-coffee-200 space-y-4">
        <h2 className="text-lg font-bold text-coffee-900 flex items-center gap-2">
          <Award className="w-5 h-5 text-coffee-700" />
          <span>Top món bán chạy</span>
        </h2>

        {loadingTop ? (
          <div className="py-12 text-center text-sm text-stone-500">Đang tải thống kê...</div>
        ) : topProducts.length === 0 ? (
          <div className="py-12 text-center text-sm text-stone-500">
            Chưa có dữ liệu đơn hàng.
          </div>
        ) : (
          <div className="space-y-4">
            {topProducts.map((item, idx) => {
              const widthPct = Math.max(8, Math.round((item.totalQuantity / maxTopQty) * 100))
              return (
                <div key={item.productName} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-coffee-900">
                      #{idx + 1} {item.productName}
                    </span>
                    <span className="text-xs font-medium text-stone-600">
                      {item.totalQuantity} ly
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-coffee-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-coffee-700"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                  <div className="text-xs text-right text-coffee-700 font-medium">
                    {formatVnd(item.totalRevenue)}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
