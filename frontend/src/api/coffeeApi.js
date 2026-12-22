import axiosClient from './axiosClient'

export const authApi = {
  login: (payload) => axiosClient.post('/auth/login', payload),
  register: (payload) => axiosClient.post('/auth/register', payload),
  me: () => axiosClient.get('/auth/me'),
}

export const menuApi = {
  // Categories
  getCategories: (params = {}) => axiosClient.get('/menu/categories', { params }),
  createCategory: (payload) => axiosClient.post('/menu/categories', payload),
  updateCategory: (id, payload) => axiosClient.put(`/menu/categories/${id}`, payload),
  deleteCategory: (id) => axiosClient.delete(`/menu/categories/${id}`),

  // Products
  getProducts: (paramsOrCategoryId = {}) => {
    const params =
      typeof paramsOrCategoryId === 'string'
        ? { categoryId: paramsOrCategoryId }
        : paramsOrCategoryId || {}
    const cleaned = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
    )
    return axiosClient.get('/menu/products', { params: cleaned })
  },
  getProduct: (id) => axiosClient.get(`/menu/products/${id}`),
  createProduct: (payload) => axiosClient.post('/menu/products', payload),
  updateProduct: (id, payload) => axiosClient.put(`/menu/products/${id}`, payload),
  updateProductAvailability: (id, isAvailable) =>
    axiosClient.patch(`/menu/products/${id}/availability`, { isAvailable }),
  deleteProduct: (id) => axiosClient.delete(`/menu/products/${id}`),

  // Toppings
  getToppings: (params = {}) => axiosClient.get('/menu/toppings', { params }),
  createTopping: (payload) => axiosClient.post('/menu/toppings', payload),
  updateTopping: (id, payload) => axiosClient.put(`/menu/toppings/${id}`, payload),
  deleteTopping: (id) => axiosClient.delete(`/menu/toppings/${id}`),

  // Image Upload
  uploadImage: (file) => {
    const formData = new FormData()
    formData.append('file', file)
    return axiosClient.post('/menu/upload-image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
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
