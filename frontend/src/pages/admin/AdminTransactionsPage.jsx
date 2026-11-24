import { useState, useEffect, useMemo } from 'react'
import { adminService } from '@/services/adminService'
import { formatRupiah } from '@/utils/currency'
import { Search, Eye, X, Receipt } from 'lucide-react'
import { TableSkeletonRows } from '@/components/common/Skeleton'

export const AdminTransactionsPage = () => {
  const [transactions, setTransactions] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [selectedTx, setSelectedTx] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true
    adminService
      .getTransactions()
      .then((list) => {
        if (isMounted) setTransactions(Array.isArray(list) ? list : [])
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [])

  const filteredTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      const q = searchQuery.toLowerCase()
      const matchSearch =
        !q ||
        String(tx.transaction_no || '').toLowerCase().includes(q) ||
        String(tx.table_number || '').toLowerCase().includes(q) ||
        String(tx.customer_name || '').toLowerCase().includes(q)

      const payStatus = tx.payment_status || 'PAID'
      const matchStatus = statusFilter === 'ALL' || payStatus === statusFilter
      return matchSearch && matchStatus
    })
  }, [transactions, searchQuery, statusFilter])

  // Kalkulasi pecahan bagian keuangan untuk drawer detail
  const selectedFinancialSplit = useMemo(() => {
    if (!selectedTx) return { total: 0, tenantShare: 0, restaurantShare: 0 }
    const details = selectedTx.details || []
    const tenantShare = details.reduce((s, d) => s + Number(d.tenant_share_amount || 0), 0)
    const restaurantShare = details.reduce(
      (s, d) => s + Number(d.restaurant_share_amount || 0),
      0
    )
    return {
      total: Number(selectedTx.total_amount || 0),
      tenantShare,
      restaurantShare,
    }
  }, [selectedTx])

  return (
    <div className="flex gap-4 items-start">
      {/* Tabel Utama Transaksi */}
      <div className="flex-1 rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Daftar Transaksi POS</h2>
            <p className="text-xs text-slate-500">
              Pantau seluruh transaksi kasir beserta pembagian hasil tenant & restoran.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari No. TRX / Meja..."
                className="rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-hidden"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-emerald-600 focus:outline-hidden"
            >
              <option value="ALL">Semua Status</option>
              <option value="PAID">Lunas (PAID)</option>
              <option value="UNPAID">Belum Bayar (UNPAID)</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <tr>
                <th className="px-5 py-3.5 font-bold">No. Transaksi</th>
                <th className="px-5 py-3.5 font-bold">Waktu</th>
                <th className="px-5 py-3.5 font-bold">Meja</th>
                <th className="px-5 py-3.5 font-bold">Metode Bayar</th>
                <th className="px-5 py-3.5 font-bold text-right">Total Nominal</th>
                <th className="px-5 py-3.5 font-bold text-center">Status</th>
                <th className="px-5 py-3.5 font-bold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <TableSkeletonRows rows={7} cols={7} />
              ) : filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-slate-400">
                    Tidak ada transaksi ditemukan.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((tx) => {
                  const isSelected = selectedTx?.id === tx.id
                  return (
                    <tr
                      key={tx.id}
                      className={isSelected ? 'bg-emerald-50/70' : 'hover:bg-slate-50'}
                    >
                      <td className="px-5 py-3.5 font-mono font-bold text-slate-800">
                        {tx.transaction_no}
                      </td>
                      <td className="px-5 py-3.5 text-slate-500">
                        {tx.transaction_date
                          ? new Date(tx.transaction_date).toLocaleString('id-ID')
                          : '-'}
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-slate-800">
                        Meja {tx.table_number || '-'}
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">
                        {tx.payment?.method || '-'}
                      </td>
                      <td className="px-5 py-3.5 text-right font-extrabold text-slate-900">
                        {formatRupiah(tx.total_amount)}
                      </td>
                      <td className="px-5 py-3.5 text-center">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            tx.payment_status === 'UNPAID'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {tx.payment_status || 'PAID'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedTx(tx)}
                          className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-sky-700"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Detail</span>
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

      {/* Side Drawer Rincian Transaksi & Bagian Keuangan (Mengikuti image_7922b4.png) */}
      {selectedTx && (
        <aside className="w-96 shrink-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-lg">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Receipt className="h-4 w-4 text-emerald-700" />
              <h3 className="text-sm font-bold text-slate-900">
                Detail #{selectedTx.transaction_no}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setSelectedTx(null)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 space-y-1 text-xs text-slate-600 border-b border-slate-100 pb-3">
            <div className="flex justify-between">
              <span>Status Bayar:</span>
              <span className="font-bold text-emerald-700">
                {selectedTx.payment_status || 'PAID'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Meja / Pelanggan:</span>
              <span className="font-semibold">
                Meja {selectedTx.table_number || '-'} ({selectedTx.customer_name || 'Umum'})
              </span>
            </div>
            <div className="flex justify-between">
              <span>Kasir:</span>
              <span>{selectedTx.cashier_name || '-'}</span>
            </div>
          </div>

          {/* Daftar Produk */}
          <div className="mt-3">
            <p className="text-[11px] font-bold uppercase text-slate-400 mb-2">
              Daftar Produk
            </p>
            <div className="max-h-56 overflow-y-auto space-y-2.5 pr-1">
              {(selectedTx.details || []).map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between rounded-xl bg-slate-50 p-2.5 text-xs"
                >
                  <div>
                    <p className="font-bold text-slate-800">{item.product_name}</p>
                    <p className="text-[11px] text-slate-500">
                      {item.tenant_name} • {item.quantity}x ({item.order_type || 'DINE_IN'})
                    </p>
                  </div>
                  <span className="font-bold text-slate-900">
                    {formatRupiah(item.subtotal)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Bagian Keuangan (Split Revenue) */}
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 space-y-2 text-xs">
            <p className="font-bold text-emerald-900">Bagian Keuangan</p>
            <div className="flex justify-between text-slate-700">
              <span>Total Transaksi</span>
              <span className="font-bold">{formatRupiah(selectedFinancialSplit.total)}</span>
            </div>
            <div className="flex justify-between text-slate-700">
              <span>Hak Tenant (Tenant Share)</span>
              <span className="font-bold text-amber-800">
                {formatRupiah(selectedFinancialSplit.tenantShare)}
              </span>
            </div>
            <div className="flex justify-between border-t border-emerald-200 pt-2 text-emerald-900 font-extrabold">
              <span>Pendapatan Restoran</span>
              <span>{formatRupiah(selectedFinancialSplit.restaurantShare)}</span>
            </div>
          </div>
        </aside>
      )}
    </div>
  )
}