import { useState, useEffect } from 'react'
import { AuthContext } from './AuthContext'
import api from '@/services/api'

// 1. Deklarasikan Helper Function di luar komponen agar tidak melanggar aturan ESLint React Hooks
const normalizeUserRole = (userData) => {
  if (!userData) return null

  let roleName = userData.role
  if (typeof roleName === 'object' && roleName !== null) {
    roleName = roleName.name
  } else if (userData.role_id === 1 || userData.role === 1) roleName = 'ADMIN'
  else if (userData.role_id === 2 || userData.role === 2) roleName = 'KASIR'
  else if (userData.role_id === 3 || userData.role === 3) roleName = 'TENANT'

  return {
    ...userData,
    role: typeof roleName === 'string' ? roleName.toUpperCase() : 'ADMIN',
  }
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('jwt_token')
      if (token) {
        try {
          const response = await api.get('/auth/me')
          const userData = response.data.data || response.data
          setUser(normalizeUserRole(userData))
        } catch {
          localStorage.removeItem('jwt_token')
          localStorage.removeItem('user_info')
          setUser(null)
        }
      }
      setLoading(false)
    }

    initAuth()
  }, [])

  const login = async (email, password) => {
    const response = await api.post('/auth/login', { email, password })

    const payload = response.data.data || response.data
    const token = payload.token || payload.access_token || response.data.token || response.data.access_token
    const rawUserData = payload.user || payload

    if (!token) {
      throw new Error('Token JWT tidak ditemukan pada respons server.')
    }

    const userData = normalizeUserRole(rawUserData)

    localStorage.setItem('jwt_token', token)
    localStorage.setItem('user_info', JSON.stringify(userData))
    setUser(userData)
    return userData
  }

  const logout = async () => {
    try {
      await api.post('/auth/logout')
    } catch {
      // Abaikan error logout API
    } finally {
      localStorage.removeItem('jwt_token')
      localStorage.removeItem('user_info')
      setUser(null)
    }
  }

  // Tambahkan tepat di bawah fungsi logout (Line 75)
  const updateUserProfile = async (payload) => {
    const response = await api.put('/auth/profile', payload)
    const rawUserData = response.data.data || response.data
    const updatedUser = normalizeUserRole(rawUserData)
    localStorage.setItem('user_info', JSON.stringify(updatedUser))
    setUser(updatedUser)
    return updatedUser
  }

  // Ubah baris return Provider (Line 77)
  return (
    <AuthContext.Provider value={{ user, loading, login, logout, updateUserProfile }}>
      {children}
    </AuthContext.Provider>
  )
}