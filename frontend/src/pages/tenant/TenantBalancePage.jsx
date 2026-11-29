import { useState, useEffect, useCallback } from 'react'
import { tenantService } from '@/services/tenantService'
import { formatRupiah } from '@/utils/currency'
import { WithdrawalModal } from '@/components/tenant/WithdrawalModal'
import { TableSkeletonRows } from '@/components/common/Skeleton'
import { Wallet, ArrowUpRight, History } from 'lucide-react'

export const TenantBalancePage = () => {
  const [balanceData, setBalanceData] = useState(null)
  const [withdrawals, setWithdrawals] = useState([])
  const [ledgers, setLedgers] = useState([])
  const [activeTab, setActiveTab] = useState('WITHDRAWALS') // WITHDRAWALS | LEDGERS
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState({ type: '', text: '' })
  const [loading, setLoading] = useState(true)

  const refreshAll = useCallback(async () => {
    const [bal, wdList, ledgerList] = await Promise.all([
      tenantService.getBalance(),
      tenantService.getWithdrawals(),
      tenantService.getLedgers(),
    ])
    setBalanceData(bal)
    setWithdrawals(Array.isArray(wdList) ? wdList : [])
    setLedgers(Array.isArray(ledgerList) ? ledgerList : [])
  }, [])

  useEffect(() => {
    let isMounted = true
    Promise.all([
      tenantService.getBalance(),
      tenantService.getWithdrawals(),
      tenantService.getLedgers(),
    ])
      .then(([bal, wdList, ledgerList]) => {
        if (!isMounted) return
        setBalanceData(bal)
        setWithdrawals(Array.isArray(wdList) ? wdList : [])
        setLedgers(Array.isArray(ledgerList) ? ledgerList : [])
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [])

  const availableBalance = Number(
    balanceData?.available_balance ?? balanceData?.balance ?? 0
  )
  const heldBalance = Number(balanceData?.held_balance ?? 0)

  const handleRequestWithdrawal = async (payload) => {
    setSubmitting(true)
    setFeedback({ type: '', text: '' })
    try {
      await tenantService.requestWithdrawal(payload)
      setIsModalOpen(false)
      setFeedback({
        type: 'success',
        text: 'Pengajuan pencairan berhasil dikirim dan sedang menunggu persetujuan Admin.',
      })
      await refreshAll()
    } catch (err) {
      const validationErrors = err.response?.data?.errors
      const firstError = validationErrors
        ? Object.values(validationErrors).flat()[0]
        : null
      setFeedback({
        type: 'error',
        text:
          firstError ||
          err.response?.data?.message ||
          'Gagal mengirim pengajuan pencairan dana.',
      })
      setIsModalOpen(false)
    } finally {
      setSubmitting(false)
    }
  }

  const statusBadge = (status) => {
    const map = {
      COMPLETED: 'bg-emerald-100 text-emerald-800',
      APPROVED: 'bg-sky-100 text-sky-800',
      PENDING: 'bg-amber-100 text-amber-800',
      REJECTED: 'bg-red-100 text-red-800',
    }
    return map[status] || 'bg-slate-100 text-slate-700'
  }

  return (
    <div className="space-y-6">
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

      {/* Banner Saldo Tersedia */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:flex-row sm:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
            <Wallet className="h-4 w-4 text-emerald-700" />
            Saldo Tersedia (Available Balance)
          </span>
          {loading ? (
            <div className="mt-2 h-9 w-48 animate-pulse rounded-lg bg-slate-200" />
          ) : (
            <p className="mt-2 text-3xl font-extrabold text-slate-900">
              {formatRupiah(availableBalance)}
            </p>
          )}
          <p className="mt-1 text-xs text-slate-500">
            Saldo bersih dari transaksi yang telah ditutup (closing) dan siap dicairkan.
            {heldBalance > 0 && (
              <span className="ml-2 font-semibold text-amber-700">
                (Sedang diproses/ditahan: {formatRupiah(heldBalance)})
              </span>
            )}
          </p>
        </div>

        <button
          type="button"
          disabled={loading || availableBalance < 10000}
          onClick={() => setIsModalOpen(true)}
          className="flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-40"
        >
          <ArrowUpRight className="h-4 w-4" />
          <span>Ajukan Pencairan</span>
        </button>
      </div>

      {/* Tabel Riwayat Pencairan & Mutasi Ledger */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center gap-2 border-b border-slate-100 px-5 pt-3">
          <button
            type="button"
            onClick={() => setActiveTab('WITHDRAWALS')}
            className={`flex items-center gap-1.5 border-b-2 px-4 py-3 text-xs font-bold ${
              activeTab === 'WITHDRAWALS'
                ? 'border-emerald-700 text-emerald-800'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <ArrowUpRight className="h-4 w-4" />
            <span>Riwayat Pencairan</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('LEDGERS')}
            className={`flex items-center gap-1.5 border-b-2 px-4 py-3 text-xs font-bold ${
              activeTab === 'LEDGERS'
                ? 'border-emerald-700 text-emerald-800'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <History className="h-4 w-4" />
            <span>Mutasi Saldo (Ledger)</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          {activeTab === 'WITHDRAWALS' ? (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-5 py-3.5 font-bold">Tanggal Pengajuan</th>
                  <th className="px-5 py-3.5 font-bold">Rekening Tujuan</th>
                  <th className="px-5 py-3.5 font-bold text-right">Nominal</th>
                  <th className="px-5 py-3.5 font-bold text-center">Status</th>
                  <th className="px-5 py-3.5 font-bold">Keterangan / Bukti Transfer</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <TableSkeletonRows rows={5} cols={5} />
                ) : withdrawals.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="py-12 text-center text-slate-400">
                      Belum ada riwayat pengajuan pencairan.
                    </td>
                  </tr>
                ) : (
                  withdrawals.map((wd) => {
                    const rejectedReason =
                      wd.rejection_reason ||
                      wd.approvals?.find((a) => a.decision === 'REJECTED')?.reason
                    return (
                      <tr key={wd.id} className="hover:bg-slate-50">
                        <td className="px-5 py-3.5 text-slate-600">
                          {wd.created_at
                            ? new Date(wd.created_at).toLocaleString('id-ID')
                            : '-'}
                        </td>
                        <td className="px-5 py-3.5 font-semibold text-slate-800">
                          {wd.destination_info || wd.bank_account || '-'}
                        </td>
                        <td className="px-5 py-3.5 text-right font-bold text-slate-900">
                          {formatRupiah(wd.amount)}
                        </td>
                        <td className="px-5 py-3.5 text-center">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${statusBadge(
                              wd.status
                            )}`}
                          >
                            {wd.status}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-slate-600">
                          {wd.status === 'COMPLETED' && (
                            <span className="font-mono text-[11px] font-semibold text-emerald-700">
                              Ref Transfer: {wd.payment_reference || '-'}
                            </span>
                          )}
                          {wd.status === 'REJECTED' && (
                            <span className="text-[11px] font-semibold text-red-600">
                              Alasan: {rejectedReason || 'Ditolak oleh Admin'}
                            </span>
                          )}
                          {wd.status === 'APPROVED' && (
                            <span className="text-[11px] text-sky-700">
                              Disetujui, menunggu transfer Admin
                            </span>
                          )}
                          {wd.status === 'PENDING' && (
                            <span className="text-[11px] text-slate-400">
                              Menunggu verifikasi Admin
                            </span>
                          )}
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-5 py-3.5 font-bold">Waktu</th>
                  <th className="px-5 py-3.5 font-bold">Keterangan / Tipe</th>
                  <th className="px-5 py-3.5 font-bold text-right">Nominal</th>
                  <th className="px-5 py-3.5 font-bold text-right">Saldo Akhir</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <TableSkeletonRows rows={5} cols={4} />
                ) : ledgers.length === 0 ? (
                  <tr>
                    <td colSpan="4" className="py-12 text-center text-slate-400">
                      Belum ada catatan mutasi saldo.
                    </td>
                  </tr>
                ) : (
                  ledgers.map((lg) => (
                    <tr key={lg.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3.5 text-slate-600">
                        {lg.created_at
                          ? new Date(lg.created_at).toLocaleString('id-ID')
                          : '-'}
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-slate-800">
                        {lg.description || lg.entry_type || lg.type}
                      </td>
                      <td
                        className={`px-5 py-3.5 text-right font-bold ${
                          Number(lg.amount) >= 0 ? 'text-emerald-700' : 'text-red-600'
                        }`}
                      >
                        {formatRupiah(lg.amount)}
                      </td>
                      <td className="px-5 py-3.5 text-right font-semibold text-slate-700">
                        {formatRupiah(lg.balance_after)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <WithdrawalModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleRequestWithdrawal}
        availableBalance={availableBalance}
        submitting={submitting}
      />
    </div>
  )
}