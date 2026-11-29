import { useState } from 'react'
import { X, Store, Percent, Save } from 'lucide-react'

export const TenantFormModal = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  submitting,
  errorMessage = '',
}) => {
  const [name, setName] = useState(initialData?.name || '')
  const [email, setEmail] = useState(initialData?.email || initialData?.user?.email || '')
  const [password, setPassword] = useState('')
  const [phone, setPhone] = useState(initialData?.phone || '')
  const [isActive, setIsActive] = useState(
    initialData?.is_active !== undefined ? Boolean(initialData.is_active) : true
  )

  // Konfigurasi komisi awal (khusus saat tambah baru)
  const [tenantSharePct, setTenantSharePct] = useState('70')
  const [validFrom, setValidFrom] = useState(() => new Date().toISOString().slice(0, 10))

  if (!isOpen) return null

  const handleSubmit = (e) => {
    e.preventDefault()
    const payload = {
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim() || null,
      is_active: isActive,
    }

    if (password.trim()) {
      payload.password = password.trim()
    }

    if (!initialData) {
      const pct = Math.min(99, Math.max(1, parseFloat(tenantSharePct) || 70))
      payload.commission = {
        tenant_share_rate: pct / 100,
        restaurant_share_rate: (100 - pct) / 100,
        valid_from: validFrom,
      }
    }

    onSubmit(payload)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs px-4">
      <div className="flex max-h-[92vh] w-full max-w-xl flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-6 py-4">
          <div className="flex items-center gap-2">
            <Store className="h-5 w-5 text-emerald-700" />
            <h3 className="text-base font-bold text-slate-900">
              {initialData ? 'Edit Informasi Mitra Tenant' : 'Tambah Mitra Tenant Baru'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          autoComplete="off"
          className="flex-1 overflow-y-auto p-6 space-y-5"
        >
          {errorMessage && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
              {errorMessage}
            </div>
          )}

          {/* Bagian 1: Informasi Tenant */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3.5">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">
              1. Informasi Akun & Profil Tenant
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Tenant / Gerai *
              </label>
              <input
                type="text"
                required
                autoComplete="off"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Sakura Food"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-800 focus:border-emerald-600 focus:outline-hidden"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Login Tenant *
                </label>
                <input
                  type="email"
                  required
                  name="tenant_login_email"
                  autoComplete="off"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tenant@pos.com"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-800 focus:border-emerald-600 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {initialData ? 'Password Baru (Opsional)' : 'Password Login *'}
                </label>
                <input
                  type="password"
                  required={!initialData}
                  minLength={6}
                  name="tenant_login_password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={initialData ? 'Kosongkan jika tetap' : 'Minimal 6 karakter'}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-800 focus:border-emerald-600 focus:outline-hidden"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nomor Telepon / WhatsApp
              </label>
              <input
                type="text"
                autoComplete="off"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0812xxxxxxxx"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-800 focus:border-emerald-600 focus:outline-hidden"
              />
            </div>
          </div>

          {/* Bagian 2: Konfigurasi Komisi Awal (Khusus Tenant Baru) */}
          {!initialData && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-3.5">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-800">
                <Percent className="h-3.5 w-3.5" />
                <span>2. Konfigurasi Bagi Hasil Awal</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Persentase Hak Tenant (%) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    max="99"
                    value={tenantSharePct}
                    onChange={(e) => setTenantSharePct(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-bold text-slate-800 focus:border-emerald-600 focus:outline-hidden"
                  />
                  <p className="mt-1 text-[11px] text-slate-500">
                    Porsi Restoran otomatis:{' '}
                    <strong>{Math.max(0, 100 - (parseFloat(tenantSharePct) || 0))}%</strong>
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tanggal Mulai Berlaku *
                  </label>
                  <input
                    type="date"
                    required
                    value={validFrom}
                    onChange={(e) => setValidFrom(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-800 focus:border-emerald-600 focus:outline-hidden"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Status Aktif */}
          <div className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3">
            <div>
              <p className="text-xs font-bold text-slate-800">Status Operasional Tenant</p>
              <p className="text-[11px] text-slate-500">
                Tenant nonaktif tidak dapat login dan menunya disembunyikan di Kasir
              </p>
            </div>
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-5 w-5 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-800 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              <span>{submitting ? 'Menyimpan...' : 'Simpan Tenant'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}