'use client'

import { ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import Footer from '@/components/Footer'
import CoreSiteChrome from '@/components/common/CoreSiteChrome'

type Props = {
  children: ReactNode
}

export default function CoreChromeGate({ children }: Props) {
  const pathname = usePathname() || ''
  const hideSiteChrome = /^\/[^/]+\/(dashboard|m|browse\/(?:streams|events)\/[^/]+\/player)(\/|$)|^\/[^/]+\/browse\/videos\/[^/]+\/?$/.test(pathname)

  return (
    <>
      {!hideSiteChrome && <CoreSiteChrome />}
      {children}
      {!hideSiteChrome && <Footer />}
    </>
  )
}
