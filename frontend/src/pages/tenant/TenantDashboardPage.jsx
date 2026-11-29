import { useState, useEffect, useMemo } from 'react'
import { tenantService } from '@/services/tenantService'
import { formatRupiah } from '@/utils/currency'
import { SalesTrendChart } from '@/components/tenant/SalesTrendChart'
import { DashboardSkeleton } from '@/components/common/Skeleton'
import {
  ShoppingBag,
  Receipt,
  Wallet,
  Percent,
  Sparkles,
  Target,
  Award,
  Search,
  CalendarRange,
} from 'lucide-react'

const PERIOD_FILTERS = [
  { id: 'TODAY', label: 'Hari Ini' },
  { id: 'THIS_MONTH', label: 'Bulan Ini' },
  { id: 'THREE_MONTHS', label: '3 Bulan' },
  { id: 'ALL_TIME', label: 'Sepanjang Masa' },
]

const CHART_DAY_OPTIONS = [
  { days: 7, label: '7 Hari' },
  { days: 15, label: '15 Hari' },
  { days: 30, label: '30 Hari' },
]

const TARGET_PERIOD_LABELS = {
  DAILY: 'Target Harian',
  WEEKLY: 'Target Mingguan',
  MONTHLY: 'Target Bulanan',
  CUSTOM: 'Target Periode',
}

const buildTenantDailySeries = (orders, days = 15) => {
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

  orders
    .filter((o) => o.transaction?.payment_status !== 'UNPAID')
    .forEach((item) => {
      const rawDate = item.transaction?.transaction_date || item.created_at
      if (!rawDate) return
      const d = new Date(rawDate)
      if (Number.isNaN(d.getTime())) return

      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`
      if (!dailyMap.has(key)) return

      const curr = dailyMap.get(key)
      curr.gross_sales += Number(item.subtotal || 0)
      curr.tenant_share += Number(item.tenant_share_amount || 0)
    })

  return Array.from(dailyMap.values())
}

export const TenantDashboardPage = () => {
  const [perfData, setPerfData] = useState(null)
  const [orders, setOrders] = useState([])
  const [periodFilter, setPeriodFilter] = useState('ALL_TIME') // TODAY | THIS_MONTH | THREE_MONTHS | ALL_TIME
  const [chartDays, setChartDays] = useState(15) // 7 | 15 | 30
  const [activeTab, setActiveTab] = useState('TREND') // TREND | DETAIL | BEST_SELLER
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true
    Promise.all([tenantService.getPerformance(), tenantService.getOrders({ days: 30 })])
      .then(([perf, orderList]) => {
        if (!isMounted) return
        setPerfData(perf)
        setOrders(Array.isArray(orderList) ? orderList : [])
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [])

  // Filter daftar pesanan yang sudah lunas sesuai rentang waktu KPI terpilih
  const filteredPaidOrders = useMemo(() => {
    const paid = orders.filter((o) => o.transaction?.payment_status !== 'UNPAID')
    const now = new Date()

    return paid.filter((item) => {
      if (periodFilter === 'ALL_TIME') return true
      if (!item.created_at) return false

      const itemDate = new Date(item.created_at)

      if (periodFilter === 'TODAY') {
        return (
          itemDate.getFullYear() === now.getFullYear() &&
          itemDate.getMonth() === now.getMonth() &&
          itemDate.getDate() === now.getDate()
        )
      }

      if (periodFilter === 'THIS_MONTH') {
        return (
          itemDate.getFullYear() === now.getFullYear() &&
          itemDate.getMonth() === now.getMonth()
        )
      }

      if (periodFilter === 'THREE_MONTHS') {
        const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 2, 1)
        return itemDate >= threeMonthsAgo
      }

      return true
    })
  }, [orders, periodFilter])

  // Kalkulasi metrik KPI berdasarkan periode filter & evaluasi target aktif dari backend
  const metrics = useMemo(() => {
    const grossFromOrders = filteredPaidOrders.reduce((s, o) => s + Number(o.subtotal || 0), 0)
    const shareFromOrders = filteredPaidOrders.reduce(
      (s, o) => s + Number(o.tenant_share_amount || 0),
      0
    )
    const totalQty = filteredPaidOrders.reduce((s, o) => s + Number(o.quantity || 0), 0)

    const isToday = periodFilter === 'TODAY'
    const totalSales = isToday
      ? Number(perfData?.gross_revenue ?? grossFromOrders)
      : grossFromOrders
    const totalEarnings = isToday
      ? Number(perfData?.net_tenant_income ?? perfData?.total_purchase ?? shareFromOrders)
      : shareFromOrders
    const totalItemsSold = isToday
      ? Number(perfData?.items_sold ?? totalQty)
      : totalQty

    const shareRate =
      perfData?.share_rate !== undefined
        ? Math.round(Number(perfData.share_rate) * 100)
        : totalSales > 0
        ? Math.round((totalEarnings / totalSales) * 100)
        : 70

    const targetPeriodType = perfData?.period_type || 'DAILY'
    const targetTitle = TARGET_PERIOD_LABELS[targetPeriodType] || 'Target Penjualan'
    const targetRealization = Number(
      perfData?.target_realization ?? perfData?.total_purchase ?? 0
    )
    const targetAmount = Number(perfData?.target_amount || 0)
    const targetProgress =
      targetAmount > 0
        ? perfData?.achievement_percentage !== undefined
          ? Math.min(100, Math.round(Number(perfData.achievement_percentage)))
          : Math.min(100, Math.round((targetRealization / targetAmount) * 100))
        : null

    const labelMap = {
      GREEN: 'Tercapai',
      YELLOW: 'Mendekati Target',
      RED: 'Di Bawah Target',
      NONE: 'Belum Ada Target',
    }
    const rawLabel = perfData?.performance_label || perfData?.target_status || 'NONE'

    return {
      totalSales,
      totalTransactions: isToday
        ? Number(perfData?.transaction_count ?? filteredPaidOrders.length)
        : filteredPaidOrders.length,
      totalItemsSold,
      totalEarnings,
      targetTitle,
      targetRealization,
      shareRate,
      targetAmount,
      targetProgress,
      targetStatus: labelMap[rawLabel] || rawLabel,
    }
  }, [perfData, filteredPaidOrders, periodFilter])

  // Agregasi Tren Harian untuk Grafik SVG sesuai pilihan 7 / 15 / 30 hari
  const chartData = useMemo(
    () => buildTenantDailySeries(orders, chartDays),
    [orders, chartDays]
  )

  // Agregasi Menu Terlaris (Best Seller) sesuai periode terpilih
  const bestSellers = useMemo(() => {
    const map = new Map()
    filteredPaidOrders.forEach((item) => {
      const name = item.product_name_snap
      const curr = map.get(name) || { name, qty: 0, gross: 0, share: 0 }
      curr.qty += Number(item.quantity || 0)
      curr.gross += Number(item.subtotal || 0)
      curr.share += Number(item.tenant_share_amount || 0)
      map.set(name, curr)
    })
    return Array.from(map.values()).sort((a, b) => b.qty - a.qty)
  }, [filteredPaidOrders])

  // Smart Insights Otomatis
  const smartInsights = useMemo(() => {
    const list = []
    if (bestSellers.length > 0) {
      const top = bestSellers[0]
      const pct =
        metrics.totalSales > 0 ? Math.round((top.gross / metrics.totalSales) * 100) : 0
      list.push(
        `Menu andalan Anda pada periode ini adalah "${top.name}" (${top.qty} porsi terjual, menyumbang ${pct}% dari total omzet). Pastikan stok bahan bakunya selalu tersedia.`
      )
    }

    if (metrics.targetAmount > 0) {
      const remaining = Math.max(0, metrics.targetAmount - metrics.targetRealization)
      if (remaining === 0) {
        list.push(
          `Selamat! Anda telah melampaui ${metrics.targetTitle.toLowerCase()} sebesar ${formatRupiah(
            metrics.targetAmount
          )}.`
        )
      } else {
        list.push(
          `Pencapaian ${metrics.targetTitle.toLowerCase()} Anda berada di angka ${metrics.targetProgress}%. Tambah realisasi sebesar ${formatRupiah(
            remaining
          )} lagi untuk mencapai target.`
        )
      }
    }

    const takeawayCount = filteredPaidOrders.filter((o) => o.order_type === 'TAKEAWAY').length
    const dineInCount = filteredPaidOrders.filter((o) => o.order_type !== 'TAKEAWAY').length
    if (filteredPaidOrders.length > 0) {
      list.push(
        `Komposisi pesanan pada periode ini terdiri dari ${dineInCount} pesanan makan di tempat (Dine-In) dan ${takeawayCount} pesanan bungkus (Takeaway).`
      )
    }

    if (list.length === 0) {
      list.push('Belum ada transaksi lunas pada rentang waktu yang dipilih.')
    }

    return list
  }, [bestSellers, metrics, filteredPaidOrders])

  const filteredDetails = useMemo(() => {
    if (!searchQuery) return filteredPaidOrders
    const q = searchQuery.toLowerCase()
    return filteredPaidOrders.filter(
      (o) =>
        String(o.product_name_snap || '').toLowerCase().includes(q) ||
        String(o.transaction?.transaction_no || '').toLowerCase().includes(q)
    )
  }, [filteredPaidOrders, searchQuery])

  const activePeriodLabel =
    PERIOD_FILTERS.find((p) => p.id === periodFilter)?.label || 'Sepanjang Masa'

  if (loading) {
    return <DashboardSkeleton />
  }

  return (
    <div className="space-y-6">
      {/* Bar Filter Rentang Waktu */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
          <CalendarRange className="h-4 w-4 text-emerald-700" />
          <span>Periode Ringkasan Pendapatan:</span>
          <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-emerald-800">
            {activePeriodLabel}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {PERIOD_FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setPeriodFilter(item.id)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors ${
                periodFilter === item.id
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* 4 Kartu KPI Pastel */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-sky-100 bg-sky-50/60 p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-100 text-sky-600">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">
                Total Penjualan ({activePeriodLabel})
              </p>
              <p className="mt-0.5 text-xl font-extrabold text-slate-900">
                {formatRupiah(metrics.totalSales)}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-purple-100 bg-purple-50/60 p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-100 text-purple-600">
              <Receipt className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">
                Porsi Terjual ({activePeriodLabel})
              </p>
              <p className="mt-0.5 text-xl font-extrabold text-slate-900">
                {metrics.totalItemsSold} Porsi
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">
                Pendapatan Bersih ({activePeriodLabel})
              </p>
              <p className="mt-0.5 text-xl font-extrabold text-emerald-800">
                {formatRupiah(metrics.totalEarnings)}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-amber-100 bg-amber-50/60 p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
              <Percent className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Porsi Bagi Hasil</p>
              <p className="mt-0.5 text-xl font-extrabold text-slate-900">
                {metrics.shareRate}%
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Kartu Smart Insights & Progress Target Dinamis */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-2xl border border-emerald-200 bg-linear-to-r from-emerald-50/90 to-white p-5 shadow-xs">
          <div className="flex items-center gap-2 text-emerald-800 mb-3">
            <Sparkles className="h-4 w-4" />
            <h3 className="text-sm font-bold">Ringkasan & Insight Bisnis Anda</h3>
          </div>
          <ul className="space-y-2 text-xs text-slate-700 leading-relaxed">
            {smartInsights.map((text, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 rounded-full bg-emerald-600 shrink-0" />
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Kartu Target (Harian / Mingguan / Bulanan / Periode) */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                <Target className="h-4 w-4 text-emerald-700" />
                {metrics.targetTitle}
              </span>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-700">
                {metrics.targetStatus}
              </span>
            </div>

            <p className="mt-3 text-lg font-extrabold text-slate-900">
              {metrics.targetAmount > 0
                ? formatRupiah(metrics.targetAmount)
                : 'Belum Ditetapkan'}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Realisasi periode target: {formatRupiah(metrics.targetRealization)}
            </p>
          </div>

          {metrics.targetProgress !== null && (
            <div className="mt-4">
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span className="text-slate-500">Tercapai</span>
                <span className="text-emerald-700">{metrics.targetProgress}%</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-600 transition-all duration-500"
                  style={{ width: `${metrics.targetProgress}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Navigasi Sub-Tab Laporan */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 pt-3">
          <div className="flex items-center gap-2">
            {[
              { id: 'TREND', label: 'Grafik Tren Penjualan' },
              { id: 'DETAIL', label: 'Detail Penjualan' },
              { id: 'BEST_SELLER', label: 'Menu Terlaris' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`border-b-2 px-4 py-3 text-xs font-bold transition-colors ${
                  activeTab === tab.id
                    ? 'border-emerald-700 text-emerald-800'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'TREND' && (
            <div className="mb-2 flex items-center gap-1.5">
              {CHART_DAY_OPTIONS.map((opt) => (
                <button
                  key={opt.days}
                  type="button"
                  onClick={() => setChartDays(opt.days)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                    chartDays === opt.days
                      ? 'bg-emerald-700 text-white shadow-2xs'
                      : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          {activeTab === 'DETAIL' && (
            <div className="relative mb-2">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari menu / No. TRX..."
                className="rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-hidden"
              />
            </div>
          )}
        </div>

        <div className="p-5">
          {activeTab === 'TREND' && <SalesTrendChart data={chartData} />}

          {activeTab === 'DETAIL' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-bold">Waktu</th>
                    <th className="px-4 py-3 font-bold">No. Transaksi</th>
                    <th className="px-4 py-3 font-bold">Meja</th>
                    <th className="px-4 py-3 font-bold">Nama Menu</th>
                    <th className="px-4 py-3 font-bold">Tipe</th>
                    <th className="px-4 py-3 font-bold text-center">Qty</th>
                    <th className="px-4 py-3 font-bold text-right">Total Jual</th>
                    <th className="px-4 py-3 font-bold text-right">Hak Anda</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredDetails.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 text-slate-500">
                        {row.created_at
                          ? new Date(row.created_at).toLocaleString('id-ID')
                          : '-'}
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold text-slate-700">
                        {row.transaction?.transaction_no || '-'}
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-800">
                        {row.transaction?.table_number || '-'}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-800">
                        {row.product_name_snap}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                            row.order_type === 'TAKEAWAY'
                              ? 'bg-orange-100 text-orange-800'
                              : 'bg-sky-100 text-sky-800'
                          }`}
                        >
                          {row.order_type === 'TAKEAWAY' ? 'TAKEAWAY' : 'DINE IN'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center font-bold">{row.quantity}</td>
                      <td className="px-4 py-3 text-right font-semibold">
                        {formatRupiah(row.subtotal)}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-emerald-700">
                        {formatRupiah(row.tenant_share_amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'BEST_SELLER' && (
            <div className="space-y-3">
              {bestSellers.map((item, idx) => (
                <div
                  key={item.name}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 p-4"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-extrabold ${
                        idx === 0
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      #{idx + 1}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                        {item.name}
                        {idx === 0 && <Award className="h-4 w-4 text-amber-500" />}
                      </p>
                      <p className="text-xs text-slate-500">{item.qty} porsi terjual</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-extrabold text-emerald-700">
                      {formatRupiah(item.share)}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Omzet: {formatRupiah(item.gross)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}