import Image from 'next/image'
import type { EventItem } from './event-data'

type Props = {
  event: EventItem
  ticketPrice: number
}

export default function EventTicketSummaryMobile({ event, ticketPrice }: Props) {
  return (
    <section id="ticket-summary-mobile" className="relative z-10 mx-auto mt-8 w-full max-w-7xl px-4 md:px-8 xl:px-10 lg:hidden">
      <div className="rounded-[24px] border border-white/15 bg-gradient-to-br from-[#0b1014]/95 via-[#111724]/90 to-[#180d24]/95 p-5 shadow-[0_18px_48px_rgba(0,0,0,0.45)] backdrop-blur md:p-7">
        <div className="mb-5 flex items-center justify-between border-b border-white/10 pb-4">
          <h2 className="text-xl font-black uppercase tracking-wide text-murika-lime md:text-2xl">Get Ticket</h2>
          <span className="rounded-full border border-murika-yellow/45 bg-murika-yellow/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-murika-yellow">Cart (1)</span>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-black/35 p-4">
            <div className="relative h-24 w-24 overflow-hidden rounded-xl border border-white/10">
              <Image src={event.image} alt={event.title} fill className="object-cover" />
            </div>
            <div>
              <p className="text-sm uppercase tracking-widest text-white/50">Livestream Ticket</p>
              <h3 className="mt-1 text-xl font-semibold text-white">{event.artist}</h3>
              <p className="text-white/70">{event.title}</p>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <p className="text-sm uppercase tracking-widest text-white/55">Livestream Ticket</p>
            <p className="mt-1 text-3xl font-black text-white">{ticketPrice.toLocaleString()}</p>

            <div className="mt-4 flex w-fit items-center rounded-xl border border-white/15 bg-black/35 p-1">
              <button type="button" className="h-9 w-9 rounded-lg text-xl font-bold text-white/80 transition hover:bg-white/10">−</button>
              <span className="w-10 text-center text-lg font-bold text-white">1</span>
              <button type="button" className="h-9 w-9 rounded-lg text-xl font-bold text-white/80 transition hover:bg-white/10">+</button>
            </div>

            <div className="mt-6 space-y-3 text-sm md:text-base">
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <span className="text-white/70">Subtotal</span>
                <span className="font-semibold text-white">{ticketPrice.toLocaleString()}</span>
              </div>
              <button type="button" className="w-full rounded-xl border border-dashed border-murika-purple/45 bg-murika-purple/10 px-3 py-2 text-left font-medium text-murika-purple transition hover:bg-murika-purple/20">
                Apply a promo code
              </button>
              <div className="flex items-center justify-between border-t border-white/10 pt-2 text-lg">
                <span className="font-semibold text-white">Total</span>
                <span className="font-black text-murika-lime">{ticketPrice.toLocaleString()}</span>
              </div>
            </div>

            <button type="button" className="mt-5 w-full rounded-xl bg-gradient-to-r from-brand-red to-murika-orange px-4 py-3 text-sm font-extrabold uppercase tracking-wide text-white transition hover:brightness-110">
              Proceed to checkout
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
