import { useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Coffee,
  ShoppingBag,
  Monitor,
  LayoutDashboard,
  LogOut,
  User,
  Menu,
  X,
  Users,
  MapPin,
  Phone,
  Clock,
  ReceiptText,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { authApi } from '../api/coffeeApi'
import { useAuthStore } from '../stores/authStore'
import { useCartStore } from '../stores/cartStore'

const getInitials = (name) => {
  const parts = (name || 'U').trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export default function MainLayout() {
  const { user, logout } = useAuthStore()
  const items = useCartStore((s) => s.items)
  const location = useLocation()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  const cartCount = items.reduce((sum, item) => sum + item.quantity, 0)
  const isStaffOrAdmin = user?.role === 'Staff' || user?.role === 'Admin'
  const isAdmin = user?.role === 'Admin'

  const navLinkClass = (path) =>
    `flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium transition-all ${
      location.pathname === path
        ? 'bg-coffee-700 text-white shadow-sm'
        : 'text-stone-700 hover:bg-coffee-100/80 hover:text-coffee-900'
    }`

  const closeMenu = () => setMenuOpen(false)

  const handleLogout = async () => {
    try {
      await authApi.logout()
    } catch {
      // Vẫn xóa phiên phía client nếu API lỗi mạng hoặc token đã hết hạn.
    } finally {
      logout()
      closeMenu()
      toast.success('Đã đăng xuất.')
      navigate('/login', { replace: true })
    }
  }

  const navLinks = (
    <>
      <Link to="/" onClick={closeMenu} className={navLinkClass('/')}>
        <span>Menu</span>
      </Link>
      <Link to="/checkout" onClick={closeMenu} className={navLinkClass('/checkout')}>
        <ShoppingBag className="w-4 h-4" />
        <span>Giỏ hàng</span>
        {cartCount > 0 && (
          <span
            className={`ml-0.5 text-xs font-bold px-1.5 py-0.5 rounded-full ${
              location.pathname === '/checkout'
                ? 'bg-white text-coffee-700'
                : 'bg-coffee-500 text-white'
            }`}
          >
            {cartCount}
          </span>
        )}
      </Link>
      {user && (
        <Link to="/orders" onClick={closeMenu} className={navLinkClass('/orders')}>
          <ReceiptText className="w-4 h-4" />
          <span>Đơn của tôi</span>
        </Link>
      )}
      {isStaffOrAdmin && (
        <Link to="/pos" onClick={closeMenu} className={navLinkClass('/pos')}>
          <Monitor className="w-4 h-4" />
          <span>Quầy POS</span>
        </Link>
      )}
      {isAdmin && (
        <>
          <Link to="/admin" onClick={closeMenu} className={navLinkClass('/admin')}>
            <LayoutDashboard className="w-4 h-4" />
            <span>Quản trị</span>
          </Link>
          <Link to="/admin/users" onClick={closeMenu} className={navLinkClass('/admin/users')}>
            <Users className="w-4 h-4" />
            <span>Người dùng</span>
          </Link>
        </>
      )}
    </>
  )

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-coffee-200/80 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-coffee-700 to-coffee-900 text-coffee-50 flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
              <Coffee className="w-5 h-5" />
            </div>
            <div className="leading-tight">
              <span className="block text-coffee-900 font-bold text-base tracking-tight">
                Roast &amp; Brew
              </span>
              <span className="hidden sm:block text-[11px] text-coffee-500 font-medium">
                Specialty Coffee
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1.5">{navLinks}</nav>

          <div className="flex items-center gap-2.5">
            {user ? (
              <div className="flex items-center gap-2">
                <Link
                  to="/profile"
                  className={`hidden sm:flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full border transition ${
                    location.pathname === '/profile'
                      ? 'border-coffee-500 bg-coffee-100/70'
                      : 'border-coffee-200 bg-coffee-50/70 hover:border-coffee-500'
                  }`}
                  title="Hồ sơ cá nhân"
                >
                  <span className="w-7 h-7 rounded-full bg-coffee-700 text-white text-xs font-bold flex items-center justify-center">
                    {getInitials(user.fullName)}
                  </span>
                  <span className="text-sm font-medium text-stone-800 max-w-[130px] truncate">
                    {user.fullName}
                  </span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white text-coffee-700 border border-coffee-200">
                    {user.role}
                  </span>
                </Link>
                <button
                  onClick={handleLogout}
                  title="Đăng xuất"
                  className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium text-stone-600 hover:text-red-600 hover:bg-red-50 transition"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Đăng xuất</span>
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="hidden md:inline-flex items-center px-4 py-2 rounded-xl bg-coffee-700 text-white text-sm font-semibold hover:bg-coffee-900 shadow-sm transition"
              >
                Đăng nhập
              </Link>
            )}

            <button
              type="button"
              className="md:hidden p-2 rounded-xl text-stone-700 hover:bg-coffee-100 transition"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? 'Đóng menu' : 'Mở menu'}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="md:hidden animate-fade-slide border-t border-coffee-100 bg-white px-4 py-3 flex flex-col gap-1 shadow-lg">
            {navLinks}
            <div className="mt-2 pt-2 border-t border-stone-100 flex flex-col gap-1">
              {user ? (
                <>
                  <Link to="/profile" onClick={closeMenu} className={navLinkClass('/profile')}>
                    <User className="w-4 h-4" />
                    <span className="truncate">Hồ sơ: {user.fullName}</span>
                    <span className="ml-auto text-xs px-2 py-0.5 rounded-full bg-coffee-100 text-coffee-700">
                      {user.role}
                    </span>
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Đăng xuất</span>
                  </button>
                </>
              ) : (
                <Link
                  to="/login"
                  onClick={closeMenu}
                  className="px-3.5 py-2.5 rounded-xl bg-coffee-700 text-white text-sm font-semibold text-center"
                >
                  Đăng nhập
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
        <Outlet />
      </main>

      <footer className="bg-gradient-to-b from-coffee-900 to-[#2b1508] text-coffee-100 mt-12">
        <div className="max-w-7xl mx-auto px-4 py-10 grid gap-8 sm:grid-cols-3 text-sm">
          <div>
            <div className="flex items-center gap-2 font-bold text-white text-base mb-2.5">
              <Coffee className="w-5 h-5 text-coffee-200" /> Roast &amp; Brew
            </div>
            <p className="text-coffee-200/90 leading-relaxed">
              Hạt cà phê rang mộc tuyển chọn, pha chế tươi theo yêu cầu với hệ thống đặt món nhanh tại bàn &amp; mang đi.
            </p>
          </div>
          <div>
            <p className="font-semibold text-white mb-2.5">Liên hệ</p>
            <p className="flex items-center gap-2 text-coffee-200/90">
              <MapPin className="w-4 h-4 shrink-0 text-coffee-200" /> 123 Đường Cà Phê, TP. Đồng Tháp
            </p>
            <p className="flex items-center gap-2 text-coffee-200/90 mt-2">
              <Phone className="w-4 h-4 shrink-0 text-coffee-200" /> 0900 000 000
            </p>
          </div>
          <div>
            <p className="font-semibold text-white mb-2.5">Giờ mở cửa</p>
            <p className="flex items-center gap-2 text-coffee-200/90">
              <Clock className="w-4 h-4 shrink-0 text-coffee-200" /> Thứ 2 – Chủ nhật: 07:00 – 22:00
            </p>
            <div className="mt-3 flex flex-wrap gap-3 text-xs text-coffee-200">
              <Link to="/" className="hover:text-white transition">Thực đơn</Link>
              <Link to="/checkout" className="hover:text-white transition">Giỏ hàng</Link>
              {user && <Link to="/profile" className="hover:text-white transition">Hồ sơ</Link>}
            </div>
          </div>
        </div>
        <div className="border-t border-white/10 py-3.5 text-center text-xs text-coffee-200/75">
          &copy; {new Date().getFullYear()} Roast &amp; Brew Coffee Shop. All rights reserved.
        </div>
      </footer>
    </div>
  )
}
