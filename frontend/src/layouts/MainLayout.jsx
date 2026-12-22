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

  const desktopNavClass = (path) =>
    `relative inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
      location.pathname === path
        ? 'text-coffee-900 font-semibold after:content-[""] after:absolute after:left-3 after:right-3 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-coffee-500'
        : 'text-stone-600 hover:text-coffee-900'
    }`

  const mobileNavClass = (path) =>
    `flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
      location.pathname === path
        ? 'bg-coffee-100 text-coffee-900 font-semibold'
        : 'text-stone-600 hover:bg-coffee-50 hover:text-coffee-900'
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

  const renderLinks = (cls) => (
    <>
      <Link to="/" onClick={closeMenu} className={cls('/')}>
        <span>Thực đơn</span>
      </Link>
      {user && (
        <Link to="/orders" onClick={closeMenu} className={cls('/orders')}>
          <ReceiptText className="w-4 h-4" />
          <span>Đơn của tôi</span>
        </Link>
      )}
      {isStaffOrAdmin && (
        <Link to="/pos" onClick={closeMenu} className={cls('/pos')}>
          <Monitor className="w-4 h-4" />
          <span>Quầy POS</span>
        </Link>
      )}
      {isAdmin && (
        <>
          <Link to="/admin" onClick={closeMenu} className={cls('/admin')}>
            <LayoutDashboard className="w-4 h-4" />
            <span>Quản trị</span>
          </Link>
          <Link to="/admin/users" onClick={closeMenu} className={cls('/admin/users')}>
            <Users className="w-4 h-4" />
            <span>Tài khoản</span>
          </Link>
        </>
      )}
    </>
  )

  return (
    <div className="min-h-screen flex flex-col bg-coffee-50 text-coffee-900">
      {/* Header tối giản kiểu Specialty Coffee Roastery */}
      <header className="sticky top-0 z-30 bg-coffee-50/90 backdrop-blur-md border-b border-coffee-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-[72px] flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3 group shrink-0">
            <div className="w-10 h-10 rounded-full bg-coffee-900 text-coffee-50 flex items-center justify-center shadow-sm group-hover:bg-coffee-700 transition-colors">
              <Coffee className="w-5 h-5" />
            </div>
            <div className="leading-none">
              <span className="block font-editorial text-xl font-bold tracking-tight text-coffee-900">
                Roast &amp; Brew
              </span>
              <span className="hidden sm:block text-[10px] uppercase tracking-[0.22em] text-coffee-500 font-semibold mt-1">
                Specialty Roastery
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1">{renderLinks(desktopNavClass)}</nav>

          <div className="flex items-center gap-2.5">
            {/* Nút giỏ hàng gọn gàng, nổi bật nhẹ */}
            <Link
              to="/checkout"
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-sm font-medium border transition ${
                location.pathname === '/checkout'
                  ? 'bg-coffee-900 text-coffee-50 border-coffee-900'
                  : 'bg-white text-coffee-900 border-coffee-200 hover:border-coffee-500'
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">Giỏ hàng</span>
              {cartCount > 0 && (
                <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-coffee-500 text-white text-xs font-bold flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </Link>

            {user ? (
              <div className="hidden md:flex items-center gap-2">
                <Link
                  to="/profile"
                  className={`inline-flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-full border transition ${
                    location.pathname === '/profile'
                      ? 'bg-coffee-100 border-coffee-500'
                      : 'bg-white border-coffee-200 hover:border-coffee-500'
                  }`}
                  title="Hồ sơ cá nhân"
                >
                  <span className="w-7 h-7 rounded-full bg-coffee-700 text-coffee-50 text-xs font-semibold flex items-center justify-center">
                    {getInitials(user.fullName)}
                  </span>
                  <span className="text-sm font-medium text-coffee-900 max-w-[120px] truncate">
                    {user.fullName}
                  </span>
                </Link>
                <button
                  onClick={handleLogout}
                  title="Đăng xuất"
                  className="p-2 rounded-full text-stone-500 hover:text-red-700 hover:bg-red-50 transition"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="hidden md:inline-flex items-center px-5 py-2 rounded-full bg-coffee-900 text-coffee-50 text-sm font-medium hover:bg-coffee-700 transition"
              >
                Đăng nhập
              </Link>
            )}

            <button
              type="button"
              className="md:hidden p-2 rounded-full text-coffee-900 hover:bg-coffee-100 transition"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? 'Đóng menu' : 'Mở menu'}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Menu mobile */}
        {menuOpen && (
          <div className="md:hidden animate-fade-slide bg-white border-t border-coffee-200 px-4 py-3 flex flex-col gap-1 shadow-lg">
            {renderLinks(mobileNavClass)}
            <div className="mt-2 pt-2 border-t border-coffee-100 flex flex-col gap-1">
              {user ? (
                <>
                  <Link to="/profile" onClick={closeMenu} className={mobileNavClass('/profile')}>
                    <User className="w-4 h-4" />
                    <span className="truncate">{user.fullName}</span>
                    <span className="ml-auto text-xs px-2 py-0.5 rounded-full bg-coffee-100 text-coffee-700">
                      {user.role}
                    </span>
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium text-red-700 hover:bg-red-50"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Đăng xuất</span>
                  </button>
                </>
              ) : (
                <Link
                  to="/login"
                  onClick={closeMenu}
                  className="px-4 py-2.5 rounded-full bg-coffee-900 text-coffee-50 text-sm font-medium text-center"
                >
                  Đăng nhập
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-7">
        <Outlet />
      </main>

      <footer className="bg-coffee-900 text-coffee-100 mt-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid gap-8 sm:grid-cols-3 text-sm">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <Coffee className="w-5 h-5 text-coffee-500" />
              <span className="font-editorial text-xl font-bold text-white">Roast &amp; Brew</span>
            </div>
            <p className="text-coffee-200/80 leading-relaxed max-w-xs">
              Cà phê rang mộc tuyển chọn từ cao nguyên, pha chế thủ công và phục vụ tận bàn mỗi ngày.
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-coffee-500 font-semibold mb-3">
              Ghé thăm quán
            </p>
            <p className="flex items-center gap-2 text-coffee-100/90">
              <MapPin className="w-4 h-4 shrink-0 text-coffee-500" /> 123 Đường Cà Phê, TP. Đồng Tháp
            </p>
            <p className="flex items-center gap-2 text-coffee-100/90 mt-2">
              <Phone className="w-4 h-4 shrink-0 text-coffee-500" /> 0900 000 000
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-coffee-500 font-semibold mb-3">
              Giờ phục vụ
            </p>
            <p className="flex items-center gap-2 text-coffee-100/90">
              <Clock className="w-4 h-4 shrink-0 text-coffee-500" /> Thứ 2 – Chủ nhật: 07:00 – 22:00
            </p>
            <div className="mt-4 flex flex-wrap gap-4 text-xs text-coffee-200/80">
              <Link to="/" className="hover:text-white transition">Thực đơn</Link>
              <Link to="/checkout" className="hover:text-white transition">Giỏ hàng</Link>
              {user && <Link to="/profile" className="hover:text-white transition">Hồ sơ thành viên</Link>}
            </div>
          </div>
        </div>
        <div className="border-t border-white/10 py-4 text-center text-xs text-coffee-200/60">
          &copy; {new Date().getFullYear()} Roast &amp; Brew Specialty Coffee. Crafted with care.
        </div>
      </footer>
    </div>
  )
}
