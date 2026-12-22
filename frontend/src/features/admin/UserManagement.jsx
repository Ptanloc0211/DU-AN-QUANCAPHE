import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Lock,
  LockOpen,
  Plus,
  Search,
  Users,
  UserCheck,
  UserX,
  Briefcase,
  Eye,
  EyeOff,
  X,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { usersApi } from '../../api/coffeeApi'
import { useAuthStore } from '../../stores/authStore'
import { validateEmail, validateFullName, validatePassword, validatePhone } from '../../utils/validators'

const ROLES = [
  { value: '', label: 'Tất cả' },
  { value: 'Customer', label: 'Khách hàng' },
  { value: 'Staff', label: 'Nhân viên' },
  { value: 'Admin', label: 'Quản trị' },
]

const roleBadge = {
  Customer: 'bg-stone-100 text-stone-700',
  Staff: 'bg-blue-100 text-blue-700',
  Admin: 'bg-purple-100 text-purple-700',
}

const getInitials = (name) => {
  const parts = (name || 'U').trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

const emptyStaff = { fullName: '', email: '', phoneNumber: '', password: '' }

// Component quản lý người dùng cho Admin.
// Dùng tại /admin/users hoặc nhúng vào tab "Nhân viên" của AdminPage (Cặp 4).
export default function UserManagement() {
  const queryClient = useQueryClient()
  const currentUserId = useAuthStore((s) => s.user?.id)

  const [role, setRole] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [showPwd, setShowPwd] = useState(false)
  const [form, setForm] = useState(emptyStaff)
  const [errors, setErrors] = useState({})
  const [confirmUser, setConfirmUser] = useState(null)

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['users', role, search],
    queryFn: () => usersApi.getUsers({ role: role || undefined, search: search || undefined }),
  })
  const users = data?.data ?? []

  const stats = useMemo(
    () => ({
      total: users.length,
      staff: users.filter((u) => u.role === 'Staff').length,
      active: users.filter((u) => u.isActive).length,
      locked: users.filter((u) => !u.isActive).length,
    }),
    [users]
  )

  const createMutation = useMutation({
    mutationFn: usersApi.createStaff,
    onSuccess: () => {
      toast.success('Đã tạo tài khoản nhân viên thành công!')
      setForm(emptyStaff)
      setShowForm(false)
      queryClient.invalidateQueries({ queryKey: ['users'] })
    },
    onError: (err) => toast.error(err.message),
  })

  const toggleMutation = useMutation({
    mutationFn: usersApi.toggleActive,
    onSuccess: (res) => {
      toast.success(res.message)
      setConfirmUser(null)
      queryClient.invalidateQueries({ queryKey: ['users'] })
    },
    onError: (err) => toast.error(err.message),
  })

  const submitStaff = (e) => {
    e.preventDefault()
    const errs = {
      fullName: validateFullName(form.fullName),
      email: validateEmail(form.email),
      phoneNumber: validatePhone(form.phoneNumber),
      password: validatePassword(form.password),
    }
    setErrors(errs)
    if (Object.values(errs).some(Boolean)) return
    createMutation.mutate({
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      phoneNumber: form.phoneNumber.trim(),
      password: form.password,
    })
  }

  const fieldProps = (name, label, type = 'text', placeholder = '') => (
    <div>
      <label className="block text-sm font-medium text-stone-700 mb-1">{label}</label>
      <div className="relative">
        <input
          type={name === 'password' ? (showPwd ? 'text' : 'password') : type}
          placeholder={placeholder}
          value={form[name]}
          onChange={(e) => {
            setForm({ ...form, [name]: e.target.value })
            if (errors[name]) setErrors({ ...errors, [name]: '' })
          }}
          className={`w-full px-3.5 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 ${
            name === 'password' ? 'pr-10' : ''
          } ${
            errors[name]
              ? 'border-red-400 bg-red-50/40 focus:ring-red-200'
              : 'border-stone-300 bg-stone-50/50 focus:bg-white focus:border-coffee-500 focus:ring-coffee-200'
          }`}
        />
        {name === 'password' && (
          <button
            type="button"
            onClick={() => setShowPwd((v) => !v)}
            className="absolute inset-y-0 right-0 px-3 text-stone-400 hover:text-coffee-700"
          >
            {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        )}
      </div>
      {errors[name] && <p className="mt-1 text-xs text-red-600">{errors[name]}</p>}
    </div>
  )

  return (
    <div className="space-y-5 animate-fade-slide">
      {/* KPI tổng quan */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-2xl border border-coffee-200/80 p-4 flex items-center gap-3 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-coffee-100 text-coffee-700 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-stone-500">Tổng hiển thị</p>
            <p className="text-xl font-bold text-coffee-900">{stats.total}</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-coffee-200/80 p-4 flex items-center gap-3 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
            <Briefcase className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-stone-500">Nhân viên POS</p>
            <p className="text-xl font-bold text-blue-800">{stats.staff}</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-coffee-200/80 p-4 flex items-center gap-3 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-stone-500">Đang hoạt động</p>
            <p className="text-xl font-bold text-emerald-800">{stats.active}</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-coffee-200/80 p-4 flex items-center gap-3 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-red-100 text-red-700 flex items-center justify-center">
            <UserX className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-stone-500">Đang bị khóa</p>
            <p className="text-xl font-bold text-red-700">{stats.locked}</p>
          </div>
        </div>
      </div>

      {/* Thanh tìm kiếm, lọc role pills & nút thêm */}
      <div className="bg-white rounded-2xl border border-coffee-200/80 p-4 shadow-sm flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 rounded-xl bg-coffee-50 border border-coffee-200/70">
            {ROLES.map((r) => (
              <button
                key={r.value}
                type="button"
                onClick={() => setRole(r.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  role === r.value
                    ? 'bg-coffee-700 text-white shadow-sm'
                    : 'text-stone-600 hover:text-coffee-900'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 items-center">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              setSearch(searchInput.trim())
            }}
            className="flex gap-2 flex-1 sm:flex-initial"
          >
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
              <input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Tìm tên, email, SĐT..."
                className="w-full pl-9 pr-8 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-coffee-200 focus:border-coffee-500"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('')
                    setSearch('')
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-stone-800 text-white text-sm font-medium hover:bg-stone-900 transition"
            >
              Tìm
            </button>
          </form>

          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-coffee-700 text-white text-sm font-semibold hover:bg-coffee-900 shadow-sm transition"
          >
            <Plus className="w-4 h-4" /> Thêm nhân viên
          </button>
        </div>
      </div>

      {/* Form thêm nhân viên */}
      {showForm && (
        <form
          onSubmit={submitStaff}
          noValidate
          className="animate-fade-slide bg-white rounded-2xl border-2 border-coffee-200 p-5 shadow-sm grid sm:grid-cols-2 gap-4"
        >
          <div className="sm:col-span-2 flex items-center justify-between border-b border-stone-100 pb-3">
            <h3 className="font-bold text-coffee-900">Tạo tài khoản nhân viên mới (Staff)</h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-stone-400 hover:text-stone-700"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          {fieldProps('fullName', 'Họ và tên', 'text', 'Nguyễn Văn B')}
          {fieldProps('phoneNumber', 'Số điện thoại', 'tel', '0901234567')}
          {fieldProps('email', 'Email đăng nhập', 'email', 'staff2@coffeeshop.vn')}
          {fieldProps('password', 'Mật khẩu ban đầu', 'password', 'Tối thiểu 6 ký tự')}
          <div className="sm:col-span-2 flex gap-2 justify-end pt-1">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-xl border border-stone-300 text-sm font-medium hover:bg-stone-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="px-5 py-2 rounded-xl bg-coffee-700 text-white text-sm font-semibold hover:bg-coffee-900 disabled:opacity-50"
            >
              {createMutation.isPending ? 'Đang tạo...' : 'Tạo nhân viên'}
            </button>
          </div>
        </form>
      )}

      {/* Bảng danh sách */}
      <div className="bg-white rounded-2xl border border-coffee-200/80 shadow-sm overflow-x-auto">
        <table className="w-full text-sm min-w-[680px]">
          <thead className="bg-coffee-50/80 text-left text-stone-600">
            <tr>
              <th className="px-4 py-3.5 font-semibold">Người dùng</th>
              <th className="px-4 py-3.5 font-semibold">Số điện thoại</th>
              <th className="px-4 py-3.5 font-semibold">Vai trò</th>
              <th className="px-4 py-3.5 font-semibold">Điểm</th>
              <th className="px-4 py-3.5 font-semibold">Trạng thái</th>
              <th className="px-4 py-3.5 font-semibold text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {isLoading &&
              [1, 2, 3].map((n) => (
                <tr key={n} className="border-t border-stone-100 animate-pulse">
                  <td className="px-4 py-4">
                    <div className="h-4 w-40 bg-stone-200 rounded" />
                  </td>
                  <td className="px-4 py-4">
                    <div className="h-4 w-24 bg-stone-200 rounded" />
                  </td>
                  <td className="px-4 py-4">
                    <div className="h-5 w-16 bg-stone-200 rounded-full" />
                  </td>
                  <td className="px-4 py-4">
                    <div className="h-4 w-10 bg-stone-200 rounded" />
                  </td>
                  <td className="px-4 py-4">
                    <div className="h-5 w-20 bg-stone-200 rounded-full" />
                  </td>
                  <td className="px-4 py-4 text-right">
                    <div className="h-7 w-16 bg-stone-200 rounded-lg ml-auto" />
                  </td>
                </tr>
              ))}
            {isError && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-red-600">
                  {error.message}
                </td>
              </tr>
            )}
            {!isLoading && !isError && users.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-stone-500">
                  Không tìm thấy người dùng nào phù hợp.
                </td>
              </tr>
            )}
            {users.map((u) => (
              <tr key={u.id} className="border-t border-stone-100 hover:bg-coffee-50/40 transition">
                <td className="px-4 py-3.5">
                  <div className="flex items-center gap-3">
                    <span className="w-9 h-9 rounded-full bg-coffee-100 text-coffee-700 font-bold text-xs flex items-center justify-center shrink-0">
                      {getInitials(u.fullName)}
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold text-stone-900 truncate">{u.fullName}</p>
                      <p className="text-xs text-stone-500 truncate">{u.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3.5 text-stone-700">{u.phoneNumber}</td>
                <td className="px-4 py-3.5">
                  <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${roleBadge[u.role] || ''}`}>
                    {u.role}
                  </span>
                </td>
                <td className="px-4 py-3.5 font-medium text-amber-700">{u.loyaltyPoints ?? 0}</td>
                <td className="px-4 py-3.5">
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                      u.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        u.isActive ? 'bg-emerald-500' : 'bg-red-500'
                      }`}
                    />
                    {u.isActive ? 'Hoạt động' : 'Đã khóa'}
                  </span>
                </td>
                <td className="px-4 py-3.5 text-right">
                  <button
                    type="button"
                    disabled={u.id === currentUserId || toggleMutation.isPending}
                    onClick={() => setConfirmUser(u)}
                    title={u.id === currentUserId ? 'Không thể tự khóa chính mình' : ''}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border text-xs font-semibold transition disabled:opacity-40 disabled:cursor-not-allowed ${
                      u.isActive
                        ? 'border-red-200 text-red-700 hover:bg-red-50'
                        : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                    }`}
                  >
                    {u.isActive ? (
                      <>
                        <Lock className="w-3.5 h-3.5" /> Khóa
                      </>
                    ) : (
                      <>
                        <LockOpen className="w-3.5 h-3.5" /> Mở khóa
                      </>
                    )}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal xác nhận khóa / mở khóa */}
      {confirmUser && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="animate-fade-slide bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-stone-200 space-y-4">
            <h3 className="text-lg font-bold text-coffee-900">
              {confirmUser.isActive ? 'Khóa tài khoản?' : 'Mở khóa tài khoản?'}
            </h3>
            <p className="text-sm text-stone-600 leading-relaxed">
              Bạn có chắc muốn{' '}
              <strong>{confirmUser.isActive ? 'khóa' : 'mở khóa'}</strong> tài khoản{' '}
              <strong>{confirmUser.fullName}</strong> ({confirmUser.email})?
              {confirmUser.isActive && ' Phiên đăng nhập hiện tại của người dùng này sẽ bị thu hồi.'}
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmUser(null)}
                className="px-4 py-2 rounded-xl border border-stone-300 text-sm font-medium hover:bg-stone-50"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={toggleMutation.isPending}
                onClick={() => toggleMutation.mutate(confirmUser.id)}
                className={`px-4 py-2 rounded-xl text-white text-sm font-semibold disabled:opacity-50 ${
                  confirmUser.isActive
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {toggleMutation.isPending ? 'Đang xử lý...' : 'Xác nhận'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
