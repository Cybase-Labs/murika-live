'use client'

import { useEffect } from 'react'
import { useLocaleRouter } from '@/hooks/useLocaleRouter'
import { shouldRedirectToLogin } from '@/utils/publicRoutes'

export default function AuthExpiryWatcher() {
  const router = useLocaleRouter()

  useEffect(() => {
    let isNavigating = false

    const handleSessionExpired = () => {
      if (isNavigating) return
      if (!shouldRedirectToLogin(window.location.pathname)) return

      isNavigating = true
      router.replace('/signin')
    }

    window.addEventListener('auth:expired', handleSessionExpired)

    return () => {
      window.removeEventListener('auth:expired', handleSessionExpired)
    }
  }, [router])

  return null
}
