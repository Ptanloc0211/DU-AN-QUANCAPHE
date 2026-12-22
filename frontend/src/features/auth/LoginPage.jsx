import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Coffee, Eye, EyeOff } from 'lucide-react'
import toast from 'react-hot-toast'
import { authApi } from '../../api/coffeeApi'
import { REDIRECT_KEY } from '../../api/axiosClient'
import { useAuthStore } from '../../stores/authStore'
import {
  validateEmail,
  validateFullName,
  validatePassword,
  validatePhone,
} from '../../utils/validators'

const inputClass = (hasError) =>
  `w-full px-3 py-2 rounded-lg border focus:outline-none focus:ring-2 ${
    hasError
      ? 'border-red-400 focus:ring-red-300'
      : 'border-stone-300 focus:ring-coffee-500'
  }`

function Field({ label, error, children }) {
  return (
    <div>
      <label className="block text-sm font-medium mb-1">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  )
}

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
  const location = useLocation()

  const setField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }))
  }

  const validate = () => {
    const next = {
      email: validateEmail(form.email),
      password: validatePassword(form.password),
    }
    if (isRegister) {
      next.fullName = validateFullName(form.fullName)
      next.phoneNumber = validatePhone(form.phoneNumber)
    }
    setErrors(next)
    return Object.values(next).every((m) => !m)
  }

  // Trang người dùng đang muốn vào trước khi bị đẩy về /login.
  const getRedirectPath = (role) => {
    const fromState = location.state?.from
    const fromStateUrl = fromState ? fromState.pathname + (fromState.search || '') : null
    const saved = sessionStorage.getItem(REDIRECT_KEY)
    sessionStorage.removeItem(REDIRECT_KEY)

    const target = fromStateUrl || saved
    if (target && target !== '/login') return target

    if (role === 'Staff') return '/pos'
    if (role === 'Admin') return '/admin'
    return '/'
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return

    setLoading(true)
    try {
      const res = isRegister
        ? await authApi.register({
            ...form,
            fullName: form.fullName.trim(),
            email: form.email.trim(),
            phoneNumber: form.phoneNumber.trim(),
          })
        : await authApi.login({ email: form.email.trim(), password: form.password })
      setAuth(res.data)
      toast.success(`Xin chào ${res.data.user.fullName}!`)
      navigate(getRedirectPath(res.data.user.role), { replace: true })
    } catch (err) {
      toast.error(err.message)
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
    <div className="max-w-md mx-auto mt-6 sm:mt-10 bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-coffee-200">
      <div className="flex flex-col items-center mb-6">
        <div className="w-12 h-12 rounded-full bg-coffee-100 flex items-center justify-center mb-3">
          <Coffee className="w-6 h-6 text-coffee-700" />
        </div>
        <h1 className="text-2xl font-bold text-coffee-900 text-center">
          {isRegister ? 'Tạo tài khoản mới' : 'Đăng nhập Roast & Brew'}
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {isRegister && (
          <>
            <Field label="Họ và tên" error={errors.fullName}>
              <input
                type="text"
                value={form.fullName}
                onChange={(e) => setField('fullName', e.target.value)}
                className={inputClass(errors.fullName)}
              />
            </Field>
            <Field label="Số điện thoại" error={errors.phoneNumber}>
              <input
                type="tel"
                inputMode="tel"
                placeholder="0901234567"
                value={form.phoneNumber}
                onChange={(e) => setField('phoneNumber', e.target.value)}
                className={inputClass(errors.phoneNumber)}
              />
            </Field>
          </>
        )}

        <Field label="Email" error={errors.email}>
          <input
            type="email"
            value={form.email}
            onChange={(e) => setField('email', e.target.value)}
            className={inputClass(errors.email)}
          />
        </Field>

        <Field label="Mật khẩu" error={errors.password}>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              value={form.password}
              onChange={(e) => setField('password', e.target.value)}
              className={`${inputClass(errors.password)} pr-10`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              className="absolute inset-y-0 right-0 px-3 text-stone-500 hover:text-coffee-700"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </Field>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-2.5 rounded-lg bg-coffee-700 text-white font-semibold hover:bg-coffee-900 transition disabled:opacity-50"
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
          className="text-coffee-700 hover:underline font-medium"
        >
          {isRegister ? 'Đã có tài khoản? Đăng nhập' : 'Chưa có tài khoản? Đăng ký ngay'}
        </button>
      </div>

      <div className="mt-6 pt-4 border-t border-stone-200">
        <p className="text-xs text-stone-500 mb-2">Tài khoản demo (sau khi backend seed):</p>
        <div className="grid grid-cols-3 gap-2 text-xs">
          <button
            type="button"
            onClick={() => fillDemo('customer@coffeeshop.vn', 'Customer@123')}
            className="px-2 py-1.5 rounded bg-coffee-50 border border-coffee-200 hover:bg-coffee-100"
          >
            Khách hàng
          </button>
          <button
            type="button"
            onClick={() => fillDemo('staff@coffeeshop.vn', 'Staff@123')}
            className="px-2 py-1.5 rounded bg-coffee-50 border border-coffee-200 hover:bg-coffee-100"
          >
            Nhân viên POS
          </button>
          <button
            type="button"
            onClick={() => fillDemo('admin@coffeeshop.vn', 'Admin@123')}
            className="px-2 py-1.5 rounded bg-coffee-50 border border-coffee-200 hover:bg-coffee-100"
          >
            Admin
          </button>
        </div>
      </div>

      <p className="mt-4 text-center text-xs text-stone-400">
        <Link to="/" className="hover:underline">← Quay lại thực đơn</Link>
      </p>
    </div>
  )
}
