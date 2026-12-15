import axios from 'axios'
import { useAuthStore } from '../stores/authStore'

const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'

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

axiosClient.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    const originalRequest = error.config
    const { refreshToken, setAuth, logout } = useAuthStore.getState()

    if (error.response?.status === 401 && refreshToken && !originalRequest._retry) {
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
        logout()
        return Promise.reject(refreshErr)
      } finally {
        isRefreshing = false
      }
    }

    const message = error.response?.data?.message || error.message || 'Da co loi xay ra'
    return Promise.reject(new Error(message))
  }
)

export default axiosClient
