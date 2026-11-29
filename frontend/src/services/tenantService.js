import api from './api'

export const tenantService = {
  // Pesanan Masuk & Pengantaran
  getOrders: async (params = {}) => {
    const response = await api.get('/tenant/orders', { params })
    return response.data.data || response.data
  },

  markOrderDelivered: async (detailId) => {
    const response = await api.patch(`/tenant/order-details/${detailId}/deliver`)
    return response.data.data || response.data
  },

  // Performa & Analitik
  getPerformance: async (params = {}) => {
    const response = await api.get('/tenant/performance', { params })
    return response.data.data || response.data
  },

  // Manajemen Produk
  getProducts: async () => {
    const response = await api.get('/tenant/products')
    return response.data.data || response.data
  },

  createProduct: async (payload) => {
    const response = await api.post('/tenant/products', payload)
    return response.data.data || response.data
  },

  updateProduct: async (id, payload) => {
    const response = await api.put(`/tenant/products/${id}`, payload)
    return response.data.data || response.data
  },

  deleteProduct: async (id) => {
    const response = await api.delete(`/tenant/products/${id}`)
    return response.data.data || response.data
  },

  // Saldo, Ledger & Pencairan
  getBalance: async () => {
    const response = await api.get('/tenant/balance')
    return response.data.data || response.data
  },

  getLedgers: async () => {
    const response = await api.get('/tenant/ledgers')
    return response.data.data || response.data
  },

  getWithdrawals: async () => {
    const response = await api.get('/tenant/withdrawals')
    return response.data.data || response.data
  },

  requestWithdrawal: async (payload) => {
    const response = await api.post('/tenant/withdrawals', payload)
    return response.data.data || response.data
  },
}