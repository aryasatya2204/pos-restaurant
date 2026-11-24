import { useState, useEffect, useCallback } from 'react'
import { adminService } from '@/services/adminService'
import { formatRupiah } from '@/utils/currency'
import { TableSkeletonRows } from '@/components/common/Skeleton'
import { Percent, Sliders, Plus, X, Save, Edit2 } from 'lucide-react'

export const AdminConfigPage = () => {
  const [activeTab, setActiveTab] = useState('COMMISSIONS') // COMMISSIONS | DEDUCTIONS
  const [schemes, setSchemes] = useState([])
  const [deductions, setDeductions] = useState([])
  const [tenants, setTenants] = useState([])
  const [loading, setLoading] = useState(true)
  const [feedback, setFeedback] = useState({ type: '', text: '' })

  // State Side Drawer Komisi
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const [selectedTenantId, setSelectedTenantId] = useState('')
  const [tenantSharePct, setTenantSharePct] = useState('70')
  const [validFrom, setValidFrom] = useState(() => new Date().toISOString().slice(0, 10))
  const [validTo, setValidTo] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // State Form Potongan Operasional (100% sesuai StoreDeductionRuleRequest)
  const [editingDedId, setEditingDedId] = useState(null)
  const [dedTenantId, setDedTenantId] = useState('')
  const [dedCode, setDedCode] = useState('')
  const [dedName, setDedName] = useState('')
  const [dedType, setDedType] = useState('FIXED') // PERCENTAGE | FIXED
  const [dedBasis, setDedBasis] = useState('TENANT_SHARE') // TENANT_SHARE | REMAINING
  const [dedValue, setDedValue] = useState('')
  const [dedApplyWhen, setDedApplyWhen] = useState('ALWAYS') // ALWAYS | TARGET_MET | TARGET_NOT_MET
  const [dedPeriod, setDedPeriod] = useState('DAILY') // DAILY | MONTHLY
  const [dedSequence, setDedSequence] = useState('1')
  const [dedValidFrom, setDedValidFrom] = useState(() => new Date().toISOString().slice(0, 10))
  const [dedValidTo, setDedValidTo] = useState('')
  const [dedIsActive, setDedIsActive] = useState(true)

  const showToast = useCallback((type, text) => {
    setFeedback({ type, text })
    setTimeout(() => setFeedback({ type: '', text: '' }), 5000)
  }, [])

  const refreshData = useCallback(async () => {
    const [schemeList, dedList, tenantList] = await Promise.all([
      adminService.getCommissionSchemes().catch(() => []),
      adminService.getDeductionRules().catch(() => []),
      adminService.getTenants().catch(() => []),
    ])
    setSchemes(Array.isArray(schemeList) ? schemeList : [])
    setDeductions(Array.isArray(dedList) ? dedList : [])
    setTenants(Array.isArray(tenantList) ? tenantList : [])
  }, [])

  useEffect(() => {
    let isMounted = true
    Promise.all([
      adminService.getCommissionSchemes().catch(() => []),
      adminService.getDeductionRules().catch(() => []),
      adminService.getTenants().catch(() => []),
    ])
      .then(([schemeList, dedList, tenantList]) => {
        if (!isMounted) return
        setSchemes(Array.isArray(schemeList) ? schemeList : [])
        setDeductions(Array.isArray(dedList) ? dedList : [])
        setTenants(Array.isArray(tenantList) ? tenantList : [])
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [])

  const openEditCommission = (scheme = null) => {
    if (scheme) {
      setSelectedTenantId(String(scheme.tenant_id))
      setTenantSharePct(String(Math.round(Number(scheme.tenant_share_rate) * 100)))
      setValidFrom(scheme.valid_from || new Date().toISOString().slice(0, 10))
      setValidTo(scheme.valid_to || '')
    } else {
      setSelectedTenantId(tenants[0]?.id ? String(tenants[0].id) : '')
      setTenantSharePct('70')
      setValidFrom(new Date().toISOString().slice(0, 10))
      setValidTo('')
    }
    setIsDrawerOpen(true)
  }

  const handleSaveCommission = async (e) => {
    e.preventDefault()
    if (!selectedTenantId) return
    setSubmitting(true)
    try {
      const pct = Math.min(99, Math.max(1, parseFloat(tenantSharePct) || 70))
      await adminService.createCommissionScheme({
        tenant_id: Number(selectedTenantId),
        tenant_share_rate: pct / 100,
        restaurant_share_rate: (100 - pct) / 100,
        valid_from: validFrom,
        valid_to: validTo || null,
      })
      setIsDrawerOpen(false)
      showToast('success', 'Skema bagi hasil berhasil disimpan.')
      await refreshData()
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Gagal menyimpan skema komisi.')
    } finally {
      setSubmitting(false)
    }
  }

  const resetDeductionForm = () => {
    setEditingDedId(null)
    setDedTenantId('')
    setDedCode('')
    setDedName('')
    setDedType('FIXED')
    setDedBasis('TENANT_SHARE')
    setDedValue('')
    setDedApplyWhen('ALWAYS')
    setDedPeriod('DAILY')
    setDedSequence('1')
    setDedValidFrom(new Date().toISOString().slice(0, 10))
    setDedValidTo('')
    setDedIsActive(true)
  }

  const handleEditDeduction = (rule) => {
    setEditingDedId(rule.id)
    setDedTenantId(rule.tenant_id ? String(rule.tenant_id) : '')
    setDedCode(rule.code || '')
    setDedName(rule.name || '')
    setDedType(rule.type || 'FIXED')
    setDedBasis(rule.basis || 'TENANT_SHARE')
    setDedValue(String(rule.value ?? ''))
    setDedApplyWhen(rule.apply_when || 'ALWAYS')
    setDedPeriod(rule.period || 'DAILY')
    setDedSequence(String(rule.sequence || 1))
    setDedValidFrom(rule.valid_from ? String(rule.valid_from).slice(0, 10) : new Date().toISOString().slice(0, 10))
    setDedValidTo(rule.valid_to ? String(rule.valid_to).slice(0, 10) : '')
    setDedIsActive(rule.is_active !== false)
  }

  const handleSaveDeduction = async (e) => {
    e.preventDefault()
    if (!dedName.trim() || dedValue === '') return
    setSubmitting(true)

    const generatedCode =
      dedCode.trim() ||
      dedName
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, '_')
        .slice(0, 30)

    const payload = {
      tenant_id: dedTenantId ? Number(dedTenantId) : null,
      code: generatedCode,
      name: dedName.trim(),
      type: dedType,
      basis: dedBasis,
      value: parseFloat(dedValue),
      apply_when: dedApplyWhen,
      period: dedPeriod,
      sequence: parseInt(dedSequence, 10) || 1,
      valid_from: dedValidFrom,
      valid_to: dedValidTo || null,
      is_active: dedIsActive,
    }

    try {
      if (editingDedId) {
        await adminService.updateDeductionRule(editingDedId, payload)
        showToast('success', 'Aturan potongan operasional berhasil diperbarui.')
      } else {
        await adminService.createDeductionRule(payload)
        showToast('success', 'Aturan potongan operasional berhasil ditambahkan.')
      }
      resetDeductionForm()
      await refreshData()
    } catch (err) {
      const apiErrors = err.response?.data?.errors
      const detailMsg = apiErrors
        ? Object.values(apiErrors).flat().join(' ')
        : err.response?.data?.message || 'Gagal menyimpan aturan potongan.'
      showToast('error', detailMsg)
    } finally {
      setSubmitting(false)
    }
  }

  const restaurantSharePct = Math.max(0, 100 - (parseFloat(tenantSharePct) || 0))

  const applyWhenLabel = {
    ALWAYS: 'Selalu Berlaku',
    TARGET_MET: 'Saat Target Tercapai',
    TARGET_NOT_MET: 'Saat Target Tidak Tercapai',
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

      {/* Sub-Tab Navigasi */}
      <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 pt-3 shadow-xs">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setActiveTab('COMMISSIONS')}
            className={`flex items-center gap-2 border-b-2 px-4 py-3 text-xs font-bold ${
              activeTab === 'COMMISSIONS'
                ? 'border-emerald-700 text-emerald-800'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Percent className="h-4 w-4" />
            <span>Skema Bagi Hasil (Komisi)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('DEDUCTIONS')}
            className={`flex items-center gap-2 border-b-2 px-4 py-3 text-xs font-bold ${
              activeTab === 'DEDUCTIONS'
                ? 'border-emerald-700 text-emerald-800'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Sliders className="h-4 w-4" />
            <span>Aturan Potongan Operasional</span>
          </button>
        </div>

        {activeTab === 'COMMISSIONS' && (
          <button
            type="button"
            onClick={() => openEditCommission(null)}
            className="mb-2 flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-800"
          >
            <Plus className="h-4 w-4" />
            <span>Skema Baru</span>
          </button>
        )}
      </div>

      {/* TAB 1: SKEMA KOMISI + SIDE DRAWER */}
      {activeTab === 'COMMISSIONS' ? (
        <div className="flex gap-4 items-start">
          <div className="flex-1 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-5 py-3.5 font-bold">Nama Tenant</th>
                    <th className="px-5 py-3.5 font-bold text-center">Hak Tenant</th>
                    <th className="px-5 py-3.5 font-bold text-center">Hak Restoran</th>
                    <th className="px-5 py-3.5 font-bold">Berlaku Mulai</th>
                    <th className="px-5 py-3.5 font-bold">Berakhir</th>
                    <th className="px-5 py-3.5 font-bold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <TableSkeletonRows rows={5} cols={6} />
                  ) : schemes.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="py-12 text-center text-slate-400">
                        Belum ada skema komisi terdaftar.
                      </td>
                    </tr>
                  ) : (
                    schemes.map((sc) => {
                      const tPct = Math.round(Number(sc.tenant_share_rate || 0) * 100)
                      const rPct = 100 - tPct
                      return (
                        <tr key={sc.id} className="hover:bg-slate-50">
                          <td className="px-5 py-3.5 font-bold text-slate-800">
                            {sc.tenant?.name || `Tenant #${sc.tenant_id}`}
                          </td>
                          <td className="px-5 py-3.5 text-center font-extrabold text-emerald-700">
                            {tPct}%
                          </td>
                          <td className="px-5 py-3.5 text-center font-bold text-slate-600">
                            {rPct}%
                          </td>
                          <td className="px-5 py-3.5 text-slate-600">{sc.valid_from}</td>
                          <td className="px-5 py-3.5 text-slate-500">
                            {sc.valid_to || 'Tidak Terbatas'}
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => openEditCommission(sc)}
                              className="rounded-lg bg-emerald-700 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-800"
                            >
                              Ubah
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

          {isDrawerOpen && (
            <aside className="w-80 shrink-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-lg">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold text-slate-900">Atur Skema Komisi</h3>
                <button
                  type="button"
                  onClick={() => setIsDrawerOpen(false)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleSaveCommission} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Pilih Tenant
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
                      Hak Tenant (%)
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      max="99"
                      value={tenantSharePct}
                      onChange={(e) => setTenantSharePct(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold text-emerald-800"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1">
                      Restoran (%)
                    </label>
                    <input
                      type="text"
                      disabled
                      value={`${restaurantSharePct}%`}
                      className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-sm font-bold text-slate-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Berlaku Mulai
                  </label>
                  <input
                    type="date"
                    required
                    value={validFrom}
                    onChange={(e) => setValidFrom(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-800"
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
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-800"
                  />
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
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-700 py-2.5 text-xs font-bold text-white hover:bg-emerald-800"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>Simpan</span>
                  </button>
                </div>
              </form>
            </aside>
          )}
        </div>
      ) : (
        /* TAB 2: ATURAN POTONGAN OPERASIONAL */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <form
            onSubmit={handleSaveDeduction}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3.5 h-fit"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                {editingDedId ? 'Ubah Potongan Operasional' : 'Tambah Potongan Operasional'}
              </h3>
              {editingDedId && (
                <button
                  type="button"
                  onClick={resetDeductionForm}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                >
                  Batal Edit
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Target Tenant (Kosongkan = Global)
              </label>
              <select
                value={dedTenantId}
                onChange={(e) => setDedTenantId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
              >
                <option value="">Semua Tenant (Global)</option>
                {tenants.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kode Potongan *
                </label>
                <input
                  type="text"
                  required
                  value={dedCode}
                  onChange={(e) => setDedCode(e.target.value.toUpperCase())}
                  placeholder="Cth: ELECTRIC"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono uppercase"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Potongan *
                </label>
                <input
                  type="text"
                  required
                  value={dedName}
                  onChange={(e) => setDedName(e.target.value)}
                  placeholder="Biaya Listrik"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tipe Potongan *
                </label>
                <select
                  value={dedType}
                  onChange={(e) => setDedType(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                >
                  <option value="FIXED">Nominal Tetap (FIXED)</option>
                  <option value="PERCENTAGE">Persentase (PERCENTAGE)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Dasar Potong (Basis) *
                </label>
                <select
                  value={dedBasis}
                  onChange={(e) => setDedBasis(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                >
                  <option value="TENANT_SHARE">Hak Tenant (TENANT_SHARE)</option>
                  <option value="REMAINING">Sisa Saldo (REMAINING)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nilai ({dedType === 'PERCENTAGE' ? '%' : 'Rp'}) *
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  step="any"
                  value={dedValue}
                  onChange={(e) => setDedValue(e.target.value)}
                  placeholder="20000"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Urutan (Sequence)
                </label>
                <input
                  type="number"
                  min="1"
                  value={dedSequence}
                  onChange={(e) => setDedSequence(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Syarat Penerapan *
                </label>
                <select
                  value={dedApplyWhen}
                  onChange={(e) => setDedApplyWhen(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                >
                  <option value="ALWAYS">Selalu Berlaku (ALWAYS)</option>
                  <option value="TARGET_MET">Target Tercapai (TARGET_MET)</option>
                  <option value="TARGET_NOT_MET">Target Tidak Tercapai (TARGET_NOT_MET)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Periode *</label>
                <select
                  value={dedPeriod}
                  onChange={(e) => setDedPeriod(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                >
                  <option value="DAILY">Harian (DAILY)</option>
                  <option value="MONTHLY">Bulanan (MONTHLY)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Berlaku Mulai *
                </label>
                <input
                  type="date"
                  required
                  value={dedValidFrom}
                  onChange={(e) => setDedValidFrom(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Berakhir (Opsional)
                </label>
                <input
                  type="date"
                  value={dedValidTo}
                  onChange={(e) => setDedValidTo(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
            </div>

            {editingDedId && (
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 pt-1">
                <input
                  type="checkbox"
                  checked={dedIsActive}
                  onChange={(e) => setDedIsActive(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-700"
                />
                <span>Aturan Potongan Aktif</span>
              </label>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-emerald-700 py-2.5 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              {submitting
                ? 'Menyimpan...'
                : editingDedId
                ? 'Simpan Perubahan'
                : 'Simpan Aturan Potongan'}
            </button>
          </form>

          <div className="lg:col-span-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-4 py-3.5 font-bold">Kode & Nama</th>
                    <th className="px-4 py-3.5 font-bold">Berlaku Untuk</th>
                    <th className="px-4 py-3.5 font-bold">Syarat & Periode</th>
                    <th className="px-4 py-3.5 font-bold text-right">Nilai</th>
                    <th className="px-4 py-3.5 font-bold text-center">Status</th>
                    <th className="px-4 py-3.5 font-bold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <TableSkeletonRows rows={5} cols={6} />
                  ) : deductions.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="py-12 text-center text-slate-400">
                        Belum ada aturan potongan terdaftar.
                      </td>
                    </tr>
                  ) : (
                    deductions.map((rule) => (
                      <tr key={rule.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3.5">
                          <span className="block font-mono text-[10px] font-bold text-slate-400">
                            {rule.code}
                          </span>
                          <span className="font-bold text-slate-800">{rule.name}</span>
                        </td>
                        <td className="px-4 py-3.5 text-slate-600">
                          {rule.tenant?.name || 'Semua Tenant'}
                        </td>
                        <td className="px-4 py-3.5 text-slate-500">
                          {applyWhenLabel[rule.apply_when] || rule.apply_when} • {rule.period}
                        </td>
                        <td className="px-4 py-3.5 text-right font-extrabold text-slate-900">
                          {rule.type === 'PERCENTAGE'
                            ? `${rule.value}%`
                            : formatRupiah(rule.value)}
                        </td>
                        <td className="px-4 py-3.5 text-center">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              rule.is_active !== false
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-200 text-slate-600'
                            }`}
                          >
                            {rule.is_active !== false ? 'Aktif' : 'Nonaktif'}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => handleEditDeduction(rule)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <Edit2 className="h-3 w-3" />
                            <span>Ubah</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}