export const formatRupiah = (amount) => {
  const numericValue = typeof amount === 'string' ? parseFloat(amount) : amount
  if (isNaN(numericValue)) return 'Rp 0,00'

  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numericValue)
}