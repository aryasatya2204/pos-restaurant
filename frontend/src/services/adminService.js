import api from './api'

export const adminService = {
  // Transaksi Global
  getTransactions: async (params = {}) => {
    const response = await api.get('/transactions', { params })
    return response.data.data || response.data
  },

  getTransactionById: async (id) => {
    const response = await api.get(`/transactions/${id}`)
    return response.data.data || response.data
  },

  // Manajemen Tenant
  getTenants: async () => {
    const response = await api.get('/admin/tenants')
    return response.data.data || response.data
  },

  createTenant: async (payload) => {
    const response = await api.post('/admin/tenants', payload)
    return response.data.data || response.data
  },

  updateTenant: async (id, payload) => {
    const response = await api.put(`/admin/tenants/${id}`, payload)
    return response.data.data || response.data
  },

  // Skema Komisi
  getCommissionSchemes: async () => {
    const response = await api.get('/admin/commission-schemes')
    return response.data.data || response.data
  },

  createCommissionScheme: async (payload) => {
    const response = await api.post('/admin/commission-schemes', payload)
    return response.data.data || response.data
  },

  // Aturan Potongan Operasional
  getDeductionRules: async () => {
    const res = await api.get('/admin/deduction-rules')
    return res.data?.data ?? res.data
  },
  createDeductionRule: async (payload) => {
    const res = await api.post('/admin/deduction-rules', payload)
    return res.data?.data ?? res.data
  },
  updateDeductionRule: async (id, payload) => {
    const res = await api.put(`/admin/deduction-rules/${id}`, payload)
    return res.data?.data ?? res.data
  },

  // Target & Peringkat Tenant (Digunakan di F4-A Dashboard & F4-B)
  getTenantTargets: async () => {
    const response = await api.get('/admin/tenant-targets')
    return response.data.data || response.data
  },

  createTenantTarget: async (payload) => {
    const response = await api.post('/admin/tenant-targets', payload)
    return response.data.data || response.data
  },

  getTenantRanking: async () => {
    const response = await api.get('/admin/tenant-ranking')
    return response.data.data || response.data
  },

  // Persetujuan Pencairan (Digunakan di F4-B)
  getWithdrawals: async () => {
    const response = await api.get('/admin/withdrawals')
    return response.data.data || response.data
  },

  approveWithdrawal: async (id) => {
    const response = await api.put(`/admin/withdrawals/${id}/approve`)
    return response.data.data || response.data
  },

  rejectWithdrawal: async (id, note = '') => {
    const response = await api.put(`/admin/withdrawals/${id}/reject`, { note })
    return response.data.data || response.data
  },

  completeWithdrawal: async (id, referenceNo = '') => {
    const response = await api.put(`/admin/withdrawals/${id}/complete`, {
      reference_no: referenceNo,
    })
    return response.data.data || response.data
  },

  // Rekonsiliasi & Closing Harian (Digunakan di F4-A Dashboard & F4-B)
  getReconciliation: async (params = {}) => {
    const response = await api.get('/admin/reconciliation', { params })
    return response.data.data || response.data
  },

  triggerClosing: async (date = null) => {
    const response = await api.post('/admin/trigger-closing', date ? { date } : {})
    return response.data.data || response.data
  },

  // Audit Log Sistem (Digunakan di F4-B)
  getAuditLogs: async (params = {}) => {
    const response = await api.get('/admin/audit-logs', { params })
    return response.data.data || response.data
  },
}