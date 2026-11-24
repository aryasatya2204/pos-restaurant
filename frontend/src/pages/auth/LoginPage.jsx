import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import logoImg from '@/assets/logo.png'
import { ROLES } from '@/config/constants'
import { Lock, Mail, Eye, EyeOff, LogIn } from 'lucide-react'

export const LoginPage = () => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [loadingSubmit, setLoadingSubmit] = useState(false)

  const { login } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorMsg('')
    setLoadingSubmit(true)

    try {
      const userData = await login(email, password)
      
      // Redirect sesuai Role
      if (userData.role === ROLES.ADMIN) {
        navigate('/admin')
      } else if (userData.role === ROLES.TENANT) {
        navigate('/tenant/orders')
      } else if (userData.role === ROLES.KASIR) {
        navigate('/cashier')
      } else {
        navigate('/unauthorized')
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Email atau password yang Anda masukkan salah.')
    } finally {
      setLoadingSubmit(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl border border-slate-100">
        {/* Header & Logo */}
        <div className="flex flex-col items-center text-center">
          <img src={logoImg} alt="Logo Restoran" className="h-20 w-20 rounded-full object-cover shadow-sm mb-3" />
          <h2 className="text-2xl font-bold text-emerald-800">Masuk Akun</h2>
          <p className="mt-1 text-sm text-slate-500">Silakan masuk untuk mengakses sistem POS</p>
        </div>

        {/* Feedback Error */}
        {errorMsg && (
          <div className="mt-4 rounded-xl bg-red-50 p-3 text-xs font-medium text-red-700 border border-red-200">
            {errorMsg}
          </div>
        )}

        {/* Form Login */}
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Alamat Email / Username
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-hidden"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Kata Sandi
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-10 pr-10 text-sm text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-hidden"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loadingSubmit}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 py-3 font-semibold text-white shadow-md hover:bg-emerald-800 transition-colors disabled:opacity-70"
          >
            {loadingSubmit ? (
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : (
              <>
                <LogIn className="h-5 w-5" />
                <span>Masuk Sekarang</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  )
}