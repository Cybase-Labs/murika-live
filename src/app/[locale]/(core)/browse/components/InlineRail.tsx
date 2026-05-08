'use client'

import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react'

type InlineRailProps = {
  title: string
  ctaLabel?: string
  ctaOnClick?: () => void
  children: React.ReactNode
}

export default function InlineRail({ title, ctaLabel, ctaOnClick, children }: InlineRailProps) {
  const railRef = useRef<HTMLDivElement | null>(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)
  const [isAnimating, setIsAnimating] = useState(false)

  useEffect(() => {
    const rail = railRef.current
    if (!rail) return

    const update = () => {
      const maxScrollLeft = Math.max(0, rail.scrollWidth - rail.clientWidth)
      setCanScrollLeft(rail.scrollLeft > 10)
      setCanScrollRight(rail.scrollLeft < maxScrollLeft - 10)
    }

    rail.scrollLeft = 0
    update()
    rail.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      rail.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  const scroll = (dir: 'left' | 'right') => {
    if (isAnimating || !railRef.current) return
    setIsAnimating(true)
    railRef.current.scrollBy({ left: dir === 'right' ? 580 : -580, behavior: 'smooth' })
    setTimeout(() => setIsAnimating(false), 420)
  }

  return (
    <section className="relative mb-10">
      <div className='px-4 md:px-0 pt-6'>
        <div className="mx-auto mb-10 max-w-7xl">
          <div className="flex items-end justify-between gap-4">
            <h2 className="text-3xl md:text-4xl tracking-wider font-semibold text-primary uppercase">{title}</h2>
            {ctaLabel && (
              <button
                type="button"
                onClick={ctaOnClick}
                className="cursor-pointer px-4 py-2 bg-primary text-white rounded-full hover:bg-primary/90 transition-colors font-medium flex items-center gap-2 whitespace-nowrap"
              >
                {ctaLabel}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="group/rail relative w-full">
        <div className='px-4 sm:px-6 md:px-8 lg:px-16'>
          <div className="mx-auto max-w-7xl relative h-0 z-30">
            <button
              type="button"
              onClick={() => scroll('left')}
              aria-label="Scroll left"
              disabled={isAnimating}
              className={`absolute left-0 top-[115px] md:top-[128px] z-30 -translate-y-1/2 rounded-2xl border border-white/15 bg-black/75 p-3 text-white shadow-[0_10px_24px_rgba(0,0,0,0.6)] backdrop-blur opacity-0 transition-all duration-300 hover:border-brand-red/60 hover:bg-brand-red/35 disabled:cursor-not-allowed disabled:opacity-0 ${canScrollLeft ? 'lg:group-hover/rail:opacity-100' : 'pointer-events-none'} hidden lg:flex`}
            >
              <ChevronLeft className="h-6 w-6" />
            </button>

            <button
              type="button"
              onClick={() => scroll('right')}
              aria-label="Scroll right"
              disabled={isAnimating}
              className={`absolute right-0 top-[115px] md:top-[128px] z-30 -translate-y-1/2 rounded-2xl border border-white/15 bg-black/75 p-3 text-white shadow-[0_10px_24px_rgba(0,0,0,0.6)] backdrop-blur opacity-0 transition-all duration-300 hover:border-brand-red/60 hover:bg-brand-red/35 disabled:cursor-not-allowed disabled:opacity-0 ${canScrollRight ? 'lg:group-hover/rail:opacity-100' : 'pointer-events-none'} hidden lg:flex`}
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          </div>
        </div>

        <div
          className={`pointer-events-none absolute inset-y-0 left-0 z-20 w-32 bg-[linear-gradient(to_right,rgba(5,5,11,0.95)_0%,rgba(5,5,11,0.6)_40%,transparent_100%)] transition-opacity duration-300 ${canScrollLeft ? 'opacity-100' : 'opacity-0'} hidden lg:block`}
        />
        <div
          className={`pointer-events-none absolute inset-y-0 right-0 z-20 w-32 bg-[linear-gradient(to_left,rgba(5,5,11,0.95)_0%,rgba(5,5,11,0.6)_40%,transparent_100%)] transition-opacity duration-300 ${canScrollRight ? 'opacity-100' : 'opacity-0'} hidden lg:block`}
        />

        <div
          ref={railRef}
          className="scrollbar-hide flex snap-x snap-mandatory gap-4 overflow-x-auto overflow-y-visible md:gap-6"
          style={{
            paddingLeft: 'max(1rem, calc((100% - 80rem) / 2))',
            paddingRight: 'max(1rem, calc((100% - 80rem) / 2))',
            scrollPaddingLeft: 'max(1rem, calc((100% - 80rem) / 2))',
            scrollPaddingRight: 'max(1rem, calc((100% - 80rem) / 2))',
          }}
        >
          {children}
        </div>
      </div>
    </section>
  )
}
