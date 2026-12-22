import axios from 'axios'
import { useAuthStore } from '../stores/authStore'

const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'

// Các endpoint xác thực không được tự động refresh token khi gặp 401.
const AUTH_PATHS = ['/auth/login', '/auth/register', '/auth/refresh']

export const REDIRECT_KEY = 'coffee-redirect-after-login'

const axiosClient = axios.create({
  baseURL,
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

// Hết phiên: xóa auth, nhớ trang đang đứng rồi chuyển về /login.
const redirectToLogin = () => {
  useAuthStore.getState().logout()
  const { pathname, search } = window.location
  if (pathname !== '/login') {
    sessionStorage.setItem(REDIRECT_KEY, pathname + search)
    window.location.assign('/login')
  }
}

axiosClient.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    const originalRequest = error.config
    const { refreshToken, setAuth } = useAuthStore.getState()
    const isAuthPath = AUTH_PATHS.some((p) => originalRequest?.url?.includes(p))

    if (error.response?.status === 401 && refreshToken && !originalRequest._retry && !isAuthPath) {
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
        setAuth(authData)
        flushQueue(null, authData.accessToken)
        originalRequest.headers.Authorization = `Bearer ${authData.accessToken}`
        return axiosClient(originalRequest)
      } catch (refreshErr) {
        flushQueue(refreshErr, null)
        redirectToLogin()
        return Promise.reject(new Error('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.'))
      } finally {
        isRefreshing = false
      }
    }

    const message = error.response?.data?.message || error.message || 'Đã có lỗi xảy ra'
    return Promise.reject(new Error(message))
  }
)

export default axiosClient
