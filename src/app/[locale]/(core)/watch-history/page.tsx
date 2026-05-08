'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useLocale } from 'next-intl'

const WATCH_HISTORY = [
  {
    id: '1',
    title: 'DO YOU FEEL LOVE — Live From Nashville',
    artist: 'Bad Omens',
    image: '/images/hero-image.png',
    progress: 72,
    lastWatched: '2 hours ago',
    note: 'Resume from chorus',
  },
  {
    id: '7',
    title: 'LOST IN HEAVEN — Live from The O2',
    artist: 'Chase Atlantic',
    image: '/images/art-image-2.png',
    progress: 34,
    lastWatched: 'Yesterday',
    note: 'Paused at guest intro',
  },
  {
    id: '4',
    title: 'Live with The Seattle Symphony',
    artist: 'The Head And The Heart',
    image: '/images/landing2.png',
    progress: 91,
    lastWatched: '3 days ago',
    note: 'Nearly finished',
  },
  {
    id: '10',
    title: 'Live From Marathon Music Works',
    artist: 'Say Anything',
    image: '/images/general/portfolio.jpeg',
    progress: 18,
    lastWatched: 'Last week',
    note: 'Start of set',
  },
]

export default function WatchHistoryPage() {
  const locale = useLocale()

  return (
    <main className="min-h-screen bg-gradient-to-br from-[#05050b] via-[#0e0b11] to-[#13070f] px-4 pb-16 pt-28 text-white md:px-8 lg:px-16">
      <div className="mx-auto w-full max-w-7xl">
        <header className="mb-8">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-murika-yellow">Viewer Library</p>
          <h1 className="mt-1 text-4xl font-black uppercase leading-none md:text-6xl">Watch History</h1>
          <p className="mt-3 max-w-2xl text-white/70">Preview the continue-watching experience with saved progress, recent activity, and quick resume actions.</p>
        </header>

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {WATCH_HISTORY.map((item) => (
            <article key={item.id} className="group overflow-hidden rounded-[26px] border border-white/10 bg-white/[0.03] shadow-[0_18px_50px_rgba(0,0,0,0.35)]">
              <div className="relative h-56 w-full">
                <Image src={item.image} alt={item.title} fill className="object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/82 via-black/20 to-transparent" />
                <div className="absolute left-3 top-3 rounded-full border border-white/15 bg-black/45 px-3 py-1 text-xs font-bold uppercase tracking-widest text-white/85">{item.progress}% watched</div>
              </div>
              <div className="p-4">
                <p className="text-xs uppercase tracking-[0.18em] text-white/50">{item.lastWatched}</p>
                <h2 className="mt-1 line-clamp-2 text-xl font-black text-white">{item.title}</h2>
                <p className="mt-1 text-sm text-white/70">{item.artist}</p>
                <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full rounded-full bg-gradient-to-r from-brand-red via-murika-purple to-murika-yellow" style={{ width: `${item.progress}%` }} />
                </div>
                <p className="mt-3 text-xs text-white/60">{item.note}</p>
                <div className="mt-4 flex gap-2">
                  <Link href={`/${locale}/browse/events/${item.id}/player`} className="inline-flex flex-1 items-center justify-center rounded-xl bg-murika-purple px-3 py-2 text-sm font-bold text-white hover:brightness-110">Resume</Link>
                  <Link href={`/${locale}/browse/events/${item.id}`} className="inline-flex items-center justify-center rounded-xl border border-white/15 bg-black/30 px-3 py-2 text-sm font-semibold text-white hover:bg-black/45">Details</Link>
                </div>
              </div>
            </article>
          ))}
        </section>
      </div>
    </main>
  )
}
