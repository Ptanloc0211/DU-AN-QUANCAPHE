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
  getOrders: (params = {}) => {
    const query = typeof params === 'string' || typeof params === 'number' ? { status: params } : params
    const cleanParams = Object.fromEntries(
      Object.entries(query).filter(([, v]) => v !== undefined && v !== null && v !== '')
    )
    return axiosClient.get('/orders', { params: cleanParams })
  },
  updateStatus: (id, status) => axiosClient.patch(`/orders/${id}/status`, { status }),
  confirmPayment: (id) => axiosClient.post(`/orders/${id}/confirm-payment`),
  getTables: () => axiosClient.get('/tables'),
}

export const tableApi = {
  getTables: () => axiosClient.get('/tables'),
  createTable: (payload) => axiosClient.post('/tables', payload),
  updateTable: (id, payload) => axiosClient.put(`/tables/${id}`, payload),
  updateTableStatus: (id, status) => axiosClient.patch(`/tables/${id}/status`, { status }),
  deleteTable: (id) => axiosClient.delete(`/tables/${id}`),
}

export const dashboardApi = {
  getSummary: () => axiosClient.get('/dashboard/summary'),
  getRevenue: (days = 7) => axiosClient.get('/dashboard/revenue', { params: { days } }),
  getTopProducts: (top = 5) => axiosClient.get('/dashboard/top-products', { params: { top } }),
}
