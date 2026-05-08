import Image from 'next/image'
import Link from 'next/link'
import type { Recommendation } from './viewer-dummy-data'

type Props = {
  locale: string
  items: Recommendation[]
}

export default function EventRecommendationsStrip({ locale, items }: Props) {
  return (
    <section className="relative z-10 mx-auto mt-6 w-full max-w-7xl px-4 md:px-8 xl:px-10">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-xl font-black uppercase tracking-wide text-white md:text-2xl">Because You Watched</h2>
        <p className="text-xs uppercase tracking-[0.2em] text-white/55">Dummy recommendations</p>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        {items.map((item) => (
          <Link key={item.id} href={`/${locale}/browse/events/${item.id}`} className="group relative overflow-hidden rounded-2xl border border-white/10 bg-black/30 transition-all duration-300 hover:border-white/20 hover:shadow-[0_20px_40px_rgba(0,0,0,0.5)]">
            <div className="relative h-36 w-full overflow-hidden">
              <Image src={item.image} alt={item.title} fill className="object-cover transition-transform duration-500 group-hover:scale-[1.05]" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
            </div>
            <div className="p-3">
              <p className="line-clamp-1 text-sm font-bold text-white">{item.title}</p>
              <p className="line-clamp-1 text-xs text-white/55">{item.artist}</p>
              <p className="mt-2 text-[10px] font-medium uppercase tracking-wider text-murika-yellow opacity-80">{item.reason}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}
