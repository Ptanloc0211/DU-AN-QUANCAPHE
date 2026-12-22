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
} from 'lucide-react'
import toast from 'react-hot-toast'
import { authApi } from '../api/coffeeApi'
import { useAuthStore } from '../stores/authStore'
import { useCartStore } from '../stores/cartStore'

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
    `flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition ${
      location.pathname === path
        ? 'bg-coffee-700 text-white'
        : 'text-stone-700 hover:bg-coffee-100'
    }`

  const closeMenu = () => setMenuOpen(false)

  const handleLogout = async () => {
    try {
      // Gọi BE để xóa RefreshToken trước khi xóa phiên ở client.
      await authApi.logout()
    } catch {
      // Dù API lỗi (mạng, token hết hạn...) vẫn đăng xuất phía client.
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
        Menu
      </Link>
      <Link to="/checkout" onClick={closeMenu} className={navLinkClass('/checkout')}>
        <ShoppingBag className="w-4 h-4" />
        <span>Giỏ hàng ({cartCount})</span>
      </Link>
      {user && (
        <Link to="/orders" onClick={closeMenu} className={navLinkClass('/orders')}>
          Đơn của tôi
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
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-coffee-200">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2 text-coffee-900 font-bold text-lg">
            <Coffee className="w-6 h-6 text-coffee-700" />
            <span>Roast &amp; Brew</span>
          </Link>

          {/* Menu desktop */}
          <nav className="hidden md:flex items-center gap-2">{navLinks}</nav>

          <div className="flex items-center gap-3">
            {user ? (
              <div className="flex items-center gap-3">
                <Link
                  to="/profile"
                  className="hidden sm:flex items-center gap-1.5 text-sm text-stone-700 hover:text-coffee-700"
                  title="Hồ sơ cá nhân"
                >
                  <User className="w-4 h-4 text-coffee-700" />
                  <span className="font-medium max-w-[140px] truncate">{user.fullName}</span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-coffee-100 text-coffee-700">
                    {user.role}
                  </span>
                </Link>
                <button
                  onClick={handleLogout}
                  className="hidden md:flex items-center gap-1 text-sm text-stone-600 hover:text-red-600"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Đăng xuất</span>
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="hidden md:inline-block px-4 py-1.5 rounded-lg bg-coffee-700 text-white text-sm font-medium hover:bg-coffee-900 transition"
              >
                Đăng nhập
              </Link>
            )}

            {/* Nút hamburger (điện thoại) */}
            <button
              type="button"
              className="md:hidden p-2 rounded-lg text-stone-700 hover:bg-coffee-100"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? 'Đóng menu' : 'Mở menu'}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Menu mobile */}
        {menuOpen && (
          <div className="md:hidden border-t border-coffee-100 bg-white px-4 py-3 flex flex-col gap-1">
            {navLinks}
            <div className="mt-2 pt-2 border-t border-stone-100 flex flex-col gap-1">
              {user ? (
                <>
                  <Link to="/profile" onClick={closeMenu} className={navLinkClass('/profile')}>
                    <User className="w-4 h-4" />
                    <span className="truncate">Hồ sơ: {user.fullName}</span>
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Đăng xuất</span>
                  </button>
                </>
              ) : (
                <Link
                  to="/login"
                  onClick={closeMenu}
                  className="px-3 py-2 rounded-lg bg-coffee-700 text-white text-sm font-medium text-center"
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

      <footer className="bg-coffee-900 text-coffee-100 mt-8">
        <div className="max-w-7xl mx-auto px-4 py-8 grid gap-6 sm:grid-cols-3 text-sm">
          <div>
            <div className="flex items-center gap-2 font-bold text-white text-base mb-2">
              <Coffee className="w-5 h-5" /> Roast &amp; Brew
            </div>
            <p className="text-coffee-200">
              Cà phê rang xay nguyên chất, pha chế tươi mỗi ngày.
            </p>
          </div>
          <div>
            <p className="font-semibold text-white mb-2">Liên hệ</p>
            <p className="flex items-center gap-2 text-coffee-200">
              <MapPin className="w-4 h-4 shrink-0" /> 123 Đường Cà Phê, TP. Đồng Tháp
            </p>
            <p className="flex items-center gap-2 text-coffee-200 mt-1">
              <Phone className="w-4 h-4 shrink-0" /> 0900 000 000
            </p>
          </div>
          <div>
            <p className="font-semibold text-white mb-2">Giờ mở cửa</p>
            <p className="text-coffee-200">Thứ 2 – Chủ nhật: 07:00 – 22:00</p>
          </div>
        </div>
        <div className="border-t border-coffee-700 py-3 text-center text-xs text-coffee-300">
          &copy; {new Date().getFullYear()} Roast &amp; Brew. All rights reserved.
        </div>
      </footer>
    </div>
  )
}
