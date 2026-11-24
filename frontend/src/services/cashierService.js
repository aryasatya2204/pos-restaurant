import api from './api'

export const cashierService = {
  getProducts: async () => {
    const response = await api.get('/products')
    return response.data.data || response.data
  },

  getUnpaidTransactions: async () => {
    const response = await api.get('/transactions/unpaid')
    return response.data.data || response.data
  },

  createTransaction: async (payload) => {
    const response = await api.post('/transactions', payload)
    return response.data.data || response.data
  },

  appendItemsToTransaction: async (transactionId, items) => {
    const response = await api.post(`/transactions/${transactionId}/items`, { items })
    return response.data.data || response.data
  },

  payUnpaidTransaction: async (transactionId, paymentPayload) => {
    const response = await api.post(`/transactions/${transactionId}/pay`, paymentPayload)
    return response.data.data || response.data
  },
}