import axiosClient from './axiosClient'
import { mockBackend } from './mockDb'
import { useAuthStore } from '../stores/authStore'

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

// Query Key Factory (chuẩn Chương 5 TanStack Query)
export const queryKeys = {
  categories: ['categories'],
  toppings: ['toppings'],
  products: (params) => ['products', params],
  tables: ['tables'],
  vouchers: ['vouchers'],
  users: (params) => ['users', params],
  myOrders: ['my-orders'],
  posOrders: (params) => ['pos-orders', params],
  trackOrder: (code) => ['track-order', code],
  dashboardSummary: ['dashboard', 'summary'],
  dashboardRevenue: (days) => ['dashboard', 'revenue', days],
  dashboardTopProducts: (top) => ['dashboard', 'top-products', top],
}

export const authApi = {
  login: (payload) => (USE_MOCK ? mockBackend.login(payload) : axiosClient.post('/auth/login', payload)),
  register: (payload) => (USE_MOCK ? mockBackend.register(payload) : axiosClient.post('/auth/register', payload)),
  logout: () => (USE_MOCK ? mockBackend.logout() : axiosClient.post('/auth/logout')),
  me: () => axiosClient.get('/auth/me'),
  updateProfile: (payload) =>
    USE_MOCK
      ? mockBackend.updateProfile(useAuthStore.getState().user?.id, payload)
      : axiosClient.put('/auth/profile', payload),
  changePassword: (payload) =>
    USE_MOCK
      ? mockBackend.changePassword(useAuthStore.getState().user?.id, payload)
      : axiosClient.post('/auth/change-password', payload),
}

export const menuApi = {
  getCategories: () => (USE_MOCK ? mockBackend.getCategories() : axiosClient.get('/menu/categories')),
  getProducts: (params = {}) => {
    const cleanParams = typeof params === 'string' ? { categoryId: params } : params
    if (USE_MOCK) return mockBackend.getProducts(cleanParams)
    return axiosClient.get('/menu/products', { params: cleanParams })
  },
  getToppings: () => (USE_MOCK ? mockBackend.getToppings() : axiosClient.get('/menu/toppings')),
  uploadImage: (file) => {
    if (USE_MOCK) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve({ success: true, data: { imageUrl: reader.result } })
        reader.onerror = () => reject(new Error('Không đọc được ảnh.'))
        reader.readAsDataURL(file)
      })
    }
    const fd = new FormData()
    fd.append('file', file)
    return axiosClient.post('/menu/upload-image', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
  createProduct: (payload) =>
    USE_MOCK ? mockBackend.saveProduct(payload) : axiosClient.post('/menu/products', payload),
  updateProduct: (id, payload) =>
    USE_MOCK ? mockBackend.saveProduct({ ...payload, id }) : axiosClient.put(`/menu/products/${id}`, payload),
  deleteProduct: (id) =>
    USE_MOCK ? mockBackend.deleteProduct(id) : axiosClient.delete(`/menu/products/${id}`),
  toggleAvailability: (id) =>
    USE_MOCK ? mockBackend.toggleAvailability(id) : axiosClient.patch(`/menu/products/${id}/availability`),
  saveCategory: (cat) =>
    USE_MOCK
      ? mockBackend.saveCategory(cat)
      : cat.id
        ? axiosClient.put(`/menu/categories/${cat.id}`, cat)
        : axiosClient.post('/menu/categories', cat),
  deleteCategory: (id) =>
    USE_MOCK ? mockBackend.deleteCategory(id) : axiosClient.delete(`/menu/categories/${id}`),
  saveTopping: (top) =>
    USE_MOCK
      ? mockBackend.saveTopping(top)
      : top.id
        ? axiosClient.put(`/menu/toppings/${top.id}`, top)
        : axiosClient.post('/menu/toppings', top),
  deleteTopping: (id) =>
    USE_MOCK ? mockBackend.deleteTopping(id) : axiosClient.delete(`/menu/toppings/${id}`),
}

export const orderApi = {
  createOrder: (payload) =>
    USE_MOCK
      ? mockBackend.createOrder(payload, useAuthStore.getState().user?.id)
      : axiosClient.post('/orders', payload),
  getMyOrders: () =>
    USE_MOCK
      ? mockBackend.getMyOrders(useAuthStore.getState().user?.id)
      : axiosClient.get('/orders/my'),
  getOrders: (params = {}) =>
    USE_MOCK ? mockBackend.getOrders(params) : axiosClient.get('/orders', { params }),
  trackOrder: (orderCode) =>
    USE_MOCK
      ? mockBackend.trackOrder(orderCode)
      : axiosClient.get(`/orders/track/${encodeURIComponent(orderCode)}`),
  updateStatus: (id, status) =>
    USE_MOCK ? mockBackend.updateOrderStatus(id, status) : axiosClient.patch(`/orders/${id}/status`, { status }),
  confirmPayment: (id) =>
    USE_MOCK ? mockBackend.confirmPayment(id) : axiosClient.post(`/orders/${id}/confirm-payment`),
  cancelOrder: (id) =>
    USE_MOCK ? mockBackend.cancelOrder(id) : axiosClient.post(`/orders/${id}/cancel`),
  getTables: () => (USE_MOCK ? mockBackend.getTables() : axiosClient.get('/tables')),
}

export const voucherApi = {
  preview: (payload) =>
    USE_MOCK ? mockBackend.previewVoucher(payload) : axiosClient.post('/vouchers/preview', payload),
  getAll: () => (USE_MOCK ? mockBackend.getVouchers() : axiosClient.get('/vouchers')),
  save: (v) =>
    USE_MOCK
      ? mockBackend.saveVoucher(v)
      : v.id
        ? axiosClient.put(`/vouchers/${v.id}`, v)
        : axiosClient.post('/vouchers', v),
  remove: (id) => (USE_MOCK ? mockBackend.deleteVoucher(id) : axiosClient.delete(`/vouchers/${id}`)),
}

export const tableApi = {
  getAll: () => (USE_MOCK ? mockBackend.getTables() : axiosClient.get('/tables')),
  save: (t) =>
    USE_MOCK
      ? mockBackend.saveTable(t)
      : t.id
        ? axiosClient.put(`/tables/${t.id}`, t)
        : axiosClient.post('/tables', t),
  remove: (id) => (USE_MOCK ? mockBackend.deleteTable(id) : axiosClient.delete(`/tables/${id}`)),
  updateStatus: (id, status) =>
    USE_MOCK ? mockBackend.updateTableStatus(id, status) : axiosClient.patch(`/tables/${id}/status`, { status }),
}

export const userApi = {
  getUsers: (params = {}) =>
    USE_MOCK ? mockBackend.getUsers(params) : axiosClient.get('/users', { params }),
  createStaff: (payload) =>
    USE_MOCK ? mockBackend.createStaff(payload) : axiosClient.post('/users/staff', payload),
  toggleActive: (id) =>
    USE_MOCK ? mockBackend.toggleUserActive(id) : axiosClient.patch(`/users/${id}/toggle-active`),
}

export const dashboardApi = {
  getSummary: () => (USE_MOCK ? mockBackend.getSummary() : axiosClient.get('/dashboard/summary')),
  getRevenue: (days = 7) =>
    USE_MOCK ? mockBackend.getRevenue(days) : axiosClient.get('/dashboard/revenue', { params: { days } }),
  getTopProducts: (top = 5) =>
    USE_MOCK
      ? mockBackend.getTopProducts(top)
      : axiosClient.get('/dashboard/top-products', { params: { top } }),
}
