import axiosClient from './axiosClient'

export const authApi = {
  login: (payload) => axiosClient.post('/auth/login', payload),
  register: (payload) => axiosClient.post('/auth/register', payload),
  me: () => axiosClient.get('/auth/me'),
  logout: () => axiosClient.post('/auth/logout'),
  updateProfile: (payload) => axiosClient.put('/auth/profile', payload),
  changePassword: (payload) => axiosClient.post('/auth/change-password', payload),
}

// Admin: quản lý người dùng / nhân viên
export const usersApi = {
  getUsers: (params) => axiosClient.get('/users', { params }),
  createStaff: (payload) => axiosClient.post('/users/staff', payload),
  toggleActive: (id) => axiosClient.patch(`/users/${id}/toggle-active`),
}

export const menuApi = {
  getCategories: () => axiosClient.get('/menu/categories'),
  getProducts: (categoryId) =>
    axiosClient.get('/menu/products', { params: categoryId ? { categoryId } : {} }),
  getToppings: () => axiosClient.get('/menu/toppings'),
  createProduct: (payload) => axiosClient.post('/menu/products', payload),
  deleteProduct: (id) => axiosClient.delete(`/menu/products/${id}`),
}

export const orderApi = {
  createOrder: (payload) => axiosClient.post('/orders', payload),
  getMyOrders: () => axiosClient.get('/orders/my'),
  getOrders: (status) => axiosClient.get('/orders', { params: status ? { status } : {} }),
  updateStatus: (id, status) => axiosClient.patch(`/orders/${id}/status`, { status }),
  getTables: () => axiosClient.get('/tables'),
}

export const dashboardApi = {
  getSummary: () => axiosClient.get('/dashboard/summary'),
}
