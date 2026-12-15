import axiosClient from './axiosClient'

export const authApi = {
  login: (payload) => axiosClient.post('/auth/login', payload),
  register: (payload) => axiosClient.post('/auth/register', payload),
  me: () => axiosClient.get('/auth/me'),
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
