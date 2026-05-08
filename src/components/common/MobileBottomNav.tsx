'use client'

import Link from 'next/link'
import type { ElementType } from 'react'
import { useLocale } from 'next-intl'
import { usePathname } from 'next/navigation'
import { Briefcase, Users, LayoutGrid, BookOpen, Home } from 'lucide-react'

type NavItem = {
  label: string
  href: string
  icon: ElementType
}

const DEFAULT_ITEMS: NavItem[] = [
  { label: 'For Creatives', href: '/hubs', icon: Users },
  { label: 'Hire Talent', href: '/creatives', icon: Briefcase },
  { label: 'Jobs', href: '/jobs-and-opportunities', icon: LayoutGrid },
  { label: 'Resources', href: '/resource-learning', icon: BookOpen },
  { label: 'Home', href: '/', icon: Home },
]

export default function MobileBottomNav({ items = DEFAULT_ITEMS }: { items?: NavItem[] }) {
  const locale = useLocale()
  const pathname = usePathname()

  return (
    <nav className="fixed inset-x-0 bottom-0 z-[120] border-t border-gray-200 bg-white/95 backdrop-blur md:hidden">
      <div className="grid h-20 grid-cols-5">
        {items.map(({ label, href, icon: Icon }) => {
          const localizedHref = href === '/' ? `/${locale}` : `/${locale}${href}`
          const active =
            href === '/'
              ? pathname === localizedHref || pathname === `${localizedHref}/`
              : pathname === localizedHref || pathname.startsWith(`${localizedHref}/`)

          return (
            <Link
              key={label}
              href={localizedHref}
              className={`flex flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium transition-colors ${
                active ? 'text-black' : 'text-gray-400'
              }`}
            >
              <Icon className={`h-6 w-6 ${active ? 'text-black' : 'text-gray-400'}`} />
              <span className="truncate">{label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
