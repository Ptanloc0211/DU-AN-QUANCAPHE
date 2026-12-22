import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Lock, LockOpen, Plus, Search } from 'lucide-react'
import toast from 'react-hot-toast'
import { usersApi } from '../../api/coffeeApi'
import { useAuthStore } from '../../stores/authStore'
import { validateEmail, validateFullName, validatePassword, validatePhone } from '../../utils/validators'

const ROLES = [
  { value: '', label: 'Tất cả vai trò' },
  { value: 'Customer', label: 'Khách hàng' },
  { value: 'Staff', label: 'Nhân viên' },
  { value: 'Admin', label: 'Quản trị viên' },
]

const roleBadge = {
  Customer: 'bg-stone-100 text-stone-700',
  Staff: 'bg-blue-100 text-blue-700',
  Admin: 'bg-purple-100 text-purple-700',
}

const emptyStaff = { fullName: '', email: '', phoneNumber: '', password: '' }

// Component quản lý người dùng cho Admin.
// Có thể dùng độc lập tại /admin/users hoặc nhúng vào tab "Nhân viên" của AdminPage (Cặp 4).
export default function UserManagement() {
  const queryClient = useQueryClient()
  const currentUserId = useAuthStore((s) => s.user?.id)

  const [role, setRole] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(emptyStaff)
  const [errors, setErrors] = useState({})

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['users', role, search],
    queryFn: () => usersApi.getUsers({ role: role || undefined, search: search || undefined }),
  })
  const users = data?.data ?? []

  const createMutation = useMutation({
    mutationFn: usersApi.createStaff,
    onSuccess: () => {
      toast.success('Đã tạo tài khoản nhân viên.')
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

  const fieldProps = (name, label, type = 'text') => (
    <div>
      <label className="block text-sm font-medium mb-1">{label}</label>
      <input
        type={type}
        value={form[name]}
        onChange={(e) => {
          setForm({ ...form, [name]: e.target.value })
          if (errors[name]) setErrors({ ...errors, [name]: '' })
        }}
        className={`w-full px-3 py-2 rounded-lg border focus:outline-none focus:ring-2 ${
          errors[name] ? 'border-red-400 focus:ring-red-300' : 'border-stone-300 focus:ring-coffee-500'
        }`}
      />
      {errors[name] && <p className="mt-1 text-xs text-red-600">{errors[name]}</p>}
    </div>
  )

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            setSearch(searchInput.trim())
          }}
          className="flex flex-1 gap-2 flex-wrap"
        >
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Tìm theo tên, email, SĐT..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-stone-300 focus:outline-none focus:ring-2 focus:ring-coffee-500"
            />
          </div>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="px-3 py-2 rounded-lg border border-stone-300 bg-white"
          >
            {ROLES.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-stone-800 text-white text-sm font-medium hover:bg-stone-900"
          >
            Tìm
          </button>
        </form>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-coffee-700 text-white text-sm font-medium hover:bg-coffee-900"
        >
          <Plus className="w-4 h-4" /> Thêm nhân viên
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={submitStaff}
          noValidate
          className="bg-white rounded-2xl border border-coffee-200 p-5 grid sm:grid-cols-2 gap-4"
        >
          {fieldProps('fullName', 'Họ và tên')}
          {fieldProps('phoneNumber', 'Số điện thoại', 'tel')}
          {fieldProps('email', 'Email', 'email')}
          {fieldProps('password', 'Mật khẩu', 'password')}
          <div className="sm:col-span-2 flex gap-2 justify-end">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-lg border border-stone-300 text-sm hover:bg-stone-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="px-4 py-2 rounded-lg bg-coffee-700 text-white text-sm font-medium hover:bg-coffee-900 disabled:opacity-50"
            >
              {createMutation.isPending ? 'Đang tạo...' : 'Tạo tài khoản'}
            </button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-2xl border border-coffee-200 overflow-x-auto">
        <table className="w-full text-sm min-w-[640px]">
          <thead className="bg-coffee-50 text-left text-stone-600">
            <tr>
              <th className="px-4 py-3 font-medium">Họ tên</th>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">SĐT</th>
              <th className="px-4 py-3 font-medium">Vai trò</th>
              <th className="px-4 py-3 font-medium">Trạng thái</th>
              <th className="px-4 py-3 font-medium text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-stone-500">
                  Đang tải...
                </td>
              </tr>
            )}
            {isError && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-red-600">
                  {error.message}
                </td>
              </tr>
            )}
            {!isLoading && !isError && users.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-stone-500">
                  Không có người dùng phù hợp.
                </td>
              </tr>
            )}
            {users.map((u) => (
              <tr key={u.id} className="border-t border-stone-100">
                <td className="px-4 py-3 font-medium">{u.fullName}</td>
                <td className="px-4 py-3">{u.email}</td>
                <td className="px-4 py-3">{u.phoneNumber}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full ${roleBadge[u.role] || ''}`}>
                    {u.role}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full ${
                      u.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {u.isActive ? 'Hoạt động' : 'Đã khóa'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    disabled={u.id === currentUserId || toggleMutation.isPending}
                    onClick={() => toggleMutation.mutate(u.id)}
                    title={u.id === currentUserId ? 'Không thể tự khóa chính mình' : ''}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-stone-300 text-xs hover:bg-stone-50 disabled:opacity-40 disabled:cursor-not-allowed"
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
    </div>
  )
}
