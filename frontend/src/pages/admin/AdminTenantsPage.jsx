import { useState, useEffect, useMemo, useCallback } from 'react'
import { adminService } from '@/services/adminService'
import { TenantFormModal } from '@/components/admin/TenantFormModal'
import { Plus, Search, Edit2, Store } from 'lucide-react'
import { TableSkeletonRows } from '@/components/common/Skeleton'

export const AdminTenantsPage = () => {
  const [tenants, setTenants] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingTenant, setEditingTenant] = useState(null)
  const [modalError, setModalError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [loading, setLoading] = useState(true)

  const refreshTenants = useCallback(async () => {
    const list = await adminService.getTenants()
    setTenants(Array.isArray(list) ? list : [])
  }, [])

  useEffect(() => {
    let isMounted = true
    adminService
      .getTenants()
      .then((list) => {
        if (isMounted) setTenants(Array.isArray(list) ? list : [])
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })
    return () => {
      isMounted = false
    }
  }, [])

  const filteredTenants = useMemo(() => {
    if (!searchQuery) return tenants
    const q = searchQuery.toLowerCase()
    return tenants.filter(
      (t) =>
        String(t.name || '').toLowerCase().includes(q) ||
        String(t.email || t.user?.email || '').toLowerCase().includes(q)
    )
  }, [tenants, searchQuery])

  const handleSaveTenant = async (payload) => {
    setSubmitting(true)
    setModalError('')
    try {
      if (editingTenant) {
        await adminService.updateTenant(editingTenant.id, payload)
      } else {
        await adminService.createTenant(payload)
      }
      setModalOpen(false)
      setEditingTenant(null)
      await refreshTenants()
    } catch (err) {
      const apiErrors = err.response?.data?.errors
      const msg = apiErrors
        ? Object.values(apiErrors).flat().join(' ')
        : err.response?.data?.message || 'Gagal menyimpan data tenant.'
      setModalError(msg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Manajemen Mitra Tenant</h2>
          <p className="text-xs text-slate-500">
            Kelola profil gerai mitra, akun login tenant, dan status operasional.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama atau email tenant..."
              className="rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-hidden"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingTenant(null)
              setModalError('')
              setModalOpen(true)
            }}
            className="flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-800"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Tenant</span>
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <tr>
                <th className="px-5 py-3.5 font-bold">ID</th>
                <th className="px-5 py-3.5 font-bold">Nama Tenant</th>
                <th className="px-5 py-3.5 font-bold">Email Login</th>
                <th className="px-5 py-3.5 font-bold text-center">Status</th>
                <th className="px-5 py-3.5 font-bold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <TableSkeletonRows rows={6} cols={5} />
              ) : filteredTenants.length === 0 ? (
                <tr>
                  <td colSpan="5" className="py-12 text-center text-slate-400">
                    Belum ada mitra tenant terdaftar.
                  </td>
                </tr>
              ) : (
                filteredTenants.map((tenant) => (
                  <tr key={tenant.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5 font-mono font-semibold text-slate-500">
                      #{tenant.id}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800 font-bold">
                          <Store className="h-4 w-4" />
                        </div>
                        <span className="font-bold text-slate-800">{tenant.name}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {tenant.email || tenant.user?.email || '-'}
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          tenant.is_active !== false
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {tenant.is_active !== false ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTenant(tenant)
                          setModalError('')
                          setModalOpen(true)
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <TenantFormModal
        key={editingTenant ? editingTenant.id : 'new-tenant'}
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false)
          setEditingTenant(null)
          setModalError('')
        }}
        onSubmit={handleSaveTenant}
        initialData={editingTenant}
        submitting={submitting}
        errorMessage={modalError}
      />
    </div>
  )
}