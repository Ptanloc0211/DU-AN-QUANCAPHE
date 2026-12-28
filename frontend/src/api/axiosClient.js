import axios from 'axios'
import { useAuthStore } from '../stores/authStore'

const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'

const DEFAULT_MESSAGES = {
  0: 'Không kết nối được máy chủ. Vui lòng kiểm tra mạng và thử lại.',
  400: 'Dữ liệu gửi lên chưa hợp lệ.',
  401: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  403: 'Bạn không có quyền thực hiện thao tác này.',
  404: 'Không tìm thấy dữ liệu yêu cầu.',
  409: 'Dữ liệu bị trùng hoặc xung đột.',
  500: 'Máy chủ đang gặp sự cố. Vui lòng thử lại sau.',
}

export class ApiError extends Error {
  constructor({ status = 0, code = 'unknown', message, fieldErrors = {} }) {
    super(message || DEFAULT_MESSAGES[status] || DEFAULT_MESSAGES[500])
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.fieldErrors = fieldErrors
  }
}

export function normalizeAxiosError(error) {
  if (error instanceof ApiError) return error
  if (!axios.isAxiosError(error)) {
    return new ApiError({ status: 0, code: 'unknown', message: error?.message })
  }
  if (!error.response) {
    return new ApiError({ status: 0, code: 'network' })
  }
  const { status, data } = error.response
  const fieldErrors = {}
  if (data?.errors && typeof data.errors === 'object') {
    for (const [k, v] of Object.entries(data.errors)) {
      fieldErrors[k] = Array.isArray(v) ? v[0] : String(v)
    }
  }
  const serverMessage = status >= 500 ? undefined : data?.message || data?.detail || data?.title
  return new ApiError({
    status,
    code:
      status === 401
        ? 'unauthorized'
        : status === 403
          ? 'forbidden'
          : status === 404
            ? 'not_found'
            : status === 409
              ? 'conflict'
              : 'http_error',
    message: serverMessage,
    fieldErrors,
  })
}

const axiosClient = axios.create({
  baseURL,
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
  },
})

axiosClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

let isRefreshing = false
let refreshQueue = []

const flushQueue = (error, token = null) => {
  refreshQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error)
    else resolve(token)
  })
  refreshQueue = []
}

function redirectToLogin() {
  if (typeof window === 'undefined') return
  const current = window.location.pathname + window.location.search
  if (!window.location.pathname.startsWith('/login')) {
    window.location.assign(`/login?redirect=${encodeURIComponent(current)}`)
  }
}

axiosClient.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    const originalRequest = error.config
    const url = originalRequest?.url || ''
    const isAuthCall =
      url.includes('/auth/login') || url.includes('/auth/register') || url.includes('/auth/refresh')

    const { refreshToken, setAuth, clearAuth } = useAuthStore.getState()

    if (error.response?.status === 401 && !isAuthCall && !originalRequest?._retry) {
      if (refreshToken) {
        if (isRefreshing) {
          return new Promise((resolve, reject) => {
            refreshQueue.push({ resolve, reject })
          }).then((newToken) => {
            originalRequest.headers.Authorization = `Bearer ${newToken}`
            return axiosClient(originalRequest)
          })
        }

        originalRequest._retry = true
        isRefreshing = true

        try {
          const res = await axios.post(`${baseURL}/auth/refresh`, { refreshToken })
          const authData = res.data?.data
          if (!authData?.accessToken) throw new Error('Refresh token failed')
          setAuth(authData)
          flushQueue(null, authData.accessToken)
          originalRequest.headers.Authorization = `Bearer ${authData.accessToken}`
          return axiosClient(originalRequest)
        } catch (refreshErr) {
          flushQueue(refreshErr, null)
          clearAuth()
          redirectToLogin()
          return Promise.reject(normalizeAxiosError(refreshErr))
        } finally {
          isRefreshing = false
        }
      } else {
        clearAuth()
        redirectToLogin()
      }
    }

    return Promise.reject(normalizeAxiosError(error))
  }
)

export default axiosClient
