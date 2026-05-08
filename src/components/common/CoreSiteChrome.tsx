'use client'

import { Suspense } from 'react'
import Header from '@/components/common/navbar'

/**
 * Single mount for site header + mobile bottom nav + menu drawer across all (core) routes.
 * Wrapped in Suspense because Header uses useSearchParams().
 */
export default function CoreSiteChrome() {
  return (
    <Suspense fallback={null}>
      <Header />
    </Suspense>
  )
}
