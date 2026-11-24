import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { ROLES } from '@/config/constants'
import logoImg from '@/assets/logo.png'
import {
  LayoutDashboard,
  Store,
  Utensils,
  Wallet,
  ArrowUpRight,
  Trophy,
  FileSpreadsheet,
  ShieldCheck,
  ChevronLeft,
  BellRing,
  Receipt,
  Percent,
} from 'lucide-react'

export const Sidebar = ({ isCollapsed, toggleCollapse }) => {
  const { user } = useAuth()
  const location = useLocation()

  const adminNav = [
    { name: 'Dashboard', path: '/admin', icon: LayoutDashboard },
    { name: 'Transaksi', path: '/admin/transactions', icon: Receipt },
    { name: 'Kelola Tenant', path: '/admin/tenants', icon: Store },
    { name: 'Komisi & Potongan', path: '/admin/config', icon: Percent },
    { name: 'Target & Peringkat', path: '/admin/ranking', icon: Trophy },
    { name: 'Persetujuan Pencairan', path: '/admin/withdrawals', icon: ArrowUpRight },
    { name: 'Rekonsiliasi & Closing', path: '/admin/reconciliation', icon: FileSpreadsheet },
    { name: 'Audit Log', path: '/admin/system', icon: ShieldCheck },
  ]

  const tenantNav = [
    { name: 'Pesanan Masuk', path: '/tenant/orders', icon: BellRing },
    { name: 'Dashboard & Laporan', path: '/tenant/dashboard', icon: LayoutDashboard },
    { name: 'Kelola Menu', path: '/tenant/products', icon: Utensils },
    { name: 'Saldo & Pencairan', path: '/tenant/balance', icon: Wallet },
  ]

  const navItems = user?.role === ROLES.ADMIN ? adminNav : tenantNav

  return (
    <aside
      className={`fixed top-0 left-0 z-40 h-screen bg-slate-900 text-slate-200 transition-all duration-300 flex flex-col justify-between ${
        isCollapsed ? 'w-20' : 'w-64'
      }`}
    >
      <div>
        {/* Header Sidebar */}
        <div
          className={`flex h-16 items-center border-b border-slate-800 px-4 ${
            isCollapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          {/* Logo clickable untuk maximize saat mode ciut */}
          <button
            type="button"
            onClick={isCollapsed ? toggleCollapse : undefined}
            title={isCollapsed ? 'Perbesar Sidebar' : 'Multi Tenant POS'}
            className={`flex items-center gap-3 overflow-hidden focus:outline-hidden ${
              isCollapsed ? 'cursor-pointer hover:opacity-90 transition-opacity' : 'cursor-default'
            }`}
          >
            <img
              src={logoImg}
              alt="Logo Restoran"
              className="h-10 w-10 aspect-square rounded-full object-cover shrink-0 border border-slate-700"
            />
            {!isCollapsed && (
              <span className="font-bold text-white whitespace-nowrap text-sm tracking-wide">
                MULTI TENANT POS
              </span>
            )}
          </button>

          {/* Tombol ciutkan hanya tampil saat sidebar terbuka */}
          {!isCollapsed && (
            <button
              type="button"
              onClick={toggleCollapse}
              title="Kecilkan Sidebar"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Menu Navigasi */}
        <nav className="mt-4 space-y-1 px-3">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = location.pathname === item.path
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center rounded-xl py-2.5 text-sm font-medium transition-colors ${
                  isCollapsed ? 'justify-center px-0' : 'gap-3 px-3'
                } ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-md'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
                }`}
                title={isCollapsed ? item.name : ''}
              >
                <Icon className="h-5 w-5 shrink-0" />
                {!isCollapsed && <span className="truncate">{item.name}</span>}
              </Link>
            )
          })}
        </nav>
      </div>

      {/* Footer Sidebar */}
      {!isCollapsed && (
        <div className="border-t border-slate-800 p-4">
          <div className="rounded-lg bg-slate-800 p-3 text-xs text-slate-400">
            <p className="font-semibold text-slate-200">{user?.tenant_name || 'Restoran Utama'}</p>
            <p className="mt-0.5">Sistem Kasir Aktif</p>
          </div>
        </div>
      )}
    </aside>
  )
}