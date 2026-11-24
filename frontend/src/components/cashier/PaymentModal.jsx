import { useState } from 'react'
import { formatRupiah } from '@/utils/currency'
import { Banknote, QrCode, CreditCard, X, CheckCircle2 } from 'lucide-react'

export const PaymentModal = ({
  isOpen,
  onClose,
  onConfirmPayment,
  totalAmount,
  submitting,
}) => {
  const [method, setMethod] = useState('TUNAI')
  const [amountReceived, setAmountReceived] = useState('')
  const [note, setNote] = useState('')

  if (!isOpen) return null

  const numericReceived = method === 'TUNAI' ? parseFloat(amountReceived) || 0 : totalAmount
  const changeAmount = Math.max(0, numericReceived - totalAmount)
  const isInsufficient = method === 'TUNAI' && numericReceived < totalAmount

  const quickCashAmounts = [totalAmount, 50000, 100000, 150000, 200000].filter(
    (val, index, self) => val >= totalAmount && self.indexOf(val) === index
  )

  const handleSubmit = (e) => {
    e.preventDefault()
    if (isInsufficient || submitting) return

    onConfirmPayment({
      method,
      amount_received: numericReceived,
      note: note.trim() || null,
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs px-4">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-6 py-4">
          <h3 className="text-base font-bold text-slate-800">Penyelesaian Pembayaran</h3>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Banner Total Tagihan */}
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
              Total Yang Harus Dibayar
            </span>
            <span className="text-xl font-extrabold text-emerald-800">
              {formatRupiah(totalAmount)}
            </span>
          </div>

          {/* Pilihan Metode Pembayaran sesuai Backend Enum */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
              Pilih Metode Pembayaran
            </label>
            <div className="grid grid-cols-3 gap-3">
              {[
                { id: 'TUNAI', label: 'Tunai', icon: Banknote },
                { id: 'DEBIT_KREDIT_EDC', label: 'Debit', icon: CreditCard },
                { id: 'QRIS_MANUAL', label: 'QRIS', icon: QrCode },
              ].map((item) => {
                const Icon = item.icon
                const active = method === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setMethod(item.id)}
                    className={`flex flex-col items-center justify-center gap-2 rounded-xl border py-3.5 px-2 text-xs font-bold transition-all ${
                      active
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-800 ring-1 ring-emerald-600'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className={`h-6 w-6 ${active ? 'text-emerald-700' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Input Nominal Khusus Tunai */}
          {method === 'TUNAI' && (
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Uang Tunai Diterima (Rp)
                </label>
                <input
                  type="number"
                  required
                  min={totalAmount}
                  step="100"
                  value={amountReceived}
                  onChange={(e) => setAmountReceived(e.target.value)}
                  placeholder="Masukkan nominal uang..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base font-bold text-slate-900 focus:border-emerald-600 focus:outline-hidden"
                />
              </div>

              {/* Tombol Pecahan Cepat */}
              <div className="flex flex-wrap gap-2">
                {quickCashAmounts.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setAmountReceived(String(amt))}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-emerald-600 hover:text-emerald-700"
                  >
                    {amt === totalAmount ? 'Uang Pas' : formatRupiah(amt)}
                  </button>
                ))}
              </div>

              {/* Kalkulasi Kembalian */}
              <div className="flex items-center justify-between border-t border-slate-200 pt-3">
                <span className="text-xs font-semibold text-slate-600">Kembalian</span>
                <span
                  className={`text-base font-extrabold ${
                    isInsufficient ? 'text-red-600' : 'text-emerald-700'
                  }`}
                >
                  {isInsufficient ? 'Nominal Kurang' : formatRupiah(changeAmount)}
                </span>
              </div>
            </div>
          )}

          {/* Catatan Opsional */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Catatan Pembayaran (Opsional)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Contoh: Ref QRIS #1234 atau EDC BCA"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-800 focus:border-emerald-600 focus:outline-hidden"
            />
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={isInsufficient || submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 py-3.5 text-sm font-bold text-white shadow-md hover:bg-emerald-800 disabled:opacity-50"
          >
            {submitting ? (
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : (
              <>
                <CheckCircle2 className="h-5 w-5" />
                <span>Selesaikan & Cetak Struk Resmi</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  )
}