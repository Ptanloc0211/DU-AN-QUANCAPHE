import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  LayoutDashboard,
  Coffee,
  QrCode,
  Users,
  TrendingUp,
  ShoppingBag,
  Clock,
  CheckCircle2,
  Copy,
  Trash2,
  Lock,
  Unlock,
  Plus,
} from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { QRCodeCanvas } from 'qrcode.react'
import toast from 'react-hot-toast'
import { dashboardApi, tableApi, userApi, voucherApi, queryKeys } from '../../api/coffeeApi'
import { formatShortDate, formatVnd, TABLE_STATUS_META } from '../../utils/format'
import Spinner from '../../components/Spinner'
import AdminMenuManager from './AdminMenuManager'

const SIDEBAR_ITEMS = [
  { id: 'overview', label: 'Tổng quan', icon: LayoutDashboard },
  { id: 'menu', label: 'Quản lý Menu', icon: Coffee },
  { id: 'tables', label: 'Bàn & Mã QR', icon: QrCode },
  { id: 'vouchers-users', label: 'Voucher & Nhân viên', icon: Users },
]

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState('overview')

  return (
    <div className="flex flex-col lg:flex-row gap-6 items-start">
      {/* Thanh menu dọc bên trái theo yêu cầu */}
      <aside
        aria-label="Menu quản trị"
        className="w-full lg:w-64 lg:shrink-0 lg:sticky lg:top-20 rounded-3xl border border-stone-200 bg-white p-4 shadow-xs"
      >
        <div className="px-3 pb-3 mb-3 border-b border-stone-100">
          <p className="text-xs font-semibold uppercase tracking-wider text-coffee-700">
            Quản trị viên
          </p>
          <h1 className="text-lg font-bold text-stone-900 mt-0.5">Roast &amp; Brew Admin</h1>
        </div>

        <nav className="flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-visible">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon
            const active = activeTab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-2.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? 'bg-coffee-700 text-white shadow-sm'
                    : 'text-stone-700 hover:bg-stone-100'
                }`}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>
      </aside>

      {/* Nội dung chính bên phải */}
      <section className="flex-1 w-full min-w-0">
        {activeTab === 'overview' && <OverviewSection />}
        {activeTab === 'menu' && <AdminMenuManager />}
        {activeTab === 'tables' && <TablesQrSection />}
        {activeTab === 'vouchers-users' && <VouchersUsersSection />}
      </section>
    </div>
  )
}

function OverviewSection() {
  const [days, setDays] = useState(7)

  const { data: sumRes, isLoading } = useQuery({
    queryKey: queryKeys.dashboardSummary,
    queryFn: dashboardApi.getSummary,
  })
  const { data: revRes } = useQuery({
    queryKey: queryKeys.dashboardRevenue(days),
    queryFn: () => dashboardApi.getRevenue(days),
  })
  const { data: topRes } = useQuery({
    queryKey: queryKeys.dashboardTopProducts(5),
    queryFn: () => dashboardApi.getTopProducts(5),
  })

  if (isLoading) return <Spinner label="Đang tải thống kê..." />

  const summary = sumRes?.data || {}
  const revenueData = (revRes?.data || []).map((d) => ({
    ...d,
    label: formatShortDate(d.date),
  }))
  const topProducts = topRes?.data || []

  const kpis = [
    {
      label: 'Doanh thu hôm nay',
      value: formatVnd(summary.todayRevenue || 0),
      icon: TrendingUp,
      color: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'Đơn hàng hôm nay',
      value: summary.todayOrders ?? 0,
      icon: ShoppingBag,
      color: 'bg-blue-50 text-blue-700',
    },
    {
      label: 'Đơn đang chờ xử lý',
      value: summary.pendingOrders ?? 0,
      icon: Clock,
      color: 'bg-amber-50 text-amber-700',
    },
    {
      label: 'Đơn đã hoàn tất',
      value: summary.completedOrders ?? 0,
      icon: CheckCircle2,
      color: 'bg-purple-50 text-purple-700',
    },
  ]

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((k) => {
          const Icon = k.icon
          return (
            <div
              key={k.label}
              className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs flex items-center gap-3.5"
            >
              <div className={`rounded-2xl p-3 ${k.color}`}>
                <Icon size={20} />
              </div>
              <div>
                <p className="text-xs text-stone-500">{k.label}</p>
                <p className="text-lg font-bold text-stone-900 mt-0.5">{k.value}</p>
              </div>
            </div>
          )
        })}
      </div>

      {/* Biểu đồ doanh thu */}
      <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-stone-900">Biểu đồ doanh thu</h2>
          <div className="flex gap-1.5">
            {[7, 30].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDays(d)}
                className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                  days === d ? 'bg-coffee-700 text-white' : 'bg-stone-100 text-stone-700'
                }`}
              >
                {d} ngày
              </button>
            ))}
          </div>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={revenueData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
              <XAxis dataKey="label" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
              <Tooltip formatter={(val) => [formatVnd(val), 'Doanh thu']} />
              <Bar dataKey="revenue" fill="#8b4513" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Top 5 sản phẩm bán chạy */}
      <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-xs space-y-3">
        <h2 className="text-base font-bold text-stone-900">Top 5 món bán chạy</h2>
        <div className="space-y-2.5">
          {topProducts.map((p, idx) => (
            <div
              key={p.productName}
              className="flex items-center justify-between rounded-xl bg-stone-50 px-4 py-2.5 text-sm"
            >
              <span className="flex items-center gap-3">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-coffee-700 text-xs font-bold text-white">
                  {idx + 1}
                </span>
                <span className="font-semibold text-stone-900">{p.productName}</span>
              </span>
              <span className="text-xs text-stone-600">
                <strong>{p.totalQuantity}</strong> ly •{' '}
                <strong className="text-coffee-700">{formatVnd(p.totalRevenue)}</strong>
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function TablesQrSection() {
  const queryClient = useQueryClient()
  const { data: res, isLoading } = useQuery({
    queryKey: queryKeys.tables,
    queryFn: tableApi.getAll,
  })
  const tables = res?.data || []

  const [tableCode, setTableCode] = useState('')
  const [name, setName] = useState('')
  const [capacity, setCapacity] = useState(4)

  const saveMutation = useMutation({
    mutationFn: (payload) => tableApi.save(payload),
    onSuccess: () => {
      setTableCode('')
      setName('')
      setCapacity(4)
      queryClient.invalidateQueries({ queryKey: queryKeys.tables })
      toast.success('Đã thêm bàn mới!')
    },
    onError: (err) => toast.error(err?.message || 'Không thêm được bàn.'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => tableApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.tables })
      toast.success('Đã xóa bàn.')
    },
  })

  if (isLoading) return <Spinner label="Đang tải danh sách bàn..." />

  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173'

  return (
    <div className="space-y-5">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!tableCode.trim() || !name.trim()) return
          saveMutation.mutate({ tableCode: tableCode.trim(), name: name.trim(), capacity: Number(capacity) || 4 })
        }}
        className="flex flex-wrap gap-2 rounded-2xl border border-stone-200 bg-white p-4"
      >
        <input
          type="text"
          value={tableCode}
          onChange={(e) => setTableCode(e.target.value)}
          placeholder="Mã bàn (VD: T07)"
          className="w-32 rounded-xl border border-stone-300 px-3 py-2 text-sm"
        />
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Tên bàn (VD: Bàn 07 - Sân vườn)"
          className="flex-1 min-w-[200px] rounded-xl border border-stone-300 px-3 py-2 text-sm"
        />
        <input
          type="number"
          value={capacity}
          onChange={(e) => setCapacity(e.target.value)}
          min={1}
          max={20}
          className="w-24 rounded-xl border border-stone-300 px-3 py-2 text-sm"
          aria-label="Sức chứa"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1 rounded-xl bg-coffee-700 px-4 py-2 text-sm font-semibold text-white hover:bg-coffee-800"
        >
          <Plus size={16} /> Thêm bàn
        </button>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {tables.map((t) => {
          const qrLink = `${origin}/?tableId=${t.id}`
          const meta = TABLE_STATUS_META[t.status] || TABLE_STATUS_META.Available
          return (
            <div
              key={t.id}
              className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs flex flex-col items-center text-center space-y-3"
            >
              <div className="w-full flex items-center justify-between">
                <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.color}`}>
                  {meta.label}
                </span>
                <button
                  type="button"
                  onClick={() => deleteMutation.mutate(t.id)}
                  className="text-red-500 hover:bg-red-50 rounded-lg p-1"
                  aria-label={`Xóa ${t.name}`}
                >
                  <Trash2 size={15} />
                </button>
              </div>

              <div>
                <h3 className="font-bold text-stone-900">{t.name}</h3>
                <p className="text-xs text-stone-500">
                  Mã: {t.tableCode} • {t.capacity} chỗ ngồi
                </p>
              </div>

              <div className="rounded-xl border border-stone-100 p-2 bg-white">
                <QRCodeCanvas value={qrLink} size={132} />
              </div>

              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(qrLink)
                  toast.success(`Đã sao chép link QR của ${t.name}`)
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
              >
                <Copy size={13} /> Sao chép link đặt bàn
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function VouchersUsersSection() {
  const queryClient = useQueryClient()
  const { data: vRes } = useQuery({ queryKey: queryKeys.vouchers, queryFn: voucherApi.getAll })
  const [roleFilter, setRoleFilter] = useState('')
  const [userSearch, setUserSearch] = useState('')
  const { data: uRes } = useQuery({
    queryKey: queryKeys.users({ role: roleFilter, search: userSearch }),
    queryFn: () => userApi.getUsers({ role: roleFilter || undefined, search: userSearch || undefined }),
  })

  const vouchers = vRes?.data || []
  const users = uRes?.data || []

  // Form tạo voucher
  const [vForm, setVForm] = useState({
    code: '',
    discountType: 'Percent',
    discountValue: 10,
    minOrderValue: 50000,
    maxUsage: 100,
  })
  const saveVoucherMutation = useMutation({
    mutationFn: (v) => voucherApi.save(v),
    onSuccess: () => {
      setVForm({ code: '', discountType: 'Percent', discountValue: 10, minOrderValue: 50000, maxUsage: 100 })
      queryClient.invalidateQueries({ queryKey: queryKeys.vouchers })
      toast.success('Đã tạo voucher!')
    },
    onError: (err) => toast.error(err?.message || 'Không tạo được voucher.'),
  })
  const delVoucherMutation = useMutation({
    mutationFn: (id) => voucherApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.vouchers })
      toast.success('Đã xóa voucher.')
    },
  })

  // Form tạo nhân viên
  const [sForm, setSForm] = useState({ fullName: '', email: '', phoneNumber: '', password: '' })
  const createStaffMutation = useMutation({
    mutationFn: (p) => userApi.createStaff(p),
    onSuccess: () => {
      setSForm({ fullName: '', email: '', phoneNumber: '', password: '' })
      queryClient.invalidateQueries({ queryKey: ['users'] })
      toast.success('Đã tạo tài khoản nhân viên!')
    },
    onError: (err) => toast.error(err?.message || 'Không tạo được nhân viên.'),
  })

  const toggleUserMutation = useMutation({
    mutationFn: (id) => userApi.toggleActive(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      toast.success('Đã cập nhật trạng thái tài khoản.')
    },
  })

  return (
    <div className="space-y-6">
      {/* Quản lý Voucher */}
      <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-stone-900">Quản lý Mã giảm giá (Voucher)</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!vForm.code.trim()) return
            saveVoucherMutation.mutate({
              ...vForm,
              code: vForm.code.trim().toUpperCase(),
              discountValue: Number(vForm.discountValue),
              minOrderValue: Number(vForm.minOrderValue),
              maxUsage: Number(vForm.maxUsage),
              isActive: true,
            })
          }}
          className="grid grid-cols-1 sm:grid-cols-6 gap-2"
        >
          <input
            type="text"
            value={vForm.code}
            onChange={(e) => setVForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))}
            placeholder="Mã (VD: HE2026)"
            className="rounded-xl border border-stone-300 px-3 py-2 text-sm uppercase"
          />
          <select
            value={vForm.discountType}
            onChange={(e) => setVForm((p) => ({ ...p, discountType: e.target.value }))}
            className="rounded-xl border border-stone-300 px-3 py-2 text-sm"
          >
            <option value="Percent">Phần trăm (%)</option>
            <option value="Fixed">Tiền cố định (đ)</option>
          </select>
          <input
            type="number"
            value={vForm.discountValue}
            onChange={(e) => setVForm((p) => ({ ...p, discountValue: e.target.value }))}
            placeholder="Giá trị giảm"
            className="rounded-xl border border-stone-300 px-3 py-2 text-sm"
          />
          <input
            type="number"
            value={vForm.minOrderValue}
            onChange={(e) => setVForm((p) => ({ ...p, minOrderValue: e.target.value }))}
            placeholder="Đơn tối thiểu"
            className="rounded-xl border border-stone-300 px-3 py-2 text-sm"
          />
          <input
            type="number"
            value={vForm.maxUsage}
            onChange={(e) => setVForm((p) => ({ ...p, maxUsage: e.target.value }))}
            placeholder="Lượt tối đa"
            className="rounded-xl border border-stone-300 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-xl bg-coffee-700 px-4 py-2 text-sm font-semibold text-white hover:bg-coffee-800"
          >
            Tạo mã
          </button>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {vouchers.map((v) => (
            <div
              key={v.id}
              className="flex items-center justify-between rounded-2xl border border-stone-200 p-3.5"
            >
              <div>
                <div className="font-bold text-coffee-800">{v.code}</div>
                <div className="text-xs text-stone-600">
                  Giảm {v.discountType === 'Percent' ? `${v.discountValue}%` : formatVnd(v.discountValue)} • Đơn tối
                  thiểu {formatVnd(v.minOrderValue)}
                </div>
                <div className="text-[11px] text-stone-400">
                  Còn lại: {v.remainingQuantity ?? v.maxUsage ?? 0} lượt
                </div>
              </div>
              <button
                type="button"
                onClick={() => delVoucherMutation.mutate(v.id)}
                className="rounded-lg p-1.5 text-red-500 hover:bg-red-50"
                aria-label={`Xóa voucher ${v.code}`}
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Quản lý Nhân viên & Tài khoản */}
      <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-stone-900">Quản lý Nhân viên &amp; Người dùng</h2>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!sForm.fullName || !sForm.email || !sForm.password) return
            createStaffMutation.mutate(sForm)
          }}
          className="grid grid-cols-1 sm:grid-cols-5 gap-2"
        >
          <input
            type="text"
            value={sForm.fullName}
            onChange={(e) => setSForm((p) => ({ ...p, fullName: e.target.value }))}
            placeholder="Họ tên nhân viên"
            className="rounded-xl border border-stone-300 px-3 py-2 text-sm"
          />
          <input
            type="email"
            value={sForm.email}
            onChange={(e) => setSForm((p) => ({ ...p, email: e.target.value }))}
            placeholder="Email"
            className="rounded-xl border border-stone-300 px-3 py-2 text-sm"
          />
          <input
            type="tel"
            value={sForm.phoneNumber}
            onChange={(e) => setSForm((p) => ({ ...p, phoneNumber: e.target.value }))}
            placeholder="Số điện thoại"
            className="rounded-xl border border-stone-300 px-3 py-2 text-sm"
          />
          <input
            type="password"
            value={sForm.password}
            onChange={(e) => setSForm((p) => ({ ...p, password: e.target.value }))}
            placeholder="Mật khẩu (≥6 ký tự)"
            className="rounded-xl border border-stone-300 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-xl bg-stone-900 px-4 py-2 text-sm font-semibold text-white hover:bg-stone-800"
          >
            + Tạo Staff
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          <input
            type="search"
            value={userSearch}
            onChange={(e) => setUserSearch(e.target.value)}
            placeholder="Tìm theo tên hoặc email..."
            className="flex-1 min-w-[200px] rounded-xl border border-stone-300 px-3 py-1.5 text-sm"
          />
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="rounded-xl border border-stone-300 px-3 py-1.5 text-sm"
          >
            <option value="">Tất cả vai trò</option>
            <option value="Admin">Admin</option>
            <option value="Staff">Staff</option>
            <option value="Customer">Customer</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200 text-xs uppercase text-stone-500">
              <tr>
                <th className="py-2 pr-3">Họ tên</th>
                <th className="py-2 pr-3">Email</th>
                <th className="py-2 pr-3">Vai trò</th>
                <th className="py-2 pr-3">Trạng thái</th>
                <th className="py-2 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-2.5 pr-3 font-medium text-stone-900">{u.fullName}</td>
                  <td className="py-2.5 pr-3 text-stone-600">{u.email}</td>
                  <td className="py-2.5 pr-3">
                    <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-semibold">
                      {u.role}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        u.isActive !== false ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {u.isActive !== false ? 'Hoạt động' : 'Đang khóa'}
                    </span>
                  </td>
                  <td className="py-2.5 text-right">
                    {u.role !== 'Admin' && (
                      <button
                        type="button"
                        onClick={() => toggleUserMutation.mutate(u.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1 text-xs hover:bg-stone-50"
                      >
                        {u.isActive !== false ? (
                          <>
                            <Lock size={13} /> Khóa
                          </>
                        ) : (
                          <>
                            <Unlock size={13} /> Mở khóa
                          </>
                        )}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
