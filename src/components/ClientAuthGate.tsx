"use client"

import { useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'

export default function ClientAuthGate() {
  const pathname = usePathname()
  const router = useRouter()

  useEffect(() => {
    if (typeof window === 'undefined') return

    // allow root (PIN page), api and internal assets
    if (
      pathname === '/' ||
      pathname.startsWith('/api') ||
      pathname.startsWith('/_next') ||
      pathname.startsWith('/static') ||
      pathname.startsWith('/fonts') ||
      pathname.startsWith('/images')
    ) {
      return
    }

    try {
      const unlocked = localStorage.getItem('murika_preview_unlocked')
      if (unlocked !== 'true') {
        router.replace('/')
      }
    } catch (e) {
      router.replace('/')
    }
  }, [pathname, router])

  return null
}
