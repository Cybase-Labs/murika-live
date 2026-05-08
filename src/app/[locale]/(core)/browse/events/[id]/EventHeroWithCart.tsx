'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Gift, Plus, Share2, Volume2, VolumeX, X, Play } from 'lucide-react'
import { getAuthToken } from '@/services/auth'
import BrowseCartOverlay from '@/components/BrowseCartOverlay'

type EventHeroItem = {
  id: string
  streamRouteId?: string
  muxLiveStreamId?: string
  title: string
  artist: string
  image: string
  badge?: string
  description?: string
  venue?: string
  genre?: string
  rewatch?: string
  isLivestream?: boolean
  isAssetOnly?: boolean
  isReplay?: boolean
  streamId?: string
}

type Props = {
  event: EventHeroItem
  ticketPrice: number
  locale: string
}
export default function EventHeroWithCart({ event, ticketPrice, locale }: Props) {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [isCartOpen, setIsCartOpen] = useState(false)
  const [muted, setMuted] = useState(true)
  const videoRef = useRef<HTMLVideoElement>(null)
  const [isAccessGateOpen, setIsAccessGateOpen] = useState(false)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [authResolved, setAuthResolved] = useState(false)
  const [quantity, setQuantity] = useState(1)
  const [promoCode, setPromoCode] = useState('')

  const subtotal = ticketPrice * quantity
  const total = subtotal
  const playerRouteId = event.streamRouteId || event.muxLiveStreamId || event.streamId || event.id
  const isReplay = event.isReplay || event.isAssetOnly || searchParams.get('source') === 'asset'
  const sourceSuffix = isReplay ? '&source=asset' : ''

  useEffect(() => {
    const syncAuth = () => {
      setIsAuthenticated(Boolean(getAuthToken()))
      setAuthResolved(true)
    }

    syncAuth()
    window.addEventListener('storage', syncAuth)

    return () => {
      window.removeEventListener('storage', syncAuth)
    }
  }, [])

  useEffect(() => {
    if (!authResolved) return
    if (searchParams.get('openCart') !== '1') return

    if (event.badge === 'All Access' && !isAuthenticated) {
      setIsAccessGateOpen(true)
      return
    }

    setIsCartOpen(true)
  }, [searchParams, event.badge, isAuthenticated, authResolved])

  const persistCartItem = () => {
    if (typeof window === 'undefined') return

    const cartItem = {
      id: event.id,
      title: event.title,
      artist: event.artist,
      image: event.image,
      quantity,
      price: ticketPrice,
    }

    try {
      const raw = localStorage.getItem('murikaBrowseCart')
      const parsed = raw ? JSON.parse(raw) : []
      const cart = Array.isArray(parsed) ? parsed : []
      const existingIndex = cart.findIndex((item) => item?.id === event.id)

      if (existingIndex >= 0) {
        cart[existingIndex] = { ...cart[existingIndex], ...cartItem }
      } else {
        cart.unshift(cartItem)
      }

      localStorage.setItem('murikaBrowseCart', JSON.stringify(cart))
      window.dispatchEvent(new Event('murika:cart-updated'))
    } catch {
      // Ignore localStorage errors silently to avoid blocking cart UX.
    }
  }

  const handleOpenCart = () => {
    const currentlyAuthenticated = Boolean(getAuthToken())

    if (event.badge === 'All Access' && !currentlyAuthenticated) {
      setIsAccessGateOpen(true)
      return
    }

    setIsAuthenticated(currentlyAuthenticated)
    setAuthResolved(true)
    persistCartItem()
    setIsCartOpen(true)
  }

  const toggleMuted = () => {
    const player = videoRef.current
    if (!player) return
    const nextMuted = !muted
    player.muted = nextMuted
    if (!nextMuted && player.volume === 0) {
      player.volume = 0.8
    }
    setMuted(nextMuted)
  }

  return (
    <section className="relative ml-[calc(50%-50vw)] w-screen overflow-hidden bg-black">
      <div className="relative h-[100svh] min-h-[100svh] w-full">
        {/* Static Background Image instead of auto-play video */}
        <div className="absolute inset-0 h-full w-full">
          <Image 
            src={event.image} 
            alt={event.title} 
            fill 
            priority
            className="object-cover opacity-60" 
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 to-black/10" />

        <div className="absolute inset-x-0 bottom-10 z-10 md:bottom-16">
          <div className='px-4 md:px-8 lg:px-16'>
            <div className="mx-auto w-full max-w-7xl">
              <div className="max-w-2xl">
                <div className="flex items-center gap-3">
                  <p className="text-xs font-bold tracking-wide text-murika-yellow  md:text-sm">{event.artist.toUpperCase()}</p>
                </div>
                <h2 className="text-lg font-black text-white md:text-[2.2rem] leading-tight">{event.title}</h2>
                <p className="mt-2 max-w-xl text-[1rem] leading-relaxed text-white/55 md:text-[1.15rem]">{event.description}</p>

                <span className="mt-4 inline-flex rounded-md bg-white/20 px-2.5 py-1 text-xs font-bold text-white backdrop-blur-sm">HD</span>

                <div className="mt-5 flex flex-wrap items-center gap-4">
                  {!isAuthenticated ? (
                    <button
                      type="button"
                      onClick={() => {
                        window.location.href = `/${locale}/signin`
                      }}
                      className="inline-flex items-center justify-center rounded-xl border border-white/10 bg-white/5 backdrop-blur-md px-8 py-3.5 text-base font-extrabold uppercase tracking-wide text-white transition hover:scale-[1.02] hover:bg-white/10 active:scale-[0.98]"
                    >
                      Sign In To Watch
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => router.push(`/${locale}/browse/streams/${playerRouteId}/player?autoplay=1${sourceSuffix}`)}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-red px-10 py-3.5 text-base font-black uppercase tracking-widest text-white shadow-[0_12px_24px_rgba(235,51,73,0.35)] transition hover:scale-[1.05] hover:brightness-110 active:scale-[0.95]"
                    >
                      <Play className="h-5 w-5 fill-current" />
                      Watch Now
                    </button>
                  )}
                </div>

                <div className="mt-7 flex items-center gap-9 text-white/85">
                  <button type="button" className="flex flex-col items-center text-xs">
                    <Plus className="h-5 w-5" />
                    WATCHLIST
                  </button>
                  <button type="button" className="flex flex-col items-center text-xs">
                    <Share2 className="h-5 w-5" />
                    SHARE
                  </button>
                  <button type="button" className="flex flex-col items-center text-xs">
                    <Gift className="h-5 w-5" />
                    GIFT
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Removed mute button as video is no longer auto-playing */}

        <BrowseCartOverlay
          isOpen={isCartOpen}
          onClose={() => setIsCartOpen(false)}
          item={{
            id: event.id,
            title: event.title,
            artist: event.artist,
            image: event.image,
          }}
          ticketPrice={ticketPrice}
          locale={locale}
        />

        <div className={`fixed inset-0 z-[2300] transition-opacity duration-300 ${isAccessGateOpen ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>
          <button
            type="button"
            onClick={() => setIsAccessGateOpen(false)}
            aria-label="Close access popup"
            className="absolute inset-0 bg-black/78 backdrop-blur-[2px]"
          />

          <div className="absolute left-1/2 top-1/2 z-[2301] w-[min(92vw,760px)] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-white/10 bg-[#121216]/96 p-4 shadow-[0_24px_64px_rgba(0,0,0,0.62)] md:p-5">
            <button
              type="button"
              onClick={() => setIsAccessGateOpen(false)}
              aria-label="Close"
              className="absolute right-3 top-3 rounded-md p-1.5 text-white/75 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="grid gap-4 md:grid-cols-[260px_1fr] md:gap-6">
              <div className="relative h-56 overflow-hidden rounded-xl border border-white/10 md:h-[260px]">
                <Image src={event.image} alt={event.title} fill className="object-cover" />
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
      </div>
    </section>
  )
}
