'use client'

import { ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import Footer from '@/components/Footer'
import CoreSiteChrome from '@/components/common/CoreSiteChrome'

type Props = {
  children: ReactNode
}

const DARK_DESIGN_ROUTES = new Set(['browse', 'my-shows', 'watch-history'])
const THEMED_ROUTES = new Set(['', 'dashboard', 'm'])

export default function CoreChromeGate({ children }: Props) {
  const pathname = usePathname() || ''
  const hideSiteChrome = /^\/[^/]+\/(dashboard|m|browse\/(?:streams|events)\/[^/]+\/player)(\/|$)/.test(pathname)

  // Theme toggle only drives home + dashboards; every other route family
  // keeps the palette it was designed with (see .shell-light/.shell-dark).
  const firstSegment = pathname.split('/').filter(Boolean)[1] || ''
  const shellClass = THEMED_ROUTES.has(firstSegment)
    ? ''
    : DARK_DESIGN_ROUTES.has(firstSegment)
      ? 'shell-dark'
      : 'shell-light'

  const content = (
    <>
      {!hideSiteChrome && <CoreSiteChrome />}
      {children}
      {!hideSiteChrome && <Footer />}
    </>
  )

  return shellClass ? <div className={shellClass}>{content}</div> : content
}
