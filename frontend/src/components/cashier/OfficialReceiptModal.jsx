import { formatRupiah } from '@/utils/currency'
import { Plus } from 'lucide-react'

export const OfficialReceiptModal = ({ transaction, onClose }) => {
  if (!transaction) return null

  const totalAmount = Number(transaction.total_amount || 0)
  const baseMenuAmount = totalAmount * 0.9
  const inclusiveTaxAmount = totalAmount * 0.1

  const methodLabels = {
    TUNAI: 'Tunai',
    DEBIT_KREDIT_EDC: 'Debit',
    QRIS_MANUAL: 'QRIS',
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
      <div className="flex max-h-[92vh] w-full max-w-md flex-col rounded-xl bg-white shadow-2xl border border-black overflow-hidden">
        <div className="border-b border-black bg-white px-5 py-3.5 text-center text-black">
          <h3 className="text-sm font-bold uppercase tracking-wider">Struk Pembayaran Resmi</h3>
        </div>

        <div className="flex-1 overflow-y-auto p-6 bg-neutral-100">
          <div className="mx-auto border border-black bg-white p-5 font-mono text-xs text-black">
            <div className="text-center border-b border-dashed border-black pb-3">
              <p className="font-bold text-sm">MULTI TENANT RESTORAN</p>
              <p className="mt-0.5 text-[11px]">BUKTI PEMBAYARAN SAH</p>
            </div>

            <div className="mt-3 space-y-1 border-b border-dashed border-black pb-3 text-[11px]">
              <div className="flex justify-between">
                <span>No. Transaksi</span>
                <span className="font-bold">{transaction.transaction_no}</span>
              </div>
              <div className="flex justify-between">
                <span>Meja / Pelanggan</span>
                <span>
                  Meja {transaction.table_number || '-'} ({transaction.customer_name || 'Umum'})
                </span>
              </div>
              <div className="flex justify-between">
                <span>Kasir</span>
                <span>{transaction.cashier_name || '-'}</span>
              </div>
              <div className="flex justify-between">
                <span>Waktu</span>
                <span>
                  {transaction.transaction_date
                    ? new Date(transaction.transaction_date).toLocaleString('id-ID')
                    : new Date().toLocaleString('id-ID')}
                </span>
              </div>
            </div>

            <div className="mt-3 space-y-2 border-b border-dashed border-black pb-3">
              {transaction.details?.map((item) => (
                <div key={item.id}>
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-bold">
                      {item.product_name} ({item.order_type === 'TAKEAWAY' ? 'Takeaway' : 'Dine-In'})
                    </span>
                    <span className="font-bold">{formatRupiah(item.subtotal)}</span>
                  </div>
                  <div className="text-[11px]">
                    {item.quantity} x {formatRupiah(item.unit_price)} - {item.tenant_name}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-3 space-y-1 text-[11px]">
              <div className="flex justify-between">
                <span>Subtotal Menu (90%)</span>
                <span>{formatRupiah(baseMenuAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span>Pajak Inklusif (10%)</span>
                <span>{formatRupiah(inclusiveTaxAmount)}</span>
              </div>
              <div className="flex justify-between border-t border-black pt-2 text-sm font-bold">
                <span>TOTAL BAYAR</span>
                <span>{formatRupiah(totalAmount)}</span>
              </div>

              {transaction.payment && (
                <div className="mt-2 border-t border-dashed border-black pt-2 space-y-1">
                  <div className="flex justify-between">
                    <span>Metode Bayar</span>
                    <span className="font-bold">
                      {methodLabels[transaction.payment.method] || transaction.payment.method}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Diterima</span>
                    <span>{formatRupiah(transaction.payment.amount_received)}</span>
                  </div>
                  <div className="flex justify-between font-bold">
                    <span>Kembalian</span>
                    <span>{formatRupiah(transaction.payment.change_amount)}</span>
                  </div>
                </div>
              )}
            </div>

            <p className="mt-4 text-center text-[10px]">
              Terima kasih atas kunjungan Anda!
            </p>
          </div>
        </div>

        <div className="border-t border-black bg-white px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-black py-3 text-xs font-bold text-white hover:bg-neutral-800"
          >
            <Plus className="h-4 w-4" />
            <span>Transaksi Baru</span>
          </button>
        </div>
      </div>
    </div>
  )
}