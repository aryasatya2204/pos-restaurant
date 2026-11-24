export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1'

export const ROLES = {
  ADMIN: 'ADMIN',
  KASIR: 'KASIR',
  TENANT: 'TENANT',
}

export const PERFORMANCE_LABELS = {
  HIJAU: { label: 'HIJAU', bg: 'bg-green-100', text: 'text-green-800', border: 'border-green-400' },
  KUNING: { label: 'KUNING', bg: 'bg-yellow-100', text: 'text-yellow-800', border: 'border-yellow-400' },
  MERAH: { label: 'MERAH', bg: 'bg-red-100', text: 'text-red-800', border: 'border-red-400' },
  NONE: { label: 'NONE', bg: 'bg-gray-100', text: 'text-gray-800', border: 'border-gray-400' },
}