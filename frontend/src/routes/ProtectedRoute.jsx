import { Navigate, Link, useLocation } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { useAuthStore } from '../stores/authStore'

export default function ProtectedRoute({ allowedRoles, children }) {
  const { user, accessToken } = useAuthStore()
  const location = useLocation()

  if (!accessToken || !user) {
    const redirect = encodeURIComponent(location.pathname + location.search)
    return <Navigate to={`/login?redirect=${redirect}`} replace />
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-100 text-red-600">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h1 className="text-2xl font-bold text-stone-900">Không có quyền truy cập</h1>
        <p className="mt-2 text-sm text-stone-600">
          Tài khoản <strong>{user.email}</strong> ({user.role}) không được phép vào khu vực này.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-coffee-700 px-5 text-sm font-semibold text-white hover:bg-coffee-900"
        >
          Về thực đơn
        </Link>
      </div>
    )
  }

  return children
}
