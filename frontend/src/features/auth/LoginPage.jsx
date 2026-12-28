import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Coffee, Eye, EyeOff } from 'lucide-react'
import toast from 'react-hot-toast'
import { authApi } from '../../api/coffeeApi'
import { useAuthStore } from '../../stores/authStore'
import { isValidEmail, isValidPhone } from '../../utils/format'

export default function LoginPage() {
  const [isRegister, setIsRegister] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phoneNumber: '',
    password: '',
  })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const setAuth = useAuthStore((s) => s.setAuth)
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const redirectTo = (() => {
    const raw = searchParams.get('redirect') || ''
    return raw.startsWith('/') ? raw : ''
  })()

  const validate = () => {
    const next = {}
    if (isRegister) {
      if (!form.fullName.trim()) next.fullName = 'Vui lòng nhập họ và tên.'
      if (!isValidPhone(form.phoneNumber)) next.phoneNumber = 'Số điện thoại không đúng định dạng VN.'
    }
    if (!isValidEmail(form.email)) next.email = 'Email không hợp lệ.'
    if (form.password.length < 6) next.password = 'Mật khẩu phải có ít nhất 6 ký tự.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return
    setLoading(true)
    try {
      const res = isRegister
        ? await authApi.register({
            fullName: form.fullName.trim(),
            email: form.email.trim(),
            phoneNumber: form.phoneNumber.trim(),
            password: form.password,
          })
        : await authApi.login({ email: form.email.trim(), password: form.password })
      setAuth(res.data)
      toast.success(isRegister ? 'Đăng ký thành công!' : `Xin chào ${res.data.user.fullName}!`)

      if (redirectTo) {
        navigate(redirectTo, { replace: true })
      } else if (res.data.user.role === 'Staff') {
        navigate('/pos', { replace: true })
      } else if (res.data.user.role === 'Admin') {
        navigate('/admin', { replace: true })
      } else {
        navigate('/', { replace: true })
      }
    } catch (err) {
      toast.error(err.message || 'Đăng nhập thất bại.')
    } finally {
      setLoading(false)
    }
  }

  const fillDemo = (email, password) => {
    setIsRegister(false)
    setErrors({})
    setForm((prev) => ({ ...prev, email, password }))
  }

  return (
    <div className="mx-auto mt-8 max-w-md rounded-2xl border border-coffee-200 bg-white p-8 shadow-sm">
      <div className="mb-6 flex flex-col items-center">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-coffee-100">
          <Coffee className="h-6 w-6 text-coffee-700" />
        </div>
        <h1 className="text-2xl font-bold text-coffee-900">
          {isRegister ? 'Tạo tài khoản mới' : 'Đăng nhập Roast & Brew'}
        </h1>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {isRegister && (
          <>
            <div>
              <label htmlFor="fullName" className="mb-1 block text-sm font-medium">
                Họ và tên <span className="text-red-600">*</span>
              </label>
              <input
                id="fullName"
                type="text"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-coffee-500"
              />
              {errors.fullName && <p className="mt-1 text-xs text-red-600">{errors.fullName}</p>}
            </div>
            <div>
              <label htmlFor="phoneNumber" className="mb-1 block text-sm font-medium">
                Số điện thoại <span className="text-red-600">*</span>
              </label>
              <input
                id="phoneNumber"
                type="tel"
                inputMode="numeric"
                value={form.phoneNumber}
                onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
                placeholder="0901234567"
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-coffee-500"
              />
              {errors.phoneNumber && <p className="mt-1 text-xs text-red-600">{errors.phoneNumber}</p>}
            </div>
          </>
        )}

        <div>
          <label htmlFor="email" className="mb-1 block text-sm font-medium">
            Email <span className="text-red-600">*</span>
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-coffee-500"
          />
          {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
        </div>

        <div>
          <label htmlFor="password" className="mb-1 block text-sm font-medium">
            Mật khẩu <span className="text-red-600">*</span>
          </label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full rounded-lg border border-stone-300 py-2 pl-3 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-coffee-500"
            />
            <button
              type="button"
              aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-stone-500 hover:bg-stone-100"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password}</p>}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="min-h-[44px] w-full rounded-lg bg-coffee-700 py-2.5 font-semibold text-white transition hover:bg-coffee-900 disabled:opacity-50"
        >
          {loading ? 'Đang xử lý...' : isRegister ? 'Đăng ký' : 'Đăng nhập'}
        </button>
      </form>

      <div className="mt-4 text-center text-sm">
        <button
          type="button"
          onClick={() => {
            setIsRegister(!isRegister)
            setErrors({})
          }}
          className="font-medium text-coffee-700 hover:underline"
        >
          {isRegister ? 'Đã có tài khoản? Đăng nhập' : 'Chưa có tài khoản? Đăng ký ngay'}
        </button>
      </div>

      <div className="mt-6 border-t border-stone-200 pt-4">
        <p className="mb-2 text-xs text-stone-500">Tài khoản demo (khớp DbSeeder của Backend):</p>
        <div className="grid grid-cols-3 gap-2 text-xs">
          <button
            type="button"
            onClick={() => fillDemo('customer@coffeeshop.vn', 'Customer@123')}
            className="min-h-[38px] rounded-lg border border-coffee-200 bg-coffee-50 px-2 py-1.5 font-medium hover:bg-coffee-100"
          >
            Khách hàng
          </button>
          <button
            type="button"
            onClick={() => fillDemo('staff@coffeeshop.vn', 'Staff@123')}
            className="min-h-[38px] rounded-lg border border-coffee-200 bg-coffee-50 px-2 py-1.5 font-medium hover:bg-coffee-100"
          >
            Nhân viên POS
          </button>
          <button
            type="button"
            onClick={() => fillDemo('admin@coffeeshop.vn', 'Admin@123')}
            className="min-h-[38px] rounded-lg border border-coffee-200 bg-coffee-50 px-2 py-1.5 font-medium hover:bg-coffee-100"
          >
            Admin
          </button>
        </div>
      </div>
    </div>
  )
}
