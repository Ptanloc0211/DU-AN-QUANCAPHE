import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  Coffee,
  ShoppingBag,
  Monitor,
  LayoutDashboard,
  LogOut,
  User,
  Menu as MenuIcon,
  X,
  Search,
  MapPin,
  Phone,
  Clock,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { authApi } from '../api/coffeeApi'
import { useAuthStore } from '../stores/authStore'
import { useCartStore } from '../stores/cartStore'

export default function MainLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const { user, accessToken, logout } = useAuthStore()
  const items = useCartStore((s) => s.items)
  const tableId = useCartStore((s) => s.tableId)
  const navigate = useNavigate()

  const cartCount = items.reduce((sum, item) => sum + item.quantity, 0)
  const isStaffOrAdmin = user?.role === 'Staff' || user?.role === 'Admin'
  const isAdmin = user?.role === 'Admin'

  const handleLogout = async () => {
    try {
      if (accessToken) await authApi.logout()
    } catch {
      // Vẫn xóa phiên cục bộ nếu server không phản hồi
    } finally {
      logout()
      setMobileOpen(false)
      toast.success('Đã đăng xuất thành công.')
      navigate('/')
    }
  }

  const navClass = ({ isActive }) =>
    `flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
      isActive ? 'bg-coffee-700 text-white' : 'text-stone-700 hover:bg-coffee-100'
    }`

  return (
    <div className="flex min-h-screen flex-col bg-coffee-50">
      <a
        href="#noi-dung"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-coffee-900 focus:px-4 focus:py-2 focus:text-white"
      >
        Bỏ qua đến nội dung chính
      </a>

      <header className="sticky top-0 z-30 border-b border-coffee-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4">
          <Link to="/" className="flex items-center gap-2 text-lg font-bold text-coffee-900">
            <Coffee className="h-6 w-6 text-coffee-700" />
            <div>
              <span className="block leading-tight">Roast &amp; Brew</span>
              {tableId && (
                <span className="block text-[11px] font-medium text-coffee-500">
                  Đang ngồi Bàn #{tableId}
                </span>
              )}
            </div>
          </Link>

          <nav aria-label="Điều hướng chính" className="hidden items-center gap-1.5 md:flex">
            <NavLink to="/" end className={navClass}>
              Menu
            </NavLink>
            <NavLink to="/track" className={navClass}>
              <Search className="h-4 w-4" />
              <span>Tra cứu đơn</span>
            </NavLink>
            <NavLink to="/checkout" className={navClass}>
              <ShoppingBag className="h-4 w-4" />
              <span>Giỏ hàng ({cartCount})</span>
            </NavLink>
            {user && (
              <NavLink to="/orders" className={navClass}>
                Đơn của tôi
              </NavLink>
            )}
            {isStaffOrAdmin && (
              <NavLink to="/pos" className={navClass}>
                <Monitor className="h-4 w-4" />
                <span>Quầy POS</span>
              </NavLink>
            )}
            {isAdmin && (
              <NavLink to="/admin" className={navClass}>
                <LayoutDashboard className="h-4 w-4" />
                <span>Quản trị</span>
              </NavLink>
            )}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              to="/checkout"
              aria-label="Giỏ hàng"
              className="relative flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border border-coffee-200 bg-coffee-50 text-coffee-900 md:hidden"
            >
              <ShoppingBag className="h-5 w-5 text-coffee-700" />
              {cartCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-coffee-700 px-1 text-[11px] font-bold text-white">
                  {cartCount}
                </span>
              )}
            </Link>

            {user ? (
              <div className="hidden items-center gap-2 md:flex">
                <NavLink to="/profile" className={navClass}>
                  <User className="h-4 w-4" />
                  <span className="max-w-[130px] truncate">{user.fullName}</span>
                  <span className="rounded-full bg-coffee-100 px-2 py-0.5 text-[11px] font-semibold text-coffee-700">
                    {user.role}
                  </span>
                </NavLink>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Đăng xuất"
                  className="inline-flex min-h-[40px] items-center gap-1 rounded-lg px-2.5 text-sm text-stone-600 hover:bg-red-50 hover:text-red-600"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="hidden min-h-[40px] items-center rounded-lg bg-coffee-700 px-4 text-sm font-medium text-white transition hover:bg-coffee-900 md:inline-flex"
              >
                Đăng nhập
              </Link>
            )}

            <button
              type="button"
              aria-label={mobileOpen ? 'Đóng menu' : 'Mở menu'}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((v) => !v)}
              className="flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border border-stone-200 text-stone-700 md:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile hamburger menu */}
        {mobileOpen && (
          <div className="border-t border-coffee-100 bg-white px-4 pb-4 pt-2 md:hidden">
            <div className="flex flex-col gap-1">
              <NavLink to="/" end className={navClass} onClick={() => setMobileOpen(false)}>
                Menu
              </NavLink>
              <NavLink to="/track" className={navClass} onClick={() => setMobileOpen(false)}>
                <Search className="h-4 w-4" />
                <span>Tra cứu đơn hàng</span>
              </NavLink>
              <NavLink to="/checkout" className={navClass} onClick={() => setMobileOpen(false)}>
                <ShoppingBag className="h-4 w-4" />
                <span>Giỏ hàng ({cartCount})</span>
              </NavLink>
              {user && (
                <NavLink to="/orders" className={navClass} onClick={() => setMobileOpen(false)}>
                  Đơn của tôi
                </NavLink>
              )}
              {isStaffOrAdmin && (
                <NavLink to="/pos" className={navClass} onClick={() => setMobileOpen(false)}>
                  <Monitor className="h-4 w-4" />
                  <span>Quầy POS</span>
                </NavLink>
              )}
              {isAdmin && (
                <NavLink to="/admin" className={navClass} onClick={() => setMobileOpen(false)}>
                  <LayoutDashboard className="h-4 w-4" />
                  <span>Quản trị</span>
                </NavLink>
              )}
              <div className="my-2 border-t border-stone-100" />
              {user ? (
                <>
                  <NavLink to="/profile" className={navClass} onClick={() => setMobileOpen(false)}>
                    <User className="h-4 w-4" />
                    <span>Hồ sơ ({user.loyaltyPoints || 0} điểm)</span>
                  </NavLink>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex min-h-[42px] items-center gap-2 rounded-lg px-3 text-left text-sm font-medium text-red-600 hover:bg-red-50"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Đăng xuất</span>
                  </button>
                </>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-[44px] items-center justify-center rounded-xl bg-coffee-700 text-sm font-semibold text-white"
                >
                  Đăng nhập / Đăng ký
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      <main id="noi-dung" className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">
        <Outlet />
      </main>

      <footer className="mt-10 border-t border-coffee-200 bg-coffee-900 text-coffee-100">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-2 text-lg font-bold text-white">
              <Coffee className="h-5 w-5 text-coffee-200" />
              <span>Roast &amp; Brew — QUANCAPHE</span>
            </div>
            <p className="mt-2 text-sm text-coffee-200/80">
              Cà phê rang mộc &amp; trà trái cây tươi. Quét mã QR đặt món tại bàn, thanh toán VietQR nhanh chóng và theo dõi tiến độ pha chế trực tiếp.
            </p>
          </div>
          <div className="space-y-2 text-sm">
            <h2 className="font-semibold text-white">Liên hệ</h2>
            <p className="flex items-center gap-2 text-coffee-200/90">
              <MapPin className="h-4 w-4" />
              783 Phạm Hữu Lầu, P.6, TP. Cao Lãnh, Đồng Tháp
            </p>
            <p className="flex items-center gap-2 text-coffee-200/90">
              <Phone className="h-4 w-4" />
              0901 234 567
            </p>
            <p className="flex items-center gap-2 text-coffee-200/90">
              <Clock className="h-4 w-4" />
              06:30 – 22:30 hằng ngày
            </p>
          </div>
          <div className="space-y-1.5 text-sm">
            <h2 className="font-semibold text-white">Điều hướng</h2>
            <div>
              <Link to="/" className="text-coffee-200/90 hover:text-white">
                Thực đơn hôm nay
              </Link>
            </div>
            <div>
              <Link to="/track" className="text-coffee-200/90 hover:text-white">
                Tra cứu đơn bằng mã
              </Link>
            </div>
            <div>
              <Link to="/checkout" className="text-coffee-200/90 hover:text-white">
                Giỏ hàng &amp; Thanh toán
              </Link>
            </div>
          </div>
        </div>
        <div className="border-t border-white/10 py-4 text-center text-xs text-coffee-200/70">
          © {new Date().getFullYear()} Roast &amp; Brew — DU-AN-QUANCAPHE.
        </div>
      </footer>
    </div>
  )
}
