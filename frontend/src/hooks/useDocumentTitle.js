import { useEffect } from 'react'
import { useAuth } from './useAuth'
import appLogo from '@/assets/logo.png'

export const useDocumentTitle = () => {
  const { user } = useAuth()

  useEffect(() => {
    // 1. Set Favicon ke src/assets/logo.png
    let link = document.querySelector("link[rel~='icon']")
    if (!link) {
      link = document.createElement('link')
      link.rel = 'icon'
      document.head.appendChild(link)
    }
    link.type = 'image/png'
    link.href = appLogo

    // 2. Set Judul Tab Browser sesuai Nama Pengguna / Tenant
    if (!user) {
      document.title = 'Login — Multi-Tenant POS'
      return
    }

    const displayName = user.tenant?.name || user.name || user.role
    document.title = `${displayName} — Multi-Tenant POS`
  }, [user])
}