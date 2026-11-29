import { useState } from 'react'
import { formatRupiah } from '@/utils/currency'
import { X, ArrowUpRight } from 'lucide-react'

export const WithdrawalModal = ({ isOpen, onClose, onSubmit, availableBalance, submitting }) => {
  const [amount, setAmount] = useState('')
  const [bankInfo, setBankInfo] = useState('')
  const [note, setNote] = useState('')

  if (!isOpen) return null

  const numericAmount = parseFloat(amount) || 0
  const isInvalid =
    numericAmount < 10000 || numericAmount > availableBalance || !bankInfo.trim()

  const handleSubmit = (e) => {
    e.preventDefault()
    if (isInvalid || submitting) return

    const cleanBank = bankInfo.trim()
    const cleanNote = note.trim()

    onSubmit({
      amount: numericAmount,
      bank_account: cleanBank,
      destination_info: cleanNote ? `${cleanBank} (${cleanNote})` : cleanBank,
      note: cleanNote || null,
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs px-4">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-6 py-4">
          <h3 className="text-base font-bold text-slate-800">Ajukan Pencairan Dana</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-800">Saldo Tersedia</span>
            <span className="text-base font-extrabold text-emerald-800">
              {formatRupiah(availableBalance)}
            </span>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Nominal Pencairan (Rp) *
            </label>
            <input
              type="number"
              required
              min="10000"
              max={availableBalance}
              step="1000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Contoh: 100000"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-bold text-slate-900 focus:border-emerald-600 focus:outline-hidden"
            />
            {numericAmount > availableBalance && (
              <p className="mt-1 text-xs text-red-600">
                Nominal melebihi saldo yang tersedia.
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
              Rekening Tujuan (Bank & No. Rekening) *
            </label>
            <input
              type="text"
              required
              value={bankInfo}
              onChange={(e) => setBankInfo(e.target.value)}
              placeholder="Contoh: BCA - 8420123456 a.n. Dapur Utama"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-800 focus:border-emerald-600 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Catatan (Opsional)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Keterangan tambahan..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-800 focus:border-emerald-600 focus:outline-hidden"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isInvalid || submitting}
              className="flex items-center gap-1.5 rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-50"
            >
              <ArrowUpRight className="h-4 w-4" />
              <span>{submitting ? 'Mengirim...' : 'Kirim Pengajuan'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}