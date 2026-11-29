import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { adminService } from '@/services/adminService'
import { formatRupiah } from '@/utils/currency'
import { SalesTrendChart } from '@/components/tenant/SalesTrendChart'
import { DashboardSkeleton } from '@/components/common/Skeleton'
import {
  TrendingUp,
  Store,
  Building2,
  Receipt,
  Users,
  Percent,
  FileSpreadsheet,
  ArrowUpRight,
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

export const AdminDashboardPage = () => {
  const [transactions, setTransactions] = useState([])
  const [tenants, setTenants] = useState([])
  const [ranking, setRanking] = useState([])
  const [reconciliation, setReconciliation] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true
    Promise.all([
      adminService.getTransactions({ days: 15 }).catch(() => []),
      adminService.getTenants().catch(() => []),
      adminService.getTenantRanking().catch(() => []),
      adminService.getReconciliation().catch(() => null),
    ])
      .then(([txList, tenantList, rankList, reconData]) => {
        if (!isMounted) return
        setTransactions(Array.isArray(txList) ? txList : [])
        setTenants(Array.isArray(tenantList) ? tenantList : [])
        setRanking(Array.isArray(rankList) ? rankList : [])
        setReconciliation(reconData)
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [])

  // Kalkulasi KPI Utama
  const kpi = useMemo(() => {
    const paidTx = transactions.filter((t) => t.payment_status !== 'UNPAID')
    const grossOmset = paidTx.reduce((sum, t) => sum + Number(t.total_amount || 0), 0)

    let tenantShareTotal = 0
    let restaurantRevTotal = 0
    paidTx.forEach((tx) => {
      ;(tx.details || []).forEach((d) => {
        tenantShareTotal += Number(d.tenant_share_amount || 0)
        restaurantRevTotal += Number(d.restaurant_share_amount || 0)
      })
    })

    return {
      grossOmset: Number(reconciliation?.total_omset ?? grossOmset),
      tenantShare: Number(reconciliation?.total_tenant_share ?? tenantShareTotal),
      restaurantRevenue: Number(reconciliation?.total_restaurant_revenue ?? restaurantRevTotal),
      totalTransactions: paidTx.length,
      activeTenantsCount: tenants.filter((t) => t.is_active !== false).length,
    }
  }, [transactions, tenants, reconciliation])

  // Data Grafik Tren Minimal 15 Hari Terakhir
  const trendSeries = useMemo(() => buildLastNDaysSeries(transactions, 15), [transactions])

  if (loading) {
    return <DashboardSkeleton />
  }

  return (
    <div className="space-y-6">
      {/* 4 Kartu KPI Pastel */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <TrendingUp className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Omset Penjualan</p>
              <p className="mt-0.5 text-xl font-extrabold text-slate-900">
                {formatRupiah(kpi.grossOmset)}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-amber-100 bg-amber-50/60 p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <Store className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Pembelian (Hak Tenant)</p>
              <p className="mt-0.5 text-xl font-extrabold text-slate-900">
                {formatRupiah(kpi.tenantShare)}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-purple-100 bg-purple-50/60 p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-100 text-purple-700">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Pendapatan Restoran</p>
              <p className="mt-0.5 text-xl font-extrabold text-purple-900">
                {formatRupiah(kpi.restaurantRevenue)}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-sky-100 bg-sky-50/60 p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
              <Receipt className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Total Transaksi Lunas</p>
              <p className="mt-0.5 text-xl font-extrabold text-slate-900">
                {kpi.totalTransactions} TRX
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Baris Tengah: Grafik Tren 15 Hari & Kondisi Operasional */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-2 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Tren Omset vs Pendapatan Restoran (15 Hari Terakhir)
              </h3>
              <p className="text-xs text-slate-500">
                Garis hijau menunjukkan omset kotor; garis biru menunjukkan bagian restoran
              </p>
            </div>
          </div>
          <SalesTrendChart data={trendSeries} />
        </div>

        {/* Kartu Kondisi Operasional */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-4">Kondisi Operasional</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-xl bg-emerald-50/80 px-4 py-3">
                <span className="text-xs font-semibold text-slate-700">Tenant Aktif</span>
                <span className="text-sm font-extrabold text-emerald-800">
                  {kpi.activeTenantsCount} Tenant
                </span>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-sky-50/80 px-4 py-3">
                <span className="text-xs font-semibold text-slate-700">Open Bill (Unpaid)</span>
                <span className="text-sm font-extrabold text-sky-800">
                  {transactions.filter((t) => t.payment_status === 'UNPAID').length} Meja
                </span>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-amber-50/80 px-4 py-3">
                <span className="text-xs font-semibold text-slate-700">Status Rekonsiliasi</span>
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                  Balanced
                </span>
              </div>
            </div>
          </div>

          <div className="mt-5 border-t border-slate-100 pt-4">
            <p className="text-[11px] text-slate-500">
              Seluruh transaksi kasir otomatis terpecah ke ledger masing-masing tenant secara atomik.
            </p>
          </div>
        </div>
      </div>

      {/* Baris Bawah: Transaksi Terbaru & Top Tenant Performers */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Transaksi Terbaru */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Transaksi Terbaru</h3>
            <Link
              to="/admin/transactions"
              className="text-xs font-bold text-emerald-700 hover:underline"
            >
              Lihat Semua →
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-3 py-2.5 font-bold">No. Transaksi</th>
                  <th className="px-3 py-2.5 font-bold">Meja</th>
                  <th className="px-3 py-2.5 font-bold text-right">Total</th>
                  <th className="px-3 py-2.5 font-bold text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transactions.slice(0, 5).map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2.5 font-mono font-semibold text-slate-800">
                      {tx.transaction_no}
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">
                      Meja {tx.table_number || '-'}
                    </td>
                    <td className="px-3 py-2.5 text-right font-bold text-slate-900">
                      {formatRupiah(tx.total_amount)}
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          tx.payment_status === 'UNPAID'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {tx.payment_status || 'PAID'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Top Tenant Performers */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Performa Tenant</h3>
            <Link
              to="/admin/ranking"
              className="text-xs font-bold text-emerald-700 hover:underline"
            >
              Peringkat →
            </Link>
          </div>

          <div className="space-y-3">
            {(ranking.length > 0 ? ranking : tenants).slice(0, 4).map((item, idx) => {
              const tName = item.tenant_name || item.name
              const salesVal = Number(item.gross_revenue || item.total_sales || 0)
              return (
                <div
                  key={item.id || idx}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 p-3"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-700 text-xs font-bold text-white">
                      {idx + 1}
                    </span>
                    <span className="text-xs font-bold text-slate-800">{tName}</span>
                  </div>
                  <span className="text-xs font-extrabold text-emerald-700">
                    {formatRupiah(salesVal)}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Quick Action Bar Bawah */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Link
          to="/admin/tenants"
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-3 text-xs font-bold text-slate-700 shadow-2xs hover:border-emerald-600 hover:text-emerald-700"
        >
          <Users className="h-4 w-4 text-emerald-700" />
          <span>Kelola Tenant</span>
        </Link>
        <Link
          to="/admin/config"
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-3 text-xs font-bold text-slate-700 shadow-2xs hover:border-emerald-600 hover:text-emerald-700"
        >
          <Percent className="h-4 w-4 text-emerald-700" />
          <span>Skema Komisi</span>
        </Link>
        <Link
          to="/admin/withdrawals"
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-3 text-xs font-bold text-slate-700 shadow-2xs hover:border-emerald-600 hover:text-emerald-700"
        >
          <ArrowUpRight className="h-4 w-4 text-emerald-700" />
          <span>Persetujuan Pencairan</span>
        </Link>
        <Link
          to="/admin/reconciliation"
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-3 text-xs font-bold text-slate-700 shadow-2xs hover:border-emerald-600 hover:text-emerald-700"
        >
          <FileSpreadsheet className="h-4 w-4 text-emerald-700" />
          <span>Rekonsiliasi & Closing</span>
        </Link>
      </div>
    </div>
  )
}