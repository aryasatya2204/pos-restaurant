import { useState, useEffect, useMemo, useCallback } from 'react'
import { adminService } from '@/services/adminService'
import { formatRupiah } from '@/utils/currency'
import { SalesTrendChart } from '@/components/tenant/SalesTrendChart'
import {
  FileSpreadsheet,
  Lock,
  CheckCircle2,
  TrendingUp,
  Store,
  Building2,
  X,
  AlertTriangle,
} from 'lucide-react'

const buildLastNDaysSeries = (transactions, days = 15) => {
  const dailyMap = new Map()
  const now = new Date()

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`
    const label = d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })
    dailyMap.set(key, { label, gross_sales: 0, tenant_share: 0 })
  }

  transactions
    .filter((t) => t.payment_status !== 'UNPAID')
    .forEach((tx) => {
      if (!tx.transaction_date) return
      const key = String(tx.transaction_date).slice(0, 10)
      if (!dailyMap.has(key)) return

      const curr = dailyMap.get(key)
      curr.gross_sales += Number(tx.total_amount || 0)
      curr.tenant_share += (tx.details || []).reduce(
        (s, item) => s + Number(item.restaurant_share_amount || 0),
        0
      )
    })

  return Array.from(dailyMap.values())
}

export const AdminReconciliationPage = () => {
  const [reconData, setReconData] = useState(null)
  const [transactions, setTransactions] = useState([])
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [isClosingModalOpen, setIsClosingModalOpen] = useState(false)
  const [closing, setClosing] = useState(false)
  const [feedback, setFeedback] = useState({ type: '', text: '' })

  const loadData = useCallback(async (dateVal) => {
    const [recon, txList] = await Promise.all([
      adminService.getReconciliation({ date: dateVal }).catch(() => null),
      adminService.getTransactions({ days: 15 }).catch(() => []),
    ])
    setReconData(recon)
    setTransactions(Array.isArray(txList) ? txList : [])
  }, [])

  useEffect(() => {
    let isMounted = true
    Promise.all([
      adminService.getReconciliation({ date: selectedDate }).catch(() => null),
      adminService.getTransactions({ days: 15 }).catch(() => []),
    ]).then(([recon, txList]) => {
      if (!isMounted) return
      setReconData(recon)
      setTransactions(Array.isArray(txList) ? txList : [])
    })

    return () => {
      isMounted = false
    }
  }, [selectedDate])

  const summary = useMemo(() => {
    const paidTx = transactions.filter((t) => t.payment_status !== 'UNPAID')
    const omsetFallback = paidTx.reduce((s, t) => s + Number(t.total_amount || 0), 0)
    let tenantFallback = 0
    let restFallback = 0
    paidTx.forEach((tx) => {
      ;(tx.details || []).forEach((d) => {
        tenantFallback += Number(d.tenant_share_amount || 0)
        restFallback += Number(d.restaurant_share_amount || 0)
      })
    })

    const totalOmset = Number(reconData?.total_omset ?? omsetFallback)
    const totalTenant = Number(reconData?.total_tenant_share ?? tenantFallback)
    const totalRestaurant = Number(reconData?.total_restaurant_revenue ?? restFallback)
    const isBalanced = Math.abs(totalOmset - (totalTenant + totalRestaurant)) < 1

    return { totalOmset, totalTenant, totalRestaurant, isBalanced }
  }, [reconData, transactions])

  // Agregasi Produk Terlaris & Terendah
  const productStats = useMemo(() => {
    const map = new Map()
    transactions
      .filter((t) => t.payment_status !== 'UNPAID')
      .forEach((tx) => {
        ;(tx.details || []).forEach((d) => {
          const name = d.product_name
          map.set(name, (map.get(name) || 0) + Number(d.quantity || 0))
        })
      })

    const sorted = Array.from(map.entries())
      .map(([name, qty]) => ({ name, qty }))
      .sort((a, b) => b.qty - a.qty)

    return {
      bestSelling: sorted.slice(0, 5),
      lowPerforming: [...sorted].reverse().slice(0, 5),
    }
  }, [transactions])

  const trendSeries = useMemo(() => buildLastNDaysSeries(transactions, 15), [transactions])

  const formattedSelectedDate = useMemo(() => {
    if (!selectedDate) return '-'
    const parsed = new Date(`${selectedDate}T00:00:00`)
    if (Number.isNaN(parsed.getTime())) return selectedDate
    return parsed.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    })
  }, [selectedDate])

  const handleConfirmClosing = async () => {
    setClosing(true)
    try {
      await adminService.triggerClosing(selectedDate)
      setIsClosingModalOpen(false)
      setFeedback({
        type: 'success',
        text: `Closing harian tanggal ${formattedSelectedDate} berhasil dieksekusi dan saldo ledger tenant telah diperbarui.`,
      })
      await loadData(selectedDate)
    } catch (err) {
      setIsClosingModalOpen(false)
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Gagal menjalankan proses closing harian.',
      })
    } finally {
      setClosing(false)
    }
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

      {/* Header & Tombol Trigger Closing */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-emerald-700" />
            <h2 className="text-lg font-bold text-slate-900">
              Rekonsiliasi Keuangan & Tutup Buku Harian
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Verifikasi kesesuaian Omset = Hak Tenant + Pendapatan Restoran sebelum posting saldo akhir.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
          />

          <button
            type="button"
            disabled={closing}
            onClick={() => setIsClosingModalOpen(true)}
            className="flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-800 disabled:opacity-50"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>{closing ? 'Memproses Closing...' : 'Tutup Buku Harian (Closing)'}</span>
          </button>
        </div>
      </div>

      {/* 3 Kartu KPI Rekonsiliasi */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <TrendingUp className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Total Omset</p>
              <p className="mt-0.5 text-xl font-extrabold text-slate-900">
                {formatRupiah(summary.totalOmset)}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-sky-100 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
              <Store className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Total Pembelian (Hak Tenant)</p>
              <p className="mt-0.5 text-xl font-extrabold text-slate-900">
                {formatRupiah(summary.totalTenant)}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-amber-100 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Total Pendapatan Restoran</p>
              <p className="mt-0.5 text-xl font-extrabold text-slate-900">
                {formatRupiah(summary.totalRestaurant)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Grafik Tren 15 Hari & Status Keseimbangan Buku */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900 mb-2">
            Tren Omset & Pendapatan (15 Hari Terakhir)
          </h3>
          <SalesTrendChart
            data={trendSeries}
            secondaryLabel="Total Pendapatan Restoran"
          />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Ringkasan Rekonsiliasi</h3>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  summary.isBalanced
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-red-100 text-red-700'
                }`}
              >
                <CheckCircle2 className="h-3 w-3" />
                {summary.isBalanced ? 'Balanced' : 'Selisih'}
              </span>
            </div>

            <div className="mt-4 rounded-xl bg-slate-50 p-4 text-xs space-y-2">
              <p className="font-bold text-slate-800">Formula Validasi Ledger:</p>
              <p className="text-slate-600 leading-relaxed">
                Omset Kotor ({formatRupiah(summary.totalOmset)}) = Hak Tenant (
                {formatRupiah(summary.totalTenant)}) + Pendapatan Restoran (
                {formatRupiah(summary.totalRestaurant)})
              </p>
            </div>
          </div>

          <p className="mt-4 text-[11px] text-slate-400">
            Catatan: Hanya transaksi berstatus LUNAS (PAID) yang dihitung dalam rekonsiliasi harian.
          </p>
        </div>
      </div>

      {/* Produk Terlaris & Produk Penjualan Terendah */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="border-b border-slate-100 px-5 py-3.5">
            <h3 className="text-sm font-bold text-slate-900">Produk Terlaris</h3>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-5 py-2.5">Rank</th>
                <th className="px-5 py-2.5">Nama Produk</th>
                <th className="px-5 py-2.5 text-right">Terjual</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {productStats.bestSelling.map((p, idx) => (
                <tr key={p.name}>
                  <td className="px-5 py-2.5 font-bold text-slate-500">{idx + 1}.</td>
                  <td className="px-5 py-2.5 font-semibold text-slate-800">{p.name}</td>
                  <td className="px-5 py-2.5 text-right font-extrabold text-emerald-700">
                    {p.qty}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="border-b border-slate-100 px-5 py-3.5">
            <h3 className="text-sm font-bold text-slate-900">Produk Penjualan Terendah</h3>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-5 py-2.5">Rank</th>
                <th className="px-5 py-2.5">Nama Produk</th>
                <th className="px-5 py-2.5 text-right">Terjual</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {productStats.lowPerforming.map((p, idx) => (
                <tr key={p.name}>
                  <td className="px-5 py-2.5 font-bold text-slate-500">{idx + 1}.</td>
                  <td className="px-5 py-2.5 font-semibold text-slate-800">{p.name}</td>
                  <td className="px-5 py-2.5 text-right font-bold text-slate-700">{p.qty}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Konfirmasi Tutup Buku Harian */}
      {isClosingModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="closing-modal-title"
        >
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-6 py-4">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                  <Lock className="h-4 w-4" />
                </div>
                <h3 id="closing-modal-title" className="text-sm font-bold text-slate-900">
                  Konfirmasi Tutup Buku Harian
                </h3>
              </div>

              <button
                type="button"
                disabled={closing}
                onClick={() => setIsClosingModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-6 text-xs">
              <p className="leading-relaxed text-slate-600">
                Anda akan menutup buku harian hingga tanggal{' '}
                <span className="font-bold text-slate-900">{formattedSelectedDate}</span>. Saldo
                pendapatan bersih berstatus <span className="font-semibold">OPEN</span> akan
                diposting ke saldo tersedia masing-masing tenant.
              </p>

              <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Tanggal Acuan</span>
                  <span className="font-bold text-slate-800">{formattedSelectedDate}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Total Omset</span>
                  <span className="font-bold text-slate-900">
                    {formatRupiah(summary.totalOmset)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Hak Tenant (Posting Saldo)</span>
                  <span className="font-extrabold text-emerald-700">
                    {formatRupiah(summary.totalTenant)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-slate-200 pt-2">
                  <span className="text-slate-500">Status Rekonsiliasi</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      summary.isBalanced
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {summary.isBalanced ? 'Balanced' : 'Selisih'}
                  </span>
                </div>
              </div>

              {!summary.isBalanced && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-800">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <span>
                    Terdapat selisih perhitungan antara total omset dan pembagian hasil. Pastikan
                    data transaksi sudah sesuai sebelum melanjutkan.
                  </span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={closing}
                  onClick={() => setIsClosingModalOpen(false)}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={closing}
                  onClick={handleConfirmClosing}
                  className="flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-800 disabled:opacity-50"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>{closing ? 'Memproses Closing...' : 'Ya, Eksekusi Closing'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}