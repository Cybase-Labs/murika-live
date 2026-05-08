'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { getAuthToken } from '@/services/auth'

type RelatedEvent = {
  id: string
  title: string
  artist: string
  image: string
  badge: string
}

type Props = {
  related: RelatedEvent[]
  locale: string
}

export default function RelatedEventsRail({ related, locale }: Props) {
  const railRef = useRef<HTMLDivElement | null>(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [lockedItem, setLockedItem] = useState<RelatedEvent | null>(null)

  useEffect(() => {
    const rail = railRef.current
    if (!rail) return

    const updateScrollState = () => {
      const maxScrollLeft = rail.scrollWidth - rail.clientWidth
      setCanScrollLeft(rail.scrollLeft > 4)
      setCanScrollRight(rail.scrollLeft < maxScrollLeft - 4)
    }

    updateScrollState()
    rail.addEventListener('scroll', updateScrollState, { passive: true })
    window.addEventListener('resize', updateScrollState)

    return () => {
      rail.removeEventListener('scroll', updateScrollState)
      window.removeEventListener('resize', updateScrollState)
    }
  }, [])

  useEffect(() => {
    setIsAuthenticated(Boolean(getAuthToken()))
  }, [])

  const scrollRail = (dir: 'left' | 'right') => {
    if (!railRef.current) return
    railRef.current.scrollBy({ left: dir === 'right' ? 820 : -820, behavior: 'smooth' })
  }

  return (
    <div className="group/rail relative w-full">
      {/* Centered Button Wrapper */}
      <div className='px-4 sm:px-6 md:px-8 lg:px-16'>
        <div className="mx-auto max-w-7xl relative h-0 z-30">
          <button
            type="button"
            onClick={() => scrollRail('left')}
            aria-label="Scroll related left"
            className={`absolute left-0 top-[115px] md:top-[128px] z-30 -translate-y-1/2 rounded-2xl border border-white/15 bg-black/75 p-3 text-white shadow-[0_10px_24px_rgba(0,0,0,0.6)] backdrop-blur opacity-0 transition-all duration-300 hover:border-brand-red/60 hover:bg-brand-red/35 disabled:cursor-not-allowed disabled:opacity-0 ${canScrollLeft ? 'lg:group-hover/rail:opacity-100' : 'pointer-events-none'} hidden lg:flex`}
          >
            <ChevronLeft className="h-6 w-6" />
          </button>

          <button
            type="button"
            onClick={() => scrollRail('right')}
            aria-label="Scroll related right"
            className={`absolute right-0 top-[115px] md:top-[128px] z-30 -translate-y-1/2 rounded-2xl border border-white/15 bg-black/75 p-3 text-white shadow-[0_10px_24px_rgba(0,0,0,0.6)] backdrop-blur opacity-0 transition-all duration-300 hover:border-brand-red/60 hover:bg-brand-red/35 disabled:cursor-not-allowed disabled:opacity-0 ${canScrollRight ? 'lg:group-hover/rail:opacity-100' : 'pointer-events-none'} hidden lg:flex`}
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        </div>
      </div>

      {/* Localized Scroll Shadows - subtle overlays aligned with bleeding layout */}
      <div
        className={`pointer-events-none absolute inset-y-0 left-0 z-20 w-32 bg-[linear-gradient(to_right,rgba(5,5,11,0.95)_0%,rgba(5,5,11,0.6)_40%,transparent_100%)] transition-opacity duration-300 ${canScrollLeft ? 'opacity-100' : 'opacity-0'} hidden lg:block`}
      />
      <div
        className={`pointer-events-none absolute inset-y-0 right-0 z-20 w-32 bg-[linear-gradient(to_left,rgba(5,5,11,0.95)_0%,rgba(5,5,11,0.6)_40%,transparent_100%)] transition-opacity duration-300 ${canScrollRight ? 'opacity-100' : 'opacity-0'} hidden lg:block`}
      />

      <div
        ref={railRef}
        className="scrollbar-hide flex snap-x snap-mandatory gap-4 overflow-x-auto overflow-y-visible pt-2 pb-6"
        style={{
          paddingLeft: 'max(1rem, calc((100% - 80rem) / 2))',
          paddingRight: 'max(1rem, calc((100% - 80rem) / 2))',
          scrollPaddingLeft: 'max(1rem, calc((100% - 80rem) / 2))',
          scrollPaddingRight: 'max(1rem, calc((100% - 80rem) / 2))',
        }}
      >
        {related.map((item) => {
          const badgeText = (item.badge || '').toLowerCase()
          const detailSuffix = badgeText.includes('replay') ? '?source=asset' : ''
          const datePillStyle = badgeText.includes('live')
            ? 'bg-brand-red text-white shadow-[0_10px_20px_rgba(247,24,73,0.32)]'
            : badgeText.includes('premiere')
              ? 'bg-murika-yellow text-black shadow-[0_10px_20px_rgba(210,182,18,0.34)]'
              : badgeText.includes('replay')
                ? 'bg-murika-purple text-white shadow-[0_10px_20px_rgba(152,103,246,0.34)]'
                : 'bg-murika-purple text-white shadow-[0_10px_20px_rgba(152,103,246,0.34)]'

          return (
            <Link
              key={item.id}
              href={`/${locale}/browse/events/${item.id}${detailSuffix}`}
              onClick={(e) => {
                if (item.badge === 'All Access' && !isAuthenticated) {
                  e.preventDefault()
                  setLockedItem(item)
                }
              }}
              className="group block w-64 shrink-0 snap-start overflow-visible md:w-[302px]"
            >
              <div className="relative origin-top overflow-hidden rounded-xl border border-white/10 transition-all duration-300 group-hover:scale-[1.02] group-hover:shadow-[0_10px_30px_rgba(0,0,0,0.6)] md:h-[226px]">
                <Image src={item.image} alt={item.title} fill className="object-cover" sizes="302px" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                <span className={`absolute left-2.5 top-2.5 rounded-full px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider ${datePillStyle}`}>
                  {item.badge}
                </span>
              </div>
              <div className="mt-4 flex flex-col justify-start px-0.5">
                <p className="line-clamp-1 text-base font-bold text-white transition-colors group-hover:text-brand-red md:text-lg">{item.title}</p>
                <p className="mt-1 line-clamp-1 text-sm font-medium text-white/55">{item.artist}</p>
              </div>
            </Link>
          )
        })}
      </div>

      <div className={`fixed inset-0 z-[2300] transition-opacity duration-300 ${lockedItem ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>
        <button
          type="button"
          onClick={() => setLockedItem(null)}
          aria-label="Close access popup"
          className="absolute inset-0 bg-black/65 backdrop-blur-[1px]"
        />

        <div className="absolute left-1/2 top-1/2 z-[2301] w-[min(92vw,760px)] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-white/10 bg-[#121216]/96 p-4 shadow-[0_24px_64px_rgba(0,0,0,0.62)] md:p-5">
          <button
            type="button"
            onClick={() => setLockedItem(null)}
            aria-label="Close"
            className="absolute right-3 top-3 rounded-md p-1.5 text-white/75 transition hover:bg-white/10 hover:text-white"
          >
            ✕
          </button>

          <div className="grid gap-4 md:grid-cols-[260px_1fr] md:gap-6">
            <div className="relative h-56 overflow-hidden rounded-xl border border-white/10 md:h-[260px]">
              {lockedItem && <Image src={lockedItem.image} alt={lockedItem.title} fill className="object-cover" />}
            </div>

            <div className="flex flex-col justify-center text-center md:text-left">
              <div className="mb-3 flex justify-center md:justify-start">
                <span className="text-3xl font-black uppercase tracking-tight text-murika-purple">Murika</span>
              </div>
              <h3 className="text-3xl font-black leading-tight text-white">Unlock this show with All Access</h3>
              <button
                type="button"
                onClick={() => {
                  window.location.href = `/${locale}/signup`
                }}
                className="mt-4 w-full rounded-xl bg-brand-red px-4 py-3 text-lg font-extrabold text-white transition hover:brightness-110 md:w-fit"
              >
                Get All Access
              </button>
              <p className="mt-3 text-base text-white/60">Cancel anytime</p>
              <p className="mt-2 text-base text-white/55">
                Already have a Murika account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    window.location.href = `/${locale}/signin`
                  }}
                  className="font-bold text-white underline underline-offset-4"
                >
                  Log in
                </button>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div >
  )
}
