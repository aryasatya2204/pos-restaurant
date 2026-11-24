import { formatRupiah } from '@/utils/currency'
import { X, ArrowRight } from 'lucide-react'

export const PreBillModal = ({
  isOpen,
  onClose,
  onProceedToPayment,
  items,
  tableNumber,
  customerName,
  totalAmount,
}) => {
  if (!isOpen) return null

  const baseMenuAmount = totalAmount * 0.9
  const inclusiveTaxAmount = totalAmount * 0.1

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
      <div className="flex max-h-[90vh] w-full max-w-md flex-col rounded-xl bg-white shadow-2xl border border-black overflow-hidden">
        <div className="flex items-center justify-between border-b border-black bg-white px-5 py-3.5">
          <h3 className="text-sm font-bold text-black">Pratinjau Tagihan (Pre-Bill)</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-black hover:bg-neutral-200 rounded"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Kertas Struk Hitam-Putih */}
        <div className="flex-1 overflow-y-auto p-6 bg-neutral-100">
          <div className="mx-auto border border-black bg-white p-5 font-mono text-xs text-black">
            <div className="text-center border-b border-dashed border-black pb-3">
              <p className="font-bold text-sm tracking-wide">MULTI TENANT RESTORAN</p>
              <p className="mt-1 text-[11px] font-bold">TAGIHAN SEMENTARA</p>
            </div>

            <div className="mt-3 space-y-1 border-b border-dashed border-black pb-3 text-[11px]">
              <div className="flex justify-between">
                <span>Nomor Meja</span>
                <span className="font-bold">{tableNumber || '-'}</span>
              </div>
              <div className="flex justify-between">
                <span>Pelanggan</span>
                <span>{customerName || 'Umum'}</span>
              </div>
              <div className="flex justify-between">
                <span>Waktu</span>
                <span>{new Date().toLocaleString('id-ID')}</span>
              </div>
            </div>

            <div className="mt-3 space-y-2 border-b border-dashed border-black pb-3">
              {items.map((item, idx) => (
                <div key={`${item.product_id}-${item.order_type}-${idx}`}>
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-bold">
                      {item.name} ({item.order_type === 'TAKEAWAY' ? 'Takeaway' : 'Dine-In'})
                    </span>
                    <span className="font-bold">
                      {formatRupiah(item.price * item.quantity)}
                    </span>
                  </div>
                  <div className="text-[11px]">
                    {item.quantity} x {formatRupiah(item.price)}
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
                <span>TOTAL TAGIHAN</span>
                <span>{formatRupiah(totalAmount)}</span>
              </div>
            </div>

            <p className="mt-4 text-center text-[10px]">
              Mohon periksa kembali pesanan Anda sebelum pembayaran.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-black bg-white px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-black px-4 py-2.5 text-xs font-bold text-black hover:bg-neutral-100"
          >
            Ubah Pesanan
          </button>
          <button
            type="button"
            onClick={onProceedToPayment}
            className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-black py-2.5 text-xs font-bold text-white hover:bg-neutral-800"
          >
            <span>Lanjut Pembayaran</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  )
}