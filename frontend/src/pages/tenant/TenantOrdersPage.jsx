import { useState, useEffect, useMemo, useCallback } from 'react'
import { tenantService } from '@/services/tenantService'
import { formatRupiah } from '@/utils/currency'
import {
  BellRing,
  CheckCircle2,
  Clock,
  RefreshCw,
  Utensils,
  Package,
  Search,
} from 'lucide-react'

export const TenantOrdersPage = () => {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState('PENDING') // ALL | PENDING | DELIVERED
  const [searchTable, setSearchTable] = useState('')
  const [updatingId, setUpdatingId] = useState(null)

  const loadOrders = useCallback(async (withSpinner = true) => {
    if (withSpinner) setLoading(true)
    try {
      const list = await tenantService.getOrders()
      setOrders(Array.isArray(list) ? list : [])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let isMounted = true
    tenantService
      .getOrders()
      .then((list) => {
        if (isMounted) setOrders(Array.isArray(list) ? list : [])
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })

    // Auto-refresh setiap 15 detik agar dapur tenant selalu mendapat pesanan baru
    const interval = setInterval(() => {
      tenantService.getOrders().then((list) => {
        if (isMounted) setOrders(Array.isArray(list) ? list : [])
      })
    }, 15000)

    return () => {
      isMounted = false
      clearInterval(interval)
    }
  }, [])

  const handleMarkDelivered = async (detailId) => {
    setUpdatingId(detailId)
    try {
      await tenantService.markOrderDelivered(detailId)
      setOrders((prev) =>
        prev.map((item) =>
          item.id === detailId ? { ...item, delivery_status: 'DELIVERED' } : item
        )
      )
    } finally {
      setUpdatingId(null)
    }
  }

  const pendingCount = useMemo(
    () => orders.filter((o) => o.delivery_status !== 'DELIVERED').length,
    [orders]
  )

  const filteredOrders = useMemo(() => {
    return orders.filter((item) => {
      const status = item.delivery_status || 'PENDING'
      const matchStatus = filterStatus === 'ALL' || status === filterStatus
      const tableStr = String(item.transaction?.table_number || '').toLowerCase()
      const menuStr = String(item.product_name_snap || '').toLowerCase()
      const query = searchTable.toLowerCase()
      const matchQuery = !query || tableStr.includes(query) || menuStr.includes(query)
      return matchStatus && matchQuery
    })
  }, [orders, filterStatus, searchTable])

  return (
    <div className="space-y-6">
      {/* Header & Kontrol */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg font-bold text-slate-900">Daftar Pesanan Masuk</h2>
            {pendingCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                <BellRing className="h-3.5 w-3.5" />
                {pendingCount} Perlu Diantar
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Pantau pesanan menu Anda beserta nomor meja tujuan secara real-time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Pencarian Meja / Menu */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTable}
              onChange={(e) => setSearchTable(e.target.value)}
              placeholder="Cari meja atau menu..."
              className="rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-hidden"
            />
          </div>

          <button
            type="button"
            onClick={() => loadOrders(true)}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-emerald-700' : ''}`} />
            <span>Segarkan</span>
          </button>
        </div>
      </div>

      {/* Filter Tab Status Pengantaran */}
      <div className="flex items-center gap-2">
        {[
          { id: 'PENDING', label: `Belum Diantar (${pendingCount})` },
          { id: 'DELIVERED', label: 'Sudah Diantar' },
          { id: 'ALL', label: 'Semua Pesanan' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilterStatus(tab.id)}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
              filterStatus === tab.id
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Grid Kartu Pesanan */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 animate-pulse">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="h-8 w-20 rounded-xl bg-slate-200" />
                <div className="h-5 w-16 rounded-full bg-slate-200" />
              </div>
              <div className="space-y-2">
                <div className="h-4 w-20 rounded bg-slate-200" />
                <div className="h-5 w-44 rounded bg-slate-200" />
                <div className="h-3 w-28 rounded bg-slate-200" />
              </div>
              <div className="h-10 w-full rounded-xl bg-slate-100 pt-3" />
            </div>
          ))}
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center shadow-xs">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600/40 mb-2" />
          <p className="text-sm font-semibold text-slate-600">Tidak ada antrean pesanan</p>
          <p className="mt-1 text-xs text-slate-400">
            Pesanan baru dari kasir akan otomatis tampil di sini.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredOrders.map((item) => {
            const isDelivered = item.delivery_status === 'DELIVERED'
            const isTakeaway = item.order_type === 'TAKEAWAY'
            const tableNum = item.transaction?.table_number || '-'
            const custName = item.transaction?.customer_name || 'Umum'
            const payStatus = item.transaction?.payment_status || 'PAID'
            const timeStr = item.created_at
              ? new Date(item.created_at).toLocaleTimeString('id-ID', {
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : '--:--'

            return (
              <div
                key={item.id}
                className={`flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-xs transition-all ${
                  isDelivered
                    ? 'border-slate-200 opacity-75'
                    : 'border-amber-300 ring-1 ring-amber-200/60'
                }`}
              >
                <div>
                  {/* Baris Atas: Nomor Meja & Status Bayar */}
                  <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                      <span className="rounded-xl bg-slate-900 px-3 py-1.5 text-sm font-extrabold text-white">
                        Meja {tableNum}
                      </span>
                      <div>
                        <p className="text-xs font-bold text-slate-800">{custName}</p>
                        <p className="flex items-center gap-1 text-[11px] text-slate-400">
                          <Clock className="h-3 w-3" />
                          {timeStr} • {item.transaction?.transaction_no}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        payStatus === 'PAID'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {payStatus === 'PAID' ? 'LUNAS' : 'OPEN BILL'}
                    </span>
                  </div>

                  {/* Detail Menu & Kuantitas */}
                  <div className="mt-4 flex items-start justify-between gap-3">
                    <div>
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold ${
                          isTakeaway
                            ? 'bg-orange-100 text-orange-800'
                            : 'bg-sky-100 text-sky-800'
                        }`}
                      >
                        {isTakeaway ? (
                          <>
                            <Package className="h-3 w-3" /> TAKEAWAY
                          </>
                        ) : (
                          <>
                            <Utensils className="h-3 w-3" /> DINE IN
                          </>
                        )}
                      </span>
                      <h3 className="mt-2 text-base font-bold text-slate-900">
                        {item.product_name_snap}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Hak Tenant: {formatRupiah(item.tenant_share_amount)}
                      </p>
                    </div>

                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 border border-emerald-200 text-base font-extrabold text-emerald-800">
                      {item.quantity}x
                    </div>
                  </div>
                </div>

                {/* Tombol Aksi Pengantaran */}
                <div className="mt-5 pt-3 border-t border-slate-100">
                  {isDelivered ? (
                    <div className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-100 py-2.5 text-xs font-bold text-slate-500">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      <span>Sudah Diantar ke Meja</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={updatingId === item.id}
                      onClick={() => handleMarkDelivered(item.id)}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-800 disabled:opacity-50 transition-colors"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>
                        {updatingId === item.id ? 'Memproses...' : 'Tandai Sudah Diantar'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}