import { useState, useEffect, useMemo } from 'react'
import { adminService } from '@/services/adminService'
import { formatRupiah } from '@/utils/currency'
import { ShieldCheck, Search, Eye, X, ArrowRight } from 'lucide-react'

// Kamus penerjemah kode aktivitas ke Bahasa Indonesia awam & kategorinya
const ACTION_CATALOG = {
  LOGIN_SUCCESS: {
    label: 'Berhasil Masuk (Login)',
    category: 'AUTH',
    badge: 'bg-emerald-100 text-emerald-800',
  },
  LOGIN_FAILED: {
    label: 'Gagal Masuk (Password Salah)',
    category: 'AUTH',
    badge: 'bg-red-100 text-red-700',
  },
  LOGOUT: {
    label: 'Keluar dari Sistem',
    category: 'AUTH',
    badge: 'bg-slate-100 text-slate-700',
  },
  UPDATE_PROFILE: {
    label: 'Ubah Nama Profil',
    category: 'AUTH',
    badge: 'bg-sky-100 text-sky-800',
  },
  UPDATE_PASSWORD: {
    label: 'Ganti Kata Sandi',
    category: 'AUTH',
    badge: 'bg-amber-100 text-amber-800',
  },
  CREATE_TRANSACTION: {
    label: 'Transaksi Kasir Baru',
    category: 'TRANSACTION',
    badge: 'bg-emerald-100 text-emerald-800',
  },
  SETTLE_TRANSACTION: {
    label: 'Pelunasan Tagihan Meja',
    category: 'TRANSACTION',
    badge: 'bg-emerald-100 text-emerald-800',
  },
  CREATE_PRODUCT: {
    label: 'Tambah Menu Baru',
    category: 'PRODUCT',
    badge: 'bg-sky-100 text-sky-800',
  },
  UPDATE_PRODUCT: {
    label: 'Perbarui Data Menu',
    category: 'PRODUCT',
    badge: 'bg-amber-100 text-amber-800',
  },
  DELETE_PRODUCT: {
    label: 'Hapus Menu',
    category: 'PRODUCT',
    badge: 'bg-red-100 text-red-700',
  },
  CREATE_TENANT: {
    label: 'Pendaftaran Tenant Baru',
    category: 'TENANT',
    badge: 'bg-purple-100 text-purple-800',
  },
  UPDATE_TENANT: {
    label: 'Perbarui Data Tenant',
    category: 'TENANT',
    badge: 'bg-purple-100 text-purple-800',
  },
  CREATE_COMMISSION_SCHEME: {
    label: 'Atur Skema Bagi Hasil',
    category: 'TENANT',
    badge: 'bg-indigo-100 text-indigo-800',
  },
  REQUEST_WITHDRAWAL: {
    label: 'Pengajuan Pencairan Dana',
    category: 'FINANCE',
    badge: 'bg-amber-100 text-amber-800',
  },
  APPROVE_WITHDRAWAL: {
    label: 'Persetujuan Pencairan Dana',
    category: 'FINANCE',
    badge: 'bg-sky-100 text-sky-800',
  },
  COMPLETE_WITHDRAWAL: {
    label: 'Transfer Pencairan Selesai',
    category: 'FINANCE',
    badge: 'bg-emerald-100 text-emerald-800',
  },
  REJECT_WITHDRAWAL: {
    label: 'Penolakan Pencairan Dana',
    category: 'FINANCE',
    badge: 'bg-red-100 text-red-700',
  },
  TRIGGER_CLOSING: {
    label: 'Tutup Buku Harian (Closing)',
    category: 'FINANCE',
    badge: 'bg-emerald-100 text-emerald-800',
  },
}

// Kamus penerjemah nama kolom database ke label awam
const FIELD_LABELS = {
  transaction_no: 'Nomor Struk / Transaksi',
  total_amount: 'Total Tagihan',
  table_number: 'Nomor Meja',
  customer_name: 'Nama Pelanggan',
  name: 'Nama',
  price: 'Harga Jual',
  hpp: 'Modal (HPP)',
  is_active: 'Status Aktif',
  tenant_share_rate: 'Porsi Bagi Hasil Tenant',
  restaurant_share_rate: 'Porsi Restoran',
  valid_from: 'Berlaku Mulai Tanggal',
  valid_to: 'Berakhir Tanggal',
  amount: 'Nominal Dana',
  bank_account: 'Rekening Tujuan',
  status: 'Status',
  password_changed: 'Kata Sandi Diubah',
}

const formatHumanValue = (key, val) => {
  if (val === null || val === undefined || val === '') return 'Tidak ada'
  if (typeof val === 'boolean') return val ? 'Aktif' : 'Nonaktif'
  if (['total_amount', 'price', 'hpp', 'amount'].includes(key)) {
    return formatRupiah(val)
  }
  if (['tenant_share_rate', 'restaurant_share_rate'].includes(key)) {
    return `${Math.round(Number(val) * 100)}%`
  }
  return String(val)
}

export const AdminAuditLogPage = () => {
  const [logs, setLogs] = useState([])
  const [activeCategory, setActiveCategory] = useState('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedLog, setSelectedLog] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true
    adminService
      .getAuditLogs({ per_page: 100 })
      .catch(() => [])
      .then((list) => {
        if (!isMounted) return
        const items = Array.isArray(list) ? list : list?.data || []
        setLogs(items)
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [])

  const getActionMeta = (actionCode) => {
    if (ACTION_CATALOG[actionCode]) return ACTION_CATALOG[actionCode]
    const code = String(actionCode || '')
    let category = 'OTHER'
    if (code.includes('LOGIN') || code.includes('PASSWORD') || code.includes('PROFILE'))
      category = 'AUTH'
    else if (code.includes('TRANSACTION')) category = 'TRANSACTION'
    else if (code.includes('PRODUCT')) category = 'PRODUCT'
    else if (code.includes('TENANT') || code.includes('COMMISSION')) category = 'TENANT'
    else if (code.includes('WITHDRAWAL') || code.includes('CLOSING')) category = 'FINANCE'

    return {
      label: code.replaceAll('_', ' '),
      category,
      badge: 'bg-slate-100 text-slate-700',
    }
  }

  // Ringkasan kalimat Bahasa Indonesia yang mudah dibaca di tabel utama
  const buildHumanSummary = (log) => {
    const meta = getActionMeta(log.action)
    const nv = log.new_value || {}
    const ov = log.old_value || {}

    if (nv.transaction_no) {
      return `Mencatat transaksi ${nv.transaction_no} senilai ${formatRupiah(nv.total_amount || 0)}`
    }
    if (log.action === 'UPDATE_PRODUCT') {
      const targetName = nv.name || ov.name || `Menu #${log.entity_id}`
      if (ov.price && nv.price && ov.price !== nv.price) {
        return `Mengubah harga "${targetName}" dari ${formatRupiah(ov.price)} menjadi ${formatRupiah(nv.price)}`
      }
      return `Memperbarui informasi menu "${targetName}"`
    }
    if (log.action === 'CREATE_PRODUCT') {
      return `Menambahkan menu baru "${nv.name || `#${log.entity_id}`}"`
    }
    if (log.action === 'CREATE_COMMISSION_SCHEME') {
      const pct = nv.tenant_share_rate ? `${Math.round(Number(nv.tenant_share_rate) * 100)}%` : ''
      return `Menetapkan bagi hasil tenant ${pct ? `sebesar ${pct}` : ''}`
    }
    if (log.action === 'LOGIN_SUCCESS') return 'Berhasil masuk ke dalam aplikasi'
    if (log.action === 'LOGIN_FAILED') return 'Percobaan masuk gagal (email atau sandi salah)'
    if (log.action === 'UPDATE_PASSWORD') return 'Mengganti kata sandi akun'
    if (log.action === 'UPDATE_PROFILE') return `Mengubah nama akun menjadi "${nv.name || '-'}"`

    return `${meta.label} (${log.entity_type || 'Sistem'} #${log.entity_id || '-'})`
  }

  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      const meta = getActionMeta(log.action)
      const matchCategory = activeCategory === 'ALL' || meta.category === activeCategory
      const q = searchQuery.toLowerCase()
      const actor = String(log.user?.name || log.user_name || '').toLowerCase()
      const summary = buildHumanSummary(log).toLowerCase()
      const matchSearch = !q || actor.includes(q) || summary.includes(q)
      return matchCategory && matchSearch
    })
  }, [logs, activeCategory, searchQuery])

  // Daftar perbandingan perubahan untuk modal detail awam
  const detailComparisonRows = useMemo(() => {
    if (!selectedLog) return []
    const ov = selectedLog.old_value || {}
    const nv = selectedLog.new_value || {}
    const allKeys = Array.from(new Set([...Object.keys(ov), ...Object.keys(nv)]))

    return allKeys.map((key) => ({
      key,
      label: FIELD_LABELS[key] || key.replaceAll('_', ' '),
      oldText: ov[key] !== undefined ? formatHumanValue(key, ov[key]) : '-',
      newText: nv[key] !== undefined ? formatHumanValue(key, nv[key]) : '-',
    }))
  }, [selectedLog])

  const categories = [
    { id: 'ALL', label: 'Semua Aktivitas' },
    { id: 'AUTH', label: 'Login & Akun' },
    { id: 'TRANSACTION', label: 'Transaksi Kasir' },
    { id: 'PRODUCT', label: 'Menu & Produk' },
    { id: 'TENANT', label: 'Tenant & Komisi' },
    { id: 'FINANCE', label: 'Pencairan & Closing' },
  ]

  return (
    <div className="space-y-5">
      {/* Header & Pencarian */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-700" />
            <h2 className="text-lg font-bold text-slate-900">Riwayat Aktivitas Pengguna (Audit Log)</h2>
          </div>
          <p className="text-xs text-slate-500">
            Catatan lengkap setiap aktivitas login, transaksi, perubahan menu, dan pencairan dana.
          </p>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama pengguna atau aktivitas..."
            className="w-64 rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-hidden"
          />
        </div>
      </div>

      {/* Tab Pemisah Kategori Log */}
      <div className="flex flex-wrap items-center gap-2">
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setActiveCategory(cat.id)}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
              activeCategory === cat.id
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Tabel Riwayat Aktivitas */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <tr>
                <th className="px-5 py-3.5 font-bold">Waktu Kejadian</th>
                <th className="px-5 py-3.5 font-bold">Pelaku / Pengguna</th>
                <th className="px-5 py-3.5 font-bold">Jenis Aktivitas</th>
                <th className="px-5 py-3.5 font-bold">Keterangan Aktivitas</th>
                <th className="px-5 py-3.5 font-bold text-right">Rincian</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="px-5 py-4"><div className="h-3.5 w-28 rounded bg-slate-200" /></td>
                    <td className="px-5 py-4"><div className="h-3.5 w-24 rounded bg-slate-200" /></td>
                    <td className="px-5 py-4"><div className="h-5 w-32 rounded-full bg-slate-200" /></td>
                    <td className="px-5 py-4"><div className="h-3.5 w-64 rounded bg-slate-200" /></td>
                    <td className="px-5 py-4"><div className="ml-auto h-7 w-16 rounded bg-slate-200" /></td>
                  </tr>
                ))
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan="5" className="py-12 text-center text-slate-400">
                    Tidak ada catatan aktivitas pada kategori ini.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => {
                  const meta = getActionMeta(log.action)
                  const actorName =
                    log.user?.name || log.user_name || (log.user_id ? `Pengguna #${log.user_id}` : 'Tamu / Sistem')
                  return (
                    <tr key={log.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3.5 text-slate-500 whitespace-nowrap">
                        {log.created_at
                          ? new Date(log.created_at).toLocaleString('id-ID')
                          : '-'}
                      </td>
                      <td className="px-5 py-3.5 font-bold text-slate-800">{actorName}</td>
                      <td className="px-5 py-3.5">
                        <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${meta.badge}`}>
                          {meta.label}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-slate-700">{buildHumanSummary(log)}</td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedLog(log)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Lihat</span>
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

      {/* Modal Rincian Ramah Pengguna Awam (Tanpa JSON Mentah) */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs px-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {getActionMeta(selectedLog.action).label}
                </h3>
                <p className="text-xs text-slate-500">
                  Dilakukan oleh{' '}
                  <strong>
                    {selectedLog.user?.name ||
                      selectedLog.user_name ||
                      (selectedLog.user_id ? `Pengguna #${selectedLog.user_id}` : 'Sistem')}
                  </strong>{' '}
                  pada{' '}
                  {selectedLog.created_at
                    ? new Date(selectedLog.created_at).toLocaleString('id-ID')
                    : '-'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Ringkasan Naratif */}
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs text-emerald-950">
              <p className="font-bold mb-0.5">Ringkasan Kejadian:</p>
              <p>{buildHumanSummary(selectedLog)}</p>
            </div>

            {/* Tabel Perbandingan Data Sebelum vs Sesudah */}
            {detailComparisonRows.length > 0 ? (
              <div className="overflow-hidden rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="px-3.5 py-2.5 font-bold">Informasi</th>
                      <th className="px-3.5 py-2.5 font-bold">Data Lama</th>
                      <th className="px-3.5 py-2.5 font-bold">Data Baru / Tercatat</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {detailComparisonRows.map((row) => (
                      <tr key={row.key}>
                        <td className="px-3.5 py-2.5 font-semibold text-slate-700 capitalize">
                          {row.label}
                        </td>
                        <td className="px-3.5 py-2.5 text-slate-500">{row.oldText}</td>
                        <td className="px-3.5 py-2.5 font-bold text-emerald-800 flex items-center gap-1.5">
                          {row.oldText !== '-' && <ArrowRight className="h-3 w-3 text-slate-400" />}
                          <span>{row.newText}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-center text-xs text-slate-500 py-3">
                Aktivitas ini tidak mengubah data tabel (hanya pencatatan akses sistem).
              </p>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="rounded-xl bg-slate-900 px-5 py-2 text-xs font-bold text-white hover:bg-slate-800"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}