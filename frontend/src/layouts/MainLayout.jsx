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

  // Thanh tab trắng phía dưới giống hệt p365-nav
  const desktopNavClass = (path) =>
    `inline-flex items-center gap-1.5 px-4 py-3 text-sm font-semibold border-b-2 transition whitespace-nowrap ${
      location.pathname === path
        ? 'border-[#0d6efd] text-[#0d6efd]'
        : 'border-transparent text-slate-600 hover:text-[#0d6efd] hover:bg-slate-50'
    }`

  const mobileNavClass = (path) =>
    `flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
      location.pathname === path
        ? 'bg-[#e7f1ff] text-[#0d6efd]'
        : 'text-slate-700 hover:bg-slate-100'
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
      <Link to="/checkout" onClick={closeMenu} className={cls('/checkout')}>
        <ShoppingBag className="w-4 h-4" />
        <span>Giỏ hàng</span>
        {cartCount > 0 && (
          <span className="ml-0.5 text-xs font-bold px-1.5 py-0.5 rounded-full bg-[#0d6efd] text-white">
            {cartCount}
          </span>
        )}
      </Link>
      {user && (
        <Link to="/orders" onClick={closeMenu} className={cls('/orders')}>
          <ReceiptText className="w-4 h-4" />
          <span>Đơn hàng của tôi</span>
        </Link>
      )}
      {isStaffOrAdmin && (
        <Link to="/pos" onClick={closeMenu} className={cls('/pos')}>
          <Monitor className="w-4 h-4" />
          <span>Thu ngân POS</span>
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
    <div className="min-h-screen flex flex-col bg-[#f0f4f8]">
      {/* Top Header xanh dương giống POS365 */}
      <div className="sticky top-0 z-30 shadow-sm">
        <header className="p365-header-bg text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            <Link to="/" className="flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-xl bg-white/20 border border-white/30 flex items-center justify-center shadow-sm group-hover:bg-white/25 transition">
                <Coffee className="w-5 h-5 text-white" />
              </div>
              <div className="leading-tight">
                <span className="block font-extrabold text-base sm:text-lg tracking-wide">
                  POS365 · COFFEE SHOP
                </span>
                <span className="hidden sm:block text-xs text-white/85">
                  Hệ thống bán hàng &amp; quản lý quán cà phê
                </span>
              </div>
            </Link>

            {/* Nút thao tác nhanh góc phải kiểu POS365 */}
            <div className="flex items-center gap-2.5">
              {isStaffOrAdmin && (
                <Link
                  to="/pos"
                  className="hidden lg:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white text-[#0a58ca] text-xs font-bold shadow-sm hover:bg-blue-50 transition"
                >
                  <Monitor className="w-4 h-4" /> Thu ngân POS
                </Link>
              )}

              {user ? (
                <div className="flex items-center gap-2">
                  <Link
                    to="/profile"
                    className="hidden sm:inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-lg bg-white/15 hover:bg-white/25 border border-white/25 transition"
                    title="Hồ sơ cá nhân"
                  >
                    <span className="w-7 h-7 rounded-md bg-white text-[#0a58ca] text-xs font-extrabold flex items-center justify-center">
                      {getInitials(user.fullName)}
                    </span>
                    <span className="text-sm font-semibold text-white max-w-[130px] truncate">
                      {user.fullName}
                    </span>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-white/20 text-white">
                      {user.role}
                    </span>
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-sm transition"
                  >
                    <LogOut className="w-4 h-4" /> Đăng xuất
                  </button>
                </div>
              ) : (
                <Link
                  to="/login"
                  className="hidden md:inline-flex items-center px-4 py-2 rounded-lg bg-white text-[#0a58ca] text-sm font-bold hover:bg-blue-50 shadow-sm transition"
                >
                  Đăng nhập
                </Link>
              )}

              <button
                type="button"
                className="md:hidden p-2 rounded-lg bg-white/15 hover:bg-white/25 text-white transition"
                onClick={() => setMenuOpen((v) => !v)}
                aria-label={menuOpen ? 'Đóng menu' : 'Mở menu'}
                aria-expanded={menuOpen}
              >
                {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </header>

        {/* Thanh điều hướng trắng bên dưới giống p365-nav */}
        <nav className="hidden md:block bg-white border-b border-[#dce4ee]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-1 overflow-x-auto">
            {renderLinks(desktopNavClass)}
          </div>
        </nav>

        {/* Menu mobile */}
        {menuOpen && (
          <div className="md:hidden animate-fade-slide bg-white border-b border-[#dce4ee] px-4 py-3 flex flex-col gap-1 shadow-lg">
            {renderLinks(mobileNavClass)}
            <div className="mt-2 pt-2 border-t border-slate-100 flex flex-col gap-1">
              {user ? (
                <>
                  <Link to="/profile" onClick={closeMenu} className={mobileNavClass('/profile')}>
                    <User className="w-4 h-4" />
                    <span className="truncate">Hồ sơ: {user.fullName}</span>
                    <span className="ml-auto text-xs px-2 py-0.5 rounded-full bg-[#e7f1ff] text-[#0d6efd]">
                      {user.role}
                    </span>
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-red-600 hover:bg-red-50"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Đăng xuất</span>
                  </button>
                </>
              ) : (
                <Link
                  to="/login"
                  onClick={closeMenu}
                  className="px-3.5 py-2.5 rounded-xl bg-[#0d6efd] text-white text-sm font-bold text-center"
                >
                  Đăng nhập
                </Link>
              )}
            </div>
          </div>
        )}
      </div>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        <Outlet />
      </main>

      <footer className="bg-white border-t border-[#dce4ee] text-slate-600 mt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 grid gap-6 sm:grid-cols-3 text-sm">
          <div>
            <div className="flex items-center gap-2 font-extrabold text-[#084298] text-base mb-2">
              <Coffee className="w-5 h-5 text-[#0d6efd]" /> POS365 · COFFEE SHOP
            </div>
            <p className="text-slate-500 leading-relaxed">
              Giải pháp gọi món tại bàn, thu ngân POS, pha chế real-time và quản trị quán cà phê hiện đại.
            </p>
          </div>
          <div>
            <p className="font-bold text-slate-800 mb-2">Liên hệ</p>
            <p className="flex items-center gap-2 text-slate-500">
              <MapPin className="w-4 h-4 shrink-0 text-[#0d6efd]" /> 123 Đường Cà Phê, TP. Đồng Tháp
            </p>
            <p className="flex items-center gap-2 text-slate-500 mt-1.5">
              <Phone className="w-4 h-4 shrink-0 text-[#0d6efd]" /> 0900 000 000
            </p>
          </div>
          <div>
            <p className="font-bold text-slate-800 mb-2">Giờ hoạt động</p>
            <p className="flex items-center gap-2 text-slate-500">
              <Clock className="w-4 h-4 shrink-0 text-[#0d6efd]" /> Thứ 2 – Chủ nhật: 07:00 – 22:00
            </p>
            <div className="mt-3 flex flex-wrap gap-3 text-xs font-semibold text-[#0d6efd]">
              <Link to="/" className="hover:underline">Thực đơn</Link>
              <Link to="/checkout" className="hover:underline">Giỏ hàng</Link>
              {user && <Link to="/profile" className="hover:underline">Hồ sơ</Link>}
            </div>
          </div>
        </div>
        <div className="border-t border-slate-100 py-3 text-center text-xs text-slate-400">
          &copy; {new Date().getFullYear()} POS365 Coffee Shop Management System.
        </div>
      </footer>
    </div>
  )
}
