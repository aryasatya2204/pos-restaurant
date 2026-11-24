import { useState, useEffect, useMemo, useCallback } from 'react'
import { adminService } from '@/services/adminService'
import { formatRupiah } from '@/utils/currency'
import { Trophy, Target, Search, SlidersHorizontal, X, Save } from 'lucide-react'
import { TableSkeletonRows } from '@/components/common/Skeleton'

export const AdminRankingPage = () => {
  const [ranking, setRanking] = useState([])
  const [tenants, setTenants] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(true)

  // State Side Drawer Target (100% sesuai StoreTenantTargetRequest.php)
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const [selectedTenantId, setSelectedTenantId] = useState('')
  const [periodType, setPeriodType] = useState('DAILY') // DAILY | WEEKLY | MONTHLY | CUSTOM
  const [targetAmount, setTargetAmount] = useState('')
  const [incomeBasis, setIncomeBasis] = useState('TENANT_SHARE') // TENANT_SHARE | GROSS_REVENUE
  const [greenMinPct, setGreenMinPct] = useState('100')
  const [yellowMinPct, setYellowMinPct] = useState('75')
  const [validFrom, setValidFrom] = useState(() => new Date().toISOString().slice(0, 10))
  const [validTo, setValidTo] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState({ type: '', text: '' })

  const showToast = useCallback((type, text) => {
    setFeedback({ type, text })
    setTimeout(() => setFeedback({ type: '', text: '' }), 5000)
  }, [])

  const refreshData = useCallback(async () => {
    const [rankList, tenantList] = await Promise.all([
      adminService.getTenantRanking().catch(() => []),
      adminService.getTenants().catch(() => []),
    ])
    setRanking(Array.isArray(rankList) ? rankList : [])
    setTenants(Array.isArray(tenantList) ? tenantList : [])
  }, [])

  useEffect(() => {
    let isMounted = true
    Promise.all([
      adminService.getTenantRanking().catch(() => []),
      adminService.getTenants().catch(() => []),
    ])
      .then(([rankList, tenantList]) => {
        if (!isMounted) return
        setRanking(Array.isArray(rankList) ? rankList : [])
        setTenants(Array.isArray(tenantList) ? tenantList : [])
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [])

  const filteredRanking = useMemo(() => {
    if (!searchQuery) return ranking
    const q = searchQuery.toLowerCase()
    return ranking.filter((r) =>
      String(r.tenant_name || r.name || '')
        .toLowerCase()
        .includes(q)
    )
  }, [ranking, searchQuery])

  const openTargetDrawer = (row = null) => {
    if (row) {
      setSelectedTenantId(String(row.tenant_id || row.id || ''))
      setPeriodType(row.period_type || 'DAILY')
      setTargetAmount(row.target_amount ? String(row.target_amount) : '')
      setIncomeBasis(row.income_basis || 'TENANT_SHARE')
      setGreenMinPct(row.green_min_pct ? String(row.green_min_pct) : '100')
      setYellowMinPct(row.yellow_min_pct ? String(row.yellow_min_pct) : '75')
      setValidFrom(new Date().toISOString().slice(0, 10))
      setValidTo('')
    } else {
      setSelectedTenantId(tenants[0]?.id ? String(tenants[0].id) : '')
      setPeriodType('DAILY')
      setTargetAmount('')
      setIncomeBasis('TENANT_SHARE')
      setGreenMinPct('100')
      setYellowMinPct('75')
      setValidFrom(new Date().toISOString().slice(0, 10))
      setValidTo('')
    }
    setIsDrawerOpen(true)
  }

  const handleSaveTarget = async (e) => {
    e.preventDefault()
    if (!selectedTenantId || !targetAmount) return
    setSubmitting(true)
    try {
      await adminService.createTenantTarget({
        tenant_id: Number(selectedTenantId),
        period_type: periodType,
        target_amount: parseFloat(targetAmount),
        income_basis: incomeBasis,
        green_min_pct: parseFloat(greenMinPct) || 100,
        yellow_min_pct: parseFloat(yellowMinPct) || 75,
        valid_from: validFrom,
        valid_to: validTo || null,
      })
      setIsDrawerOpen(false)
      showToast('success', 'Target penjualan tenant berhasil disimpan.')
      await refreshData()
    } catch (err) {
      const apiErrors = err.response?.data?.errors
      const detailMsg = apiErrors
        ? Object.values(apiErrors).flat().join(' ')
        : err.response?.data?.message || 'Gagal menyimpan target tenant.'
      showToast('error', detailMsg)
    } finally {
      setSubmitting(false)
    }
  }

  const getStatusBadge = (achievedPct, targetVal) => {
    if (!targetVal || targetVal <= 0) {
      return { label: 'Belum Ada Target', cls: 'bg-slate-100 text-slate-600' }
    }
    if (achievedPct >= 100) {
      return { label: 'Target Tercapai', cls: 'bg-emerald-100 text-emerald-800' }
    }
    if (achievedPct >= 75) {
      return { label: 'Mendekati Target', cls: 'bg-amber-100 text-amber-800' }
    }
    return { label: 'Di Bawah Target', cls: 'bg-red-100 text-red-700' }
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
        {/* Tabel Leaderboard Utama */}
        <div className="flex-1 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-amber-500" />
                <h2 className="text-lg font-bold text-slate-900">
                  Peringkat & Pencapaian Target Tenant
                </h2>
              </div>
              <p className="text-xs text-slate-500">
                Evaluasi omset setiap mitra tenant terhadap target yang ditetapkan.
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

              <button
                type="button"
                onClick={() => openTargetDrawer(null)}
                className="flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-800"
              >
                <Target className="h-4 w-4" />
                <span>Atur Target</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-5 py-3.5 font-bold">Peringkat</th>
                  <th className="px-5 py-3.5 font-bold">Nama Tenant</th>
                  <th className="px-5 py-3.5 font-bold text-right">Realisasi Penjualan</th>
                  <th className="px-5 py-3.5 font-bold text-right">Target</th>
                  <th className="px-5 py-3.5 font-bold text-center">Capaian</th>
                  <th className="px-5 py-3.5 font-bold text-center">Status</th>
                  <th className="px-5 py-3.5 font-bold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <TableSkeletonRows rows={6} cols={7} />
                ) : filteredRanking.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="py-12 text-center text-slate-400">
                      Belum ada data performa tenant.
                    </td>
                  </tr>
                ) : (
                  filteredRanking.map((row, idx) => {
                    const sales = Number(row.gross_revenue ?? row.total_sales ?? 0)
                    const target = Number(row.target_amount ?? 0)
                    const pct =
                      row.achievement_percentage !== undefined
                        ? Number(row.achievement_percentage)
                        : target > 0
                        ? (sales / target) * 100
                        : 0
                    const badge = getStatusBadge(pct, target)

                    return (
                      <tr key={row.tenant_id || row.id || idx} className="hover:bg-slate-50">
                        <td className="px-5 py-3.5">
                          <span
                            className={`inline-flex h-7 w-7 items-center justify-center rounded-lg text-xs font-extrabold ${
                              idx === 0
                                ? 'bg-amber-100 text-amber-800'
                                : idx === 1
                                ? 'bg-slate-200 text-slate-800'
                                : idx === 2
                                ? 'bg-orange-100 text-orange-800'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            #{idx + 1}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 font-bold text-slate-800">
                          {row.tenant_name || row.name}
                        </td>
                        <td className="px-5 py-3.5 text-right font-extrabold text-slate-900">
                          {formatRupiah(sales)}
                        </td>
                        <td className="px-5 py-3.5 text-right font-semibold text-slate-600">
                          {target > 0 ? formatRupiah(target) : '-'}
                        </td>
                        <td className="px-5 py-3.5 text-center font-bold text-emerald-700">
                          {target > 0 ? `${pct.toFixed(1)}%` : '-'}
                        </td>
                        <td className="px-5 py-3.5 text-center">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${badge.cls}`}
                          >
                            {badge.label}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => openTargetDrawer(row)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <SlidersHorizontal className="h-3 w-3" />
                            <span>Target</span>
                          </button>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Side Drawer Pengaturan Target & Ambang Batas */}
        {isDrawerOpen && (
          <aside className="w-80 shrink-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-lg">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">Atur Target Penjualan</h3>
              <button
                type="button"
                onClick={() => setIsDrawerOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveTarget} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Pilih Mitra Tenant *
                </label>
                <select
                  required
                  value={selectedTenantId}
                  onChange={(e) => setSelectedTenantId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
                >
                  <option value="">-- Pilih Tenant --</option>
                  {tenants.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Tipe Periode *
                  </label>
                  <select
                    value={periodType}
                    onChange={(e) => setPeriodType(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-800"
                  >
                    <option value="DAILY">Harian (DAILY)</option>
                    <option value="WEEKLY">Mingguan (WEEKLY)</option>
                    <option value="MONTHLY">Bulanan (MONTHLY)</option>
                    <option value="CUSTOM">Kustom (CUSTOM)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Basis Hitung
                  </label>
                  <select
                    value={incomeBasis}
                    onChange={(e) => setIncomeBasis(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-800"
                  >
                    <option value="TENANT_SHARE">Hak Tenant</option>
                    <option value="GROSS_REVENUE">Omset Kotor</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nominal Target (Rp) *
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  step="1000"
                  value={targetAmount}
                  onChange={(e) => setTargetAmount(e.target.value)}
                  placeholder="Contoh: 300000"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold text-emerald-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Berlaku Mulai *
                  </label>
                  <input
                    type="date"
                    required
                    value={validFrom}
                    onChange={(e) => setValidFrom(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Berakhir (Opsional)
                  </label>
                  <input
                    type="date"
                    value={validTo}
                    onChange={(e) => setValidTo(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs text-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-emerald-700 mb-1">
                    Min. Hijau (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={greenMinPct}
                    onChange={(e) => setGreenMinPct(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs font-bold text-emerald-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-amber-700 mb-1">
                    Min. Kuning (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={yellowMinPct}
                    onChange={(e) => setYellowMinPct(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs font-bold text-amber-700"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsDrawerOpen(false)}
                  className="flex-1 rounded-xl border border-slate-300 py-2.5 text-xs font-semibold text-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-700 py-2.5 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>{submitting ? 'Menyimpan...' : 'Terapkan'}</span>
                </button>
              </div>
            </form>
          </aside>
        )}
      </div>
    </div>
  )
}