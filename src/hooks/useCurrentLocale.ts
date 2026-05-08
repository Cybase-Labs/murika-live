'use client'

import { useLocale } from 'next-intl'
import { usePathname } from 'next/navigation'

/**
 * Simple hook to get the current locale
 * Returns the locale from the URL pathname or falls back to useLocale()
 * 
 * Usage:
 * const locale = useCurrentLocale()
 */
export function useCurrentLocale(): string {
  const pathname = usePathname()
  const localeFromHook = useLocale()
  
  // Try to get locale from pathname first (more reliable)
  const localeFromPath = pathname?.split('/')[1]
  
  // Return locale from path if it's valid, otherwise use hook
  return localeFromPath || localeFromHook
}

