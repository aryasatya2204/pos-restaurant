import { formatRupiah } from '@/utils/currency'
import { PlusCircle, Clock, UtensilsCrossed, RefreshCw } from 'lucide-react'

export const HeldOrdersSidebar = ({
  unpaidOrders,
  activeTransactionId,
  onSelectOrder,
  onNewOrder,
  onRefresh,
  loading,
}) => {
  return (
    <aside className="flex w-64 shrink-0 flex-col rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
      {/* Header & Tombol Pesanan Baru */}
      <div className="border-b border-slate-100 p-3.5">
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Meja Aktif ({unpaidOrders.length})
          </span>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-emerald-700 transition-colors"
            title="Segarkan Daftar Meja"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        <button
          type="button"
          onClick={onNewOrder}
          className={`flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition-all ${
            activeTransactionId === null
              ? 'bg-emerald-700 text-white shadow-sm'
              : 'border border-emerald-600 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
          }`}
        >
          <PlusCircle className="h-4 w-4" />
          <span>Pesanan Baru</span>
        </button>
      </div>

      {/* Daftar Pesanan Tertahan (UNPAID) */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {unpaidOrders.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center px-3">
            <UtensilsCrossed className="h-8 w-8 text-slate-300 mb-2" />
            <p className="text-xs font-medium text-slate-400">
              Belum ada pesanan meja yang ditahan
            </p>
          </div>
        ) : (
          unpaidOrders.map((order) => {
            const isSelected = activeTransactionId === order.id
            const itemCount = order.details?.reduce((acc, d) => acc + d.quantity, 0) || 0
            const timeLabel = order.created_at
              ? new Date(order.created_at).toLocaleTimeString('id-ID', {
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : '--:--'

            return (
              <button
                key={order.id}
                type="button"
                onClick={() => onSelectOrder(order)}
                className={`w-full text-left rounded-xl border p-3 transition-all ${
                  isSelected
                    ? 'border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-600'
                    : 'border-slate-200 bg-white hover:border-emerald-300 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center rounded-md bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">
                    Meja {order.table_number || '-'}
                  </span>
                  <span className="flex items-center gap-1 text-[11px] text-slate-400">
                    <Clock className="h-3 w-3" />
                    {timeLabel}
                  </span>
                </div>

                <p className="mt-1.5 truncate text-xs font-semibold text-slate-800">
                  {order.customer_name || 'Pelanggan Umum'}
                </p>

                <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-1.5 text-xs">
                  <span className="text-slate-500">{itemCount} item</span>
                  <span className="font-bold text-emerald-700">
                    {formatRupiah(order.total_amount)}
                  </span>
                </div>
              </button>
            )
          })
        )}
      </div>
    </aside>
  )
}