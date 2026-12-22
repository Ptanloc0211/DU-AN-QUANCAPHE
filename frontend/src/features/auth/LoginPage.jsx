import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Coffee,
  Eye,
  EyeOff,
  Mail,
  Lock,
  UserRound,
  Phone,
  Sparkles,
  CheckCircle2,
  ArrowLeft,
} from 'lucide-react'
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

const getPasswordStrength = (pwd) => {
  if (!pwd) return { score: 0, label: '', color: 'bg-stone-200' }
  let score = 0
  if (pwd.length >= 6) score++
  if (pwd.length >= 10) score++
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score++
  if (/\d/.test(pwd) && /[^A-Za-z0-9]/.test(pwd)) score++

  if (score <= 1) return { score: 1, label: 'Yếu', color: 'bg-red-500' }
  if (score === 2) return { score: 2, label: 'Trung bình', color: 'bg-amber-500' }
  if (score === 3) return { score: 3, label: 'Khá mạnh', color: 'bg-emerald-500' }
  return { score: 4, label: 'Rất mạnh', color: 'bg-emerald-600' }
}

const inputClass = (hasError) =>
  `w-full pl-10 pr-3 py-2.5 rounded-xl border text-sm transition focus:outline-none focus:ring-2 ${
    hasError
      ? 'border-red-400 bg-red-50/40 focus:ring-red-200'
      : 'border-stone-300 bg-stone-50/50 focus:bg-white focus:border-coffee-500 focus:ring-coffee-200'
  }`

function Field({ label, icon: Icon, error, children }) {
  return (
    <div>
      <label className="block text-sm font-medium text-stone-700 mb-1.5">{label}</label>
      <div className="relative">
        <Icon className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        {children}
      </div>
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

  const strength = getPasswordStrength(form.password)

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
    toast('Đã điền tài khoản demo, bấm Đăng nhập để vào!', { icon: '☕' })
  }

  return (
    <div className="max-w-4xl mx-auto mt-4 sm:mt-8 animate-fade-slide">
      <div className="bg-white rounded-3xl shadow-lg shadow-coffee-900/5 border border-coffee-200/80 overflow-hidden grid md:grid-cols-12">
        {/* Cột ảnh nghệ thuật cà phê bên trái */}
        <div className="md:col-span-5 coffee-hero-surface text-coffee-50 p-8 sm:p-9 flex flex-col justify-between relative">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 text-[11px] uppercase tracking-[0.18em] font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-amber-200" /> Specialty Roastery
            </div>
            <h2 className="mt-6 font-editorial text-3xl font-bold leading-snug text-white">
              Hương vị cà phê rang mộc mỗi sáng
            </h2>
            <p className="mt-3 text-sm text-coffee-100/90 leading-relaxed">
              Đặt đồ uống yêu thích theo gu riêng, tích điểm thành viên và theo dõi từng bước pha chế trực tiếp tại quầy.
            </p>
            <ul className="mt-7 space-y-3 text-sm text-coffee-50/95">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-amber-300 shrink-0" />
                Tích điểm Loyalty đổi ưu đãi mỗi đơn
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-amber-300 shrink-0" />
                Gọi món tại bàn, mang đi &amp; giao hàng
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-amber-300 shrink-0" />
                Phân quyền rõ ràng: Khách, Quầy POS &amp; Quản trị
              </li>
            </ul>
          </div>
          <div className="mt-10 pt-4 border-t border-white/15 flex items-center justify-between text-xs text-coffee-100/80">
            <span className="inline-flex items-center gap-1.5 font-editorial text-sm text-white">
              <Coffee className="w-4 h-4 text-amber-300" /> Roast &amp; Brew
            </span>
            <span>07:00 – 22:00</span>
          </div>
        </div>

        {/* Cột form bên phải */}
        <div className="md:col-span-7 p-6 sm:p-8">
          {/* Tab chuyển Đăng nhập / Đăng ký */}
          <div className="grid grid-cols-2 p-1 rounded-xl bg-coffee-50 border border-coffee-200/70 mb-6">
            <button
              type="button"
              onClick={() => {
                setIsRegister(false)
                setErrors({})
              }}
              className={`py-2 rounded-lg text-sm font-semibold transition ${
                !isRegister ? 'bg-white text-coffee-900 shadow-sm' : 'text-stone-500 hover:text-coffee-700'
              }`}
            >
              Đăng nhập
            </button>
            <button
              type="button"
              onClick={() => {
                setIsRegister(true)
                setErrors({})
              }}
              className={`py-2 rounded-lg text-sm font-semibold transition ${
                isRegister ? 'bg-white text-coffee-900 shadow-sm' : 'text-stone-500 hover:text-coffee-700'
              }`}
            >
              Tạo tài khoản
            </button>
          </div>

          <h1 className="font-editorial text-2xl font-bold text-coffee-900 mb-1">
            {isRegister ? 'Đăng ký thành viên mới' : 'Chào mừng quay trở lại'}
          </h1>
          <p className="text-sm text-stone-500 mb-5">
            {isRegister
              ? 'Điền thông tin bên dưới để bắt đầu tích điểm cùng Roast & Brew.'
              : 'Nhập email và mật khẩu để truy cập hệ thống.'}
          </p>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {isRegister && (
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Họ và tên" icon={UserRound} error={errors.fullName}>
                  <input
                    type="text"
                    placeholder="Nguyễn Văn A"
                    value={form.fullName}
                    onChange={(e) => setField('fullName', e.target.value)}
                    className={inputClass(errors.fullName)}
                  />
                </Field>
                <Field label="Số điện thoại" icon={Phone} error={errors.phoneNumber}>
                  <input
                    type="tel"
                    inputMode="tel"
                    placeholder="0901234567"
                    value={form.phoneNumber}
                    onChange={(e) => setField('phoneNumber', e.target.value)}
                    className={inputClass(errors.phoneNumber)}
                  />
                </Field>
              </div>
            )}

            <Field label="Email" icon={Mail} error={errors.email}>
              <input
                type="email"
                placeholder="ban@coffeeshop.vn"
                value={form.email}
                onChange={(e) => setField('email', e.target.value)}
                className={inputClass(errors.email)}
              />
            </Field>

            <Field label="Mật khẩu" icon={Lock} error={errors.password}>
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Tối thiểu 6 ký tự"
                value={form.password}
                onChange={(e) => setField('password', e.target.value)}
                className={`${inputClass(errors.password)} pr-10`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                className="absolute inset-y-0 right-0 px-3 text-stone-400 hover:text-coffee-700"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </Field>

            {/* Thanh độ mạnh mật khẩu khi đăng ký */}
            {isRegister && form.password && (
              <div className="space-y-1">
                <div className="grid grid-cols-4 gap-1.5">
                  {[1, 2, 3, 4].map((lvl) => (
                    <div
                      key={lvl}
                      className={`h-1.5 rounded-full transition-colors ${
                        lvl <= strength.score ? strength.color : 'bg-stone-200'
                      }`}
                    />
                  ))}
                </div>
                <p className="text-xs text-stone-500">
                  Độ mạnh mật khẩu: <span className="font-semibold text-stone-700">{strength.label}</span>
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-coffee-900 hover:bg-coffee-700 text-coffee-50 font-semibold shadow-sm transition disabled:opacity-50"
            >
              {loading ? 'Đang xử lý...' : isRegister ? 'Đăng ký ngay' : 'Đăng nhập'}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-stone-200">
            <p className="text-xs font-medium text-stone-500 mb-2.5">
              Điền nhanh tài khoản demo (sau khi backend seed):
            </p>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <button
                type="button"
                onClick={() => fillDemo('customer@coffeeshop.vn', 'Customer@123')}
                className="px-2.5 py-2 rounded-xl bg-coffee-50 border border-coffee-200 hover:bg-coffee-100 hover:border-coffee-500 font-medium text-coffee-900 transition"
              >
                Khách hàng
              </button>
              <button
                type="button"
                onClick={() => fillDemo('staff@coffeeshop.vn', 'Staff@123')}
                className="px-2.5 py-2 rounded-xl bg-coffee-50 border border-coffee-200 hover:bg-coffee-100 hover:border-coffee-500 font-medium text-coffee-900 transition"
              >
                Nhân viên POS
              </button>
              <button
                type="button"
                onClick={() => fillDemo('admin@coffeeshop.vn', 'Admin@123')}
                className="px-2.5 py-2 rounded-xl bg-coffee-50 border border-coffee-200 hover:bg-coffee-100 hover:border-coffee-500 font-medium text-coffee-900 transition"
              >
                Admin
              </button>
            </div>
          </div>

          <p className="mt-5 text-center text-xs text-stone-500">
            <Link to="/" className="inline-flex items-center gap-1 hover:text-coffee-700 transition">
              <ArrowLeft className="w-3.5 h-3.5" /> Quay lại thực đơn
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
