import { useState } from 'react'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import logoImg from '@/assets/logo.png'
import { LogOut, ArrowLeft } from 'lucide-react'
import { LiveClock } from '@/components/common/LiveClock'
import { LogoutModal } from '@/components/common/LogoutModal'

export const CashierLayout = () => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  useDocumentTitle()
  const [isLogoutOpen, setIsLogoutOpen] = useState(false)

  const isProfilePage = location.pathname === '/cashier/profile'

  const getInitials = (name) => {
    if (!name) return 'K'
    const parts = name.trim().split(' ')
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase()
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase()
  }

  return (
    <>
      <div className="h-screen w-screen overflow-hidden bg-slate-100 flex flex-col">
        {/* Topbar Ringkas Kasir POS */}
        <header className="flex h-14 w-full items-center justify-between border-b border-gray-200 bg-white px-6 shadow-xs shrink-0">
          <div className="flex items-center gap-3">
            <img
              src={logoImg}
              alt="Logo"
              className="h-9 w-9 aspect-square rounded-full object-cover shrink-0 cursor-pointer"
              onClick={() => navigate('/cashier')}
            />
            <h1 className="text-base font-bold text-gray-800 tracking-tight">
              KASIR MULTI TENANT POS
            </h1>
            {isProfilePage && (
              <button
                type="button"
                onClick={() => navigate('/cashier')}
                className="ml-2 flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Kembali ke Kasir</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-4">
            {/* Jam Real-time dengan Detik */}
            <LiveClock />

            {/* Tombol Profil & Ganti Password Kasir */}
            <button
              type="button"
              onClick={() => navigate('/cashier/profile')}
              title="Klik untuk pengaturan profil & kata sandi"
              className="flex items-center gap-2.5 rounded-xl px-2.5 py-1 transition-colors hover:bg-slate-100"
            >
              <span className="text-xs font-semibold text-slate-500 hidden sm:inline">Kasir:</span>
              <span className="text-sm font-semibold text-slate-800">{user?.name || 'Kasir'}</span>
              <div className="flex h-8 w-8 aspect-square shrink-0 items-center justify-center rounded-full bg-emerald-700 text-xs font-bold text-white">
                {getInitials(user?.name)}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setIsLogoutOpen(true)}
              className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-2.5 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
              title="Keluar"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden md:inline">Keluar</span>
            </button>
          </div>
        </header>

        {/* Main Workspace POS */}
        <main className={`flex-1 ${isProfilePage ? 'overflow-y-auto p-6' : 'overflow-hidden p-3'}`}>
          <Outlet />
        </main>
      </div>

      {/* Pop-up Konfirmasi Logout */}
      <LogoutModal
        isOpen={isLogoutOpen}
        onClose={() => setIsLogoutOpen(false)}
        onConfirm={logout}
      />
    </>
  )
}