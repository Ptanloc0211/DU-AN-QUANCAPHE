import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Coffee } from 'lucide-react'
import { authApi } from '../../api/coffeeApi'
import { useAuthStore } from '../../stores/authStore'

export default function LoginPage() {
  const [isRegister, setIsRegister] = useState(false)
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phoneNumber: '',
    password: '',
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const setAuth = useAuthStore((s) => s.setAuth)
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = isRegister
        ? await authApi.register(form)
        : await authApi.login({ email: form.email, password: form.password })
      setAuth(res.data)
      if (res.data.user.role === 'Staff') navigate('/pos')
      else if (res.data.user.role === 'Admin') navigate('/admin')
      else navigate('/')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const fillDemo = (email, password) => {
    setIsRegister(false)
    setForm((prev) => ({ ...prev, email, password }))
  }

  return (
    <div className="max-w-md mx-auto mt-10 bg-white p-8 rounded-2xl shadow-sm border border-coffee-200">
      <div className="flex flex-col items-center mb-6">
        <div className="w-12 h-12 rounded-full bg-coffee-100 flex items-center justify-center mb-3">
          <Coffee className="w-6 h-6 text-coffee-700" />
        </div>
        <h1 className="text-2xl font-bold text-coffee-900">
          {isRegister ? 'Tạo tài khoản mới' : 'Đăng nhập Roast & Brew'}
        </h1>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 text-red-700 text-sm border border-red-200">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {isRegister && (
          <>
            <div>
              <label className="block text-sm font-medium mb-1">Họ và tên</label>
              <input
                type="text"
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 focus:outline-none focus:ring-2 focus:ring-coffee-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Số điện thoại</label>
              <input
                type="text"
                required
                value={form.phoneNumber}
                onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 focus:outline-none focus:ring-2 focus:ring-coffee-500"
              />
            </div>
          </>
        )}

        <div>
          <label className="block text-sm font-medium mb-1">Email</label>
          <input
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border border-stone-300 focus:outline-none focus:ring-2 focus:ring-coffee-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Mật khẩu</label>
          <input
            type="password"
            required
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border border-stone-300 focus:outline-none focus:ring-2 focus:ring-coffee-500"
          />
        </div>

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
          onClick={() => setIsRegister(!isRegister)}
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
    </div>
  )
}
