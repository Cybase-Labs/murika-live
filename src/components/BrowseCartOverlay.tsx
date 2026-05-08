'use client'

import Image from 'next/image'
import { useState } from 'react'
import { X } from 'lucide-react'

type CartItem = {
  id: string
  title: string
  artist: string
  image: string
  quantity?: number
  price?: number
}

type Props = {
  isOpen: boolean
  onClose: () => void
  item: CartItem
  ticketPrice: number
  locale: string
}

export default function BrowseCartOverlay({ isOpen, onClose, item, ticketPrice, locale }: Props) {
  const [quantity, setQuantity] = useState(1)
  const [promoCode, setPromoCode] = useState('')

  const subtotal = ticketPrice * quantity
  const total = subtotal

  const persistCartItem = () => {
    if (typeof window === 'undefined') return

    const cartItem = {
      id: item.id,
      title: item.title,
      artist: item.artist,
      image: item.image,
      quantity,
      price: ticketPrice,
    }

    try {
      const raw = localStorage.getItem('murikaBrowseCart')
      const parsed = raw ? JSON.parse(raw) : []
      const cart = Array.isArray(parsed) ? parsed : []
      const existingIndex = cart.findIndex((i: any) => i?.id === item.id)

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

  const handleCheckout = () => {
    persistCartItem()
    onClose()
    // In a real app, this would redirect to checkout
    console.log('Proceeding to checkout with:', { item, quantity, total })
  }

  if (!isOpen) return null

  return (
    <div className={`fixed inset-0 z-[3000] transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close cart popup"
        className="absolute inset-0 bg-black/40"
      />

      <aside
        className={`absolute bottom-4 right-4 top-4 z-[3001] w-[calc(100%-2rem)] max-w-[430px] rounded-3xl border border-white/15 bg-[#121216ee] p-5 shadow-[0_32px_80px_rgba(0,0,0,0.7)] backdrop-blur-2xl transition-all duration-300 ${
          isOpen ? 'translate-x-0 opacity-100' : 'translate-x-8 opacity-0'
        }`}
        aria-hidden={!isOpen}
      >
        <div className="flex h-full flex-col">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-lg font-bold tracking-tight text-white">Your Cart <span className="text-xs text-white/40">({quantity})</span></h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close cart"
              className="rounded-xl p-2 text-white/80 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto pr-1">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <div className="relative mx-auto mb-5 h-48 w-52 overflow-hidden rounded-xl border border-white/15 shadow-2xl xl:h-56 xl:w-60">
                <Image src={item.image} alt={item.title} fill className="object-cover" />
              </div>
              <div className="text-center">
                <p className="text-xs font-bold uppercase tracking-widest text-brand-red">{item.artist}</p>
                <p className="mt-1 text-xl font-black text-white">{item.title}</p>
                <p className="mt-2 text-3xl font-black text-murika-yellow">{ticketPrice.toLocaleString()} <span className="text-sm font-medium text-white/40">FRW</span></p>
              </div>

              <div className="mt-6 flex w-fit items-center rounded-xl border border-white/10 bg-black/30 p-1 mx-auto">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="flex h-10 w-10 items-center justify-center rounded-lg text-xl font-medium text-white transition hover:bg-white/10 active:scale-95"
                  aria-label="Decrease quantity"
                >
                  -
                </button>
                <span className="w-12 text-center text-lg font-bold text-white">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                  className="flex h-10 w-10 items-center justify-center rounded-lg text-xl font-medium text-white transition hover:bg-white/10 active:scale-95"
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          <div className="mt-6 space-y-5 rounded-3xl border border-white/10 bg-white/5 p-5">
            <div className="flex items-center justify-between text-base">
              <span className="font-semibold text-white/60">Subtotal</span>
              <span className="font-bold text-white">{subtotal.toLocaleString()} FRW</span>
            </div>

            <div className="space-y-2">
              <label htmlFor="promo-code" className="block text-[10px] font-bold uppercase tracking-widest text-white/40">
                Promo code
              </label>
              <div className="flex gap-2">
                <input
                  id="promo-code"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  placeholder="Enter code"
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-sm text-white placeholder:text-white/20 outline-none transition focus:border-brand-red/50"
                />
                <button
                  type="button"
                  className="rounded-xl border border-white/10 bg-white/10 px-4 py-3 text-xs font-bold text-white transition hover:bg-white/20 active:scale-95"
                >
                  Apply
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-white/10 pt-4">
              <span className="text-lg font-bold text-white">Total</span>
              <span className="text-2xl font-black text-brand-red">{total.toLocaleString()} FRW</span>
            </div>

            <button
              type="button"
              onClick={handleCheckout}
              className="w-full rounded-2xl bg-white px-6 py-4 text-center text-lg font-black uppercase tracking-wide text-black transition hover:bg-white/90 active:scale-[0.98]"
            >
              Checkout Now
            </button>
          </div>
        </div>
      </aside>
    </div>
  )
}
