'use client'

import { useRouter as useNextRouter } from 'next/navigation'
import { useLocale } from 'next-intl'
import { useCallback, useMemo } from 'react'

/**
 * Custom hook that wraps Next.js router with automatic locale-aware routing
 * Usage: const router = useLocaleRouter(); router.push('/login');
 * This will automatically prepend the current locale to the path
 */
export function useLocaleRouter() {
  const router = useNextRouter()
  const locale = useLocale()

  // Build locale-aware path using useLocale() hook
  const buildLocalePath = useCallback((path: string) => {
    // Remove leading slash if present, we'll add it with locale
    const cleanPath = path.startsWith('/') ? path : `/${path}`
    // Don't add locale if path already has one
    if (cleanPath.match(/^\/(en|fr|rw)(\/|$)/)) {
      return cleanPath
    }
    return `/${locale}${cleanPath}`
  }, [locale])

  const push = useCallback((href: string, options?: any) => {
    const localePath = buildLocalePath(href)
    return router.push(localePath, options)
  }, [router, buildLocalePath])

  const replace = useCallback((href: string, options?: any) => {
    const localePath = buildLocalePath(href)
    return router.replace(localePath, options)
  }, [router, buildLocalePath])

  const prefetch = useCallback((href: string, options?: any) => {
    const localePath = buildLocalePath(href)
    return router.prefetch(localePath, options)
  }, [router, buildLocalePath])

  return useMemo(() => ({
    ...router,
    push,
    replace,
    prefetch,
  }), [router, push, replace, prefetch])
}

