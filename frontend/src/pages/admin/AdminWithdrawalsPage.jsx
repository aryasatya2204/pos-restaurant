import { useState, useEffect, useMemo, useCallback } from 'react'
import { adminService } from '@/services/adminService'
import { formatRupiah } from '@/utils/currency'
import { ArrowUpRight, Search, CheckCircle2, XCircle, X, ShieldAlert } from 'lucide-react'
import { TableSkeletonRows } from '@/components/common/Skeleton'

export const AdminWithdrawalsPage = () => {
  const [withdrawals, setWithdrawals] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [selectedWd, setSelectedWd] = useState(null)
  const [referenceNo, setReferenceNo] = useState('')
  const [rejectNote, setRejectNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [loading, setLoading] = useState(true)
  const [feedback, setFeedback] = useState({ type: '', text: '' })

  const showToast = useCallback((type, text) => {
    setFeedback({ type, text })
    setTimeout(() => setFeedback({ type: '', text: '' }), 4000)
  }, [])

  const refreshWithdrawals = useCallback(async () => {
    const list = await adminService.getWithdrawals().catch(() => [])
    setWithdrawals(Array.isArray(list) ? list : [])
  }, [])

  useEffect(() => {
    let isMounted = true
    adminService
      .getWithdrawals()
      .catch(() => [])
      .then((list) => {
        if (isMounted) setWithdrawals(Array.isArray(list) ? list : [])
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [])

  const filteredList = useMemo(() => {
    return withdrawals.filter((wd) => {
      const q = searchQuery.toLowerCase()
      const tName = String(wd.tenant?.name || wd.tenant_name || '').toLowerCase()
      const matchSearch = !q || tName.includes(q) || String(wd.id).includes(q)
      const matchStatus = statusFilter === 'ALL' || wd.status === statusFilter
      return matchSearch && matchStatus
    })
  }, [withdrawals, searchQuery, statusFilter])

  const handleAction = async (actionType) => {
    if (!selectedWd) return

    if (actionType === 'COMPLETE' && !referenceNo.trim()) {
      showToast('error', 'Harap isi Nomor Referensi Transfer terlebih dahulu sebelum menandai selesai.')
      return
    }

    setSubmitting(true)
    try {
      if (actionType === 'APPROVE') {
        await adminService.approveWithdrawal(selectedWd.id)
        showToast('success', 'Pengajuan disetujui (APPROVED). Silakan lanjutkan transfer & isi nomor referensi.')
      } else if (actionType === 'COMPLETE') {
        await adminService.completeWithdrawal(selectedWd.id, referenceNo.trim())
        showToast('success', 'Transfer selesai (COMPLETED) & saldo tenant telah diperbarui.')
      } else if (actionType === 'REJECT') {
        await adminService.rejectWithdrawal(selectedWd.id, rejectNote.trim())
        showToast('success', 'Pengajuan pencairan telah ditolak dan saldo dikembalikan ke tenant.')
      }
      setSelectedWd(null)
      setReferenceNo('')
      setRejectNote('')
      await refreshWithdrawals()
    } catch (err) {
      const validationErrors = err.response?.data?.errors
      const firstError = validationErrors
        ? Object.values(validationErrors).flat()[0]
        : null
      showToast('error', firstError || err.response?.data?.message || 'Gagal memproses pengajuan pencairan.')
    } finally {
      setSubmitting(false)
    }
  }

  const badgeStyle = (status) => {
    const map = {
      PENDING: 'bg-amber-100 text-amber-800',
      APPROVED: 'bg-sky-100 text-sky-800',
      COMPLETED: 'bg-emerald-100 text-emerald-800',
      REJECTED: 'bg-red-100 text-red-700',
    }
    return map[status] || 'bg-slate-100 text-slate-700'
  }

  return (
    <div className="space-y-5">
      {feedback.text && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-semibold ${
            feedback.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-700'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="flex gap-4 items-start">
        {/* Tabel Utama Permintaan Pencairan */}
        <div className="flex-1 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <ArrowUpRight className="h-5 w-5 text-emerald-700" />
                <h2 className="text-lg font-bold text-slate-900">
                  Persetujuan Pencairan Dana Tenant
                </h2>
              </div>
              <p className="text-xs text-slate-500">
                Verifikasi pengajuan penarikan saldo dan konfirmasi bukti transfer bank.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama tenant..."
                  className="rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-hidden"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
              >
                <option value="ALL">Semua Status</option>
                <option value="PENDING">Pending</option>
                <option value="APPROVED">Approved</option>
                <option value="COMPLETED">Completed</option>
                <option value="REJECTED">Rejected</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-5 py-3.5 font-bold">ID</th>
                  <th className="px-5 py-3.5 font-bold">Nama Tenant</th>
                  <th className="px-5 py-3.5 font-bold text-right">Nominal Diajukan</th>
                  <th className="px-5 py-3.5 font-bold">Tanggal Pengajuan</th>
                  <th className="px-5 py-3.5 font-bold">Rekening Tujuan</th>
                  <th className="px-5 py-3.5 font-bold text-center">Status</th>
                  <th className="px-5 py-3.5 font-bold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <TableSkeletonRows rows={6} cols={7} />
                ) : filteredList.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="py-12 text-center text-slate-400">
                      Tidak ada data permintaan pencairan dana.
                    </td>
                  </tr>
                ) : (
                  filteredList.map((wd) => (
                    <tr
                      key={wd.id}
                      className={
                        selectedWd?.id === wd.id ? 'bg-emerald-50/70' : 'hover:bg-slate-50'
                      }
                    >
                      <td className="px-5 py-3.5 font-mono font-bold text-slate-600">
                        WD-{String(wd.id).padStart(4, '0')}
                      </td>
                      <td className="px-5 py-3.5 font-bold text-slate-800">
                        {wd.tenant?.name || wd.tenant_name || `Tenant #${wd.tenant_id}`}
                      </td>
                      <td className="px-5 py-3.5 text-right font-extrabold text-slate-900">
                        {formatRupiah(wd.amount)}
                      </td>
                      <td className="px-5 py-3.5 text-slate-500">
                        {wd.created_at
                          ? new Date(wd.created_at).toLocaleDateString('id-ID')
                          : '-'}
                      </td>
                      <td className="px-5 py-3.5 text-slate-700">
                        {wd.destination_info || wd.bank_account || '-'}
                      </td>
                      <td className="px-5 py-3.5 text-center">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${badgeStyle(
                            wd.status
                          )}`}
                        >
                          {wd.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedWd(wd)
                            setReferenceNo('')
                            setRejectNote('')
                          }}
                          className="rounded-lg bg-sky-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-sky-700"
                        >
                          Proses
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Side Drawer Proses Pencairan */}
        {selectedWd && (
          <aside className="w-80 shrink-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-lg space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">
                Proses WD-{String(selectedWd.id).padStart(4, '0')}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedWd(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div>
                <span className="text-slate-400 block">Mitra Tenant</span>
                <span className="font-bold text-slate-800">
                  {selectedWd.tenant?.name || selectedWd.tenant_name}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Nominal Penarikan</span>
                <span className="text-base font-extrabold text-emerald-700">
                  {formatRupiah(selectedWd.amount)}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Rekening Tujuan</span>
                <span className="font-semibold text-slate-800">
                  {selectedWd.destination_info || selectedWd.bank_account || '-'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Status Saat Ini</span>
                <span
                  className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${badgeStyle(
                    selectedWd.status
                  )}`}
                >
                  {selectedWd.status}
                </span>
              </div>
            </div>

            {/* Tahap 1: PENDING -> Setujui (Approve) atau Tolak */}
            {selectedWd.status === 'PENDING' && (
              <div className="space-y-3 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleAction('APPROVE')}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-sky-600 py-2.5 text-xs font-bold text-white hover:bg-sky-700 disabled:opacity-50"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Setujui Pengajuan (Approve)</span>
                </button>

                <div className="border-t border-slate-100 pt-3 space-y-2">
                  <input
                    type="text"
                    value={rejectNote}
                    onChange={(e) => setRejectNote(e.target.value)}
                    placeholder="Alasan penolakan (opsional)..."
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleAction('REJECT')}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-red-300 bg-red-50 py-2 text-xs font-bold text-red-700 hover:bg-red-100 disabled:opacity-50"
                  >
                    <XCircle className="h-4 w-4" />
                    <span>Tolak Permintaan</span>
                  </button>
                </div>
              </div>
            )}

            {/* Tahap 2: APPROVED -> Masukkan No. Referensi & Tandai Selesai, atau Masih Bisa Ditolak */}
            {selectedWd.status === 'APPROVED' && (
              <div className="space-y-3 border-t border-slate-100 pt-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Nomor Referensi Transfer *
                  </label>
                  <input
                    type="text"
                    required
                    value={referenceNo}
                    onChange={(e) => setReferenceNo(e.target.value)}
                    placeholder="Contoh: TRF-BCA-99281"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>

                <button
                  type="button"
                  disabled={submitting || !referenceNo.trim()}
                  onClick={() => handleAction('COMPLETE')}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-700 py-2.5 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Tandai Transfer Selesai</span>
                </button>

                <div className="border-t border-slate-100 pt-3 space-y-2">
                  <input
                    type="text"
                    value={rejectNote}
                    onChange={(e) => setRejectNote(e.target.value)}
                    placeholder="Alasan penolakan (opsional)..."
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleAction('REJECT')}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-red-300 bg-red-50 py-2 text-xs font-bold text-red-700 hover:bg-red-100 disabled:opacity-50"
                  >
                    <XCircle className="h-4 w-4" />
                    <span>Tolak Permintaan</span>
                  </button>
                </div>
              </div>
            )}

            {(selectedWd.status === 'COMPLETED' || selectedWd.status === 'REJECTED') && (
              <div className="space-y-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                {selectedWd.status === 'COMPLETED' && selectedWd.payment_reference && (
                  <p className="font-mono font-semibold text-emerald-700">
                    Ref Transfer: {selectedWd.payment_reference}
                  </p>
                )}
                {selectedWd.status === 'REJECTED' && selectedWd.rejection_reason && (
                  <p className="font-semibold text-red-600">
                    Alasan: {selectedWd.rejection_reason}
                  </p>
                )}
                <div className="flex items-center gap-2 text-slate-500">
                  <ShieldAlert className="h-4 w-4 shrink-0" />
                  <span>Pengajuan ini sudah bersifat final dan tercatat di audit log.</span>
                </div>
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  )
}