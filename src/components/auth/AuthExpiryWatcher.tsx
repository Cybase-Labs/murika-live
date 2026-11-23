'use client'

import { useEffect } from 'react'
import { useLocaleRouter } from '@/hooks/useLocaleRouter'
import { shouldRedirectToLogin } from '@/utils/publicRoutes'
import { getAuthToken, notifySessionExpired } from '@/services/auth'
import { isTokenExpired, getTokenExpiration } from '@/utils/tokenUtils'

const CHECK_INTERVAL_MS = 30_000 // check every 30s
const FOCUS_DEBOUNCE_MS = 5_000

export default function AuthExpiryWatcher() {
  const router = useLocaleRouter()

  useEffect(() => {
    let isNavigating = false
    let lastFocusCheck = 0
    let intervalId: ReturnType<typeof setInterval> | null = null

    const redirectToLogin = () => {
      if (isNavigating) return
      if (!shouldRedirectToLogin(window.location.pathname)) return

      isNavigating = true
      router.replace('/signin')
    }

    const checkTokenExpiry = () => {
      const token = getAuthToken()
      if (!token) return // no token means not logged in; nothing to do

      if (isTokenExpired(token, 60)) {
        notifySessionExpired()
        redirectToLogin()
      }
    }

    const handleSessionExpired = () => {
      redirectToLogin()
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState !== 'visible') return
      const now = Date.now()
      if (now - lastFocusCheck < FOCUS_DEBOUNCE_MS) return
      lastFocusCheck = now
      checkTokenExpiry()
    }

    // Initial check on mount
    checkTokenExpiry()

    // Periodic check
    intervalId = setInterval(checkTokenExpiry, CHECK_INTERVAL_MS)

    // Check when tab regains focus
    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('focus', handleVisibilityChange)

    window.addEventListener('auth:expired', handleSessionExpired)

    return () => {
      if (intervalId) clearInterval(intervalId)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('focus', handleVisibilityChange)
      window.removeEventListener('auth:expired', handleSessionExpired)
    }
  }, [router])

  return null
}
