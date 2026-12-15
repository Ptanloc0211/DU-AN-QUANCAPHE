import { Link, Outlet, useLocation } from 'react-router-dom'
import { Coffee, ShoppingBag, Monitor, LayoutDashboard, LogOut, User } from 'lucide-react'
import { useAuthStore } from '../stores/authStore'
import { useCartStore } from '../stores/cartStore'

export default function MainLayout() {
  const { user, logout } = useAuthStore()
  const items = useCartStore((s) => s.items)
  const location = useLocation()

  const cartCount = items.reduce((sum, item) => sum + item.quantity, 0)
  const isStaffOrAdmin = user?.role === 'Staff' || user?.role === 'Admin'
  const isAdmin = user?.role === 'Admin'

  const navLinkClass = (path) =>
    `flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition ${
      location.pathname === path
        ? 'bg-coffee-700 text-white'
        : 'text-stone-700 hover:bg-coffee-100'
    }`

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-coffee-200">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2 text-coffee-900 font-bold text-lg">
            <Coffee className="w-6 h-6 text-coffee-700" />
            <span>Roast &amp; Brew</span>
          </Link>

          <nav className="flex items-center gap-2">
            <Link to="/" className={navLinkClass('/')}>
              Menu
            </Link>
            <Link to="/checkout" className={navLinkClass('/checkout')}>
              <ShoppingBag className="w-4 h-4" />
              <span>Gio hang ({cartCount})</span>
            </Link>
            {user && (
              <Link to="/orders" className={navLinkClass('/orders')}>
                Don cua toi
              </Link>
            )}
            {isStaffOrAdmin && (
              <Link to="/pos" className={navLinkClass('/pos')}>
                <Monitor className="w-4 h-4" />
                <span>Quay POS</span>
              </Link>
            )}
            {isAdmin && (
              <Link to="/admin" className={navLinkClass('/admin')}>
                <LayoutDashboard className="w-4 h-4" />
                <span>Quan tri</span>
              </Link>
            )}
          </nav>

          <div className="flex items-center gap-3">
            {user ? (
              <div className="flex items-center gap-3">
                <div className="hidden sm:flex items-center gap-1.5 text-sm text-stone-700">
                  <User className="w-4 h-4 text-coffee-700" />
                  <span className="font-medium">{user.fullName}</span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-coffee-100 text-coffee-700">
                    {user.role}
                  </span>
                </div>
                <button
                  onClick={logout}
                  className="flex items-center gap-1 text-sm text-stone-600 hover:text-red-600"
                >
                  <LogOut className="w-4 h-4" />
                  <span className="hidden sm:inline">Dang xuat</span>
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="px-4 py-1.5 rounded-lg bg-coffee-700 text-white text-sm font-medium hover:bg-coffee-900 transition"
              >
                Dang nhap
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
        <Outlet />
      </main>
    </div>
  )
}
