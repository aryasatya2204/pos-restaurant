import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useAuth } from '@/hooks/useAuth'
import { LogOut, Menu } from 'lucide-react'
import { LiveClock } from './LiveClock'
import { LogoutModal } from './LogoutModal'

export const Header = ({ toggleSidebar, title }) => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  useDocumentTitle()
  const [isLogoutOpen, setIsLogoutOpen] = useState(false)

  const handleGoToProfile = () => {
    if (user?.role === 'ADMIN') navigate('/admin/profile')
    else if (user?.role === 'TENANT') navigate('/tenant/profile')
    else navigate('/cashier/profile')
  }
  
  const getInitials = (name) => {
    if (!name) return 'U'
    const parts = name.trim().split(' ')
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase()
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase()
  }

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-gray-200 bg-white px-4 shadow-xs">
        <div className="flex items-center gap-3">
          {toggleSidebar && (
            <button
              onClick={toggleSidebar}
              className="rounded-lg p-2 text-gray-600 hover:bg-gray-100 focus:outline-hidden"
              title="Buka/Tutup Sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>
          )}
          <h1 className="text-lg font-semibold text-gray-800">{title || 'Dashboard'}</h1>
        </div>

        <div className="flex items-center gap-4">
          {/* Jam Real-time dengan Detik */}
          <LiveClock />

          {/* Info User & Avatar Inisial */}
          <button
            type="button"
            onClick={handleGoToProfile}
            title="Klik untuk pengaturan profil & kata sandi"
            className="flex items-center gap-3 rounded-xl px-2.5 py-1.5 text-left transition-colors hover:bg-slate-100"
          >
            <div className="text-right hidden sm:block">
              <p className="text-sm font-medium text-gray-900">{user?.name || 'Pengguna'}</p>
              <span className="inline-block rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                {user?.role || 'ROLE'}
              </span>
            </div>

            <div className="flex h-10 w-10 aspect-square shrink-0 items-center justify-center rounded-full bg-emerald-700 font-semibold text-white shadow-xs">
              {getInitials(user?.name)}
            </div>
          </button>

          {/* Tombol Keluar (Memicu Pop-Up) */}
          <button
            onClick={() => setIsLogoutOpen(true)}
            className="flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 hover:text-red-700 transition-colors"
            title="Keluar dari akun"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden md:inline">Keluar</span>
          </button>
        </div>
      </header>

      {/* Pop-up Konfirmasi Logout */}
      <LogoutModal
        isOpen={isLogoutOpen}
        onClose={() => setIsLogoutOpen(false)}
        onConfirm={logout}
      />
    </>
  )
}