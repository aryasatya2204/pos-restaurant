import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from '@/context/AuthProvider'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { ROLES } from '@/config/constants'

import { LoginPage } from '@/pages/auth/LoginPage'
import { AdminLayout } from '@/layouts/AdminLayout'
import { TenantLayout } from '@/layouts/TenantLayout'
import { CashierLayout } from '@/layouts/CashierLayout'
import { CashierPOSPage } from '@/pages/cashier/CashierPOSPage'
import { TenantOrdersPage } from '@/pages/tenant/TenantOrdersPage'
import { TenantDashboardPage } from '@/pages/tenant/TenantDashboardPage'
import { TenantProductsPage } from '@/pages/tenant/TenantProductsPage'
import { TenantBalancePage } from '@/pages/tenant/TenantBalancePage'
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage'
import { AdminTransactionsPage } from '@/pages/admin/AdminTransactionsPage'
import { AdminTenantsPage } from '@/pages/admin/AdminTenantsPage'
import { AdminConfigPage } from '@/pages/admin/AdminConfigPage'
import { AdminRankingPage } from '@/pages/admin/AdminRankingPage'
import { AdminWithdrawalsPage } from '@/pages/admin/AdminWithdrawalsPage'
import { AdminReconciliationPage } from '@/pages/admin/AdminReconciliationPage'
import { AdminAuditLogPage } from '@/pages/admin/AdminAuditLogPage'
import { ProfilePage } from '@/pages/common/ProfilePage'

// Placeholder views internal
// const CashierPOS = () => <div className="p-4 bg-white rounded-xl shadow-xs">Interface POS Kasir Aktif</div>
// const TenantDashboard = () => <div className="p-4 bg-white rounded-xl shadow-xs">Dashboard Performa Tenant</div>
// const AdminDashboard = () => <div className="p-4 bg-white rounded-xl shadow-xs">Ringkasan Sistem Administrator</div>
const Unauthorized = () => <div className="p-8 text-center text-xl font-bold text-red-600">403 - Akses Ditolak</div>

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Route */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/unauthorized" element={<Unauthorized />} />

          {/* Protected Routes: KASIR */}
          <Route element={<ProtectedRoute allowedRoles={[ROLES.KASIR, ROLES.ADMIN]} />}>
            <Route element={<CashierLayout />}>
              <Route path="/cashier" element={<CashierPOSPage />} />
              <Route path="/cashier/profile" element={<ProfilePage />} />
            </Route>
          </Route>

          {/* Protected Routes: TENANT */}
          <Route element={<ProtectedRoute allowedRoles={[ROLES.TENANT]} />}>
            <Route element={<TenantLayout />}>
              <Route path="/tenant" element={<Navigate to="/tenant/orders" replace />} />
              <Route path="/tenant/orders" element={<TenantOrdersPage />} />
              <Route path="/tenant/dashboard" element={<TenantDashboardPage />} />
              <Route path="/tenant/products" element={<TenantProductsPage />} />
              <Route path="/tenant/balance" element={<TenantBalancePage />} />
              <Route path="/tenant/profile" element={<ProfilePage />} />
            </Route>
          </Route>

          {/* Protected Routes: ADMIN */}
          <Route element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]} />}>
            <Route element={<AdminLayout />}>
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="/admin/transactions" element={<AdminTransactionsPage />} />
              <Route path="/admin/tenants" element={<AdminTenantsPage />} />
              <Route path="/admin/config" element={<AdminConfigPage />} />
              <Route path="/admin/ranking" element={<AdminRankingPage />} />
              <Route path="/admin/withdrawals" element={<AdminWithdrawalsPage />} />
              <Route path="/admin/reconciliation" element={<AdminReconciliationPage />} />
              <Route path="/admin/system" element={<AdminAuditLogPage />} />
              <Route path="/admin/profile" element={<ProfilePage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}