import { Routes, Route, Link } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import MainLayout from './layouts/MainLayout'
import ProtectedRoute from './routes/ProtectedRoute'
import MenuPage from './features/menu/MenuPage'
import LoginPage from './features/auth/LoginPage'
import ProfilePage from './features/profile/ProfilePage'
import CheckoutPage from './features/cart-checkout/CheckoutPage'
import MyOrdersPage from './features/orders/MyOrdersPage'
import TrackOrderPage from './features/orders/TrackOrderPage'
import PosPage from './features/pos/PosPage'
import AdminPage from './features/admin/AdminPage'

function NotFoundPage() {
  return (
    <div className="max-w-md mx-auto py-16 text-center space-y-4">
      <h1 className="text-5xl font-bold text-coffee-700">404</h1>
      <p className="text-stone-600">Trang bạn tìm không tồn tại hoặc đã được di chuyển.</p>
      <Link
        to="/"
        className="inline-block rounded-xl bg-coffee-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-coffee-800"
      >
        Về trang Thực đơn
      </Link>
    </div>
  )
}

export default function App() {
  return (
    <>
      <Toaster position="top-right" toastOptions={{ duration: 3000 }} />
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<MenuPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/track" element={<TrackOrderPage />} />
          <Route path="/track/:orderCode" element={<TrackOrderPage />} />

          <Route
            path="/orders"
            element={
              <ProtectedRoute>
                <MyOrdersPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/pos"
            element={
              <ProtectedRoute allowedRoles={['Staff', 'Admin']}>
                <PosPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['Admin']}>
                <AdminPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </>
  )
}
