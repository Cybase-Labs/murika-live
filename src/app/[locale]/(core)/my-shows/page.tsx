'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { CalendarDays, Check } from 'lucide-react';
import { useLocale } from 'next-intl';

type MyShowItem = {
  id: string;
  title: string;
  artist: string;
  image: string;
  date?: string;
  access?: string;
  badge?: string;
};

const MY_SHOWS_CATALOG: Record<string, MyShowItem> = {
  '1': {
    id: '1',
    title: 'Design Systems Live Critique',
    artist: 'Murika Studio',
    image: '/images/hero-image.png',
    badge: 'Live on Murika',
    access: 'All Access',
    date: 'Apr 18',
  },
  '2': {
    id: '2',
    title: 'Creative Leadership AMA',
    artist: 'Aline Nshimiyimana',
    image: '/images/events-knowledgehub.jpeg',
    badge: 'Live on Murika',
    access: 'All Access',
    date: 'Apr 21',
  },
  '3': {
    id: '3',
    title: 'Build Better Portfolio Stories',
    artist: 'Kigali Makers Guild',
    image: '/images/landing1.png',
    badge: 'New',
    access: 'All Access',
    date: 'May 7',
  },
  '4': {
    id: '4',
    title: 'From Idea to Impact Workshop',
    artist: 'Murika Academy',
    image: '/images/landing2.png',
    badge: 'Premiere',
    access: 'All Access',
    date: 'Apr 24',
  },
  '5': {
    id: '5',
    title: 'Funding Your Creative Career',
    artist: 'Nadia U.',
    image: '/images/art-image-1.png',
    badge: 'Replay',
    access: 'All Access',
    date: 'Apr 25',
  },
  '6': {
    id: '6',
    title: 'Brand Voice Sprint Session',
    artist: 'Creative Circle',
    image: '/images/for_clients.jpeg',
    badge: 'Replay',
    access: 'All Access',
    date: 'Apr 27',
  },
  '7': {
    id: '7',
    title: 'Motion Graphics Office Hours',
    artist: 'Pixel Craft Team',
    image: '/images/art-image-2.png',
    badge: 'Live on Murika',
    access: 'All Access',
    date: 'Apr 29',
  },
  '8': {
    id: '8',
    title: 'Community Storytelling Night',
    artist: 'Murika Community',
    image: '/images/art-image-3.png',
    badge: 'Premiere',
    access: 'All Access',
    date: 'Apr 30',
  },
  '9': {
    id: '9',
    title: 'Photography for Product Launches',
    artist: 'Lens Collective',
    image: '/images/for_creatives.jpeg',
    badge: 'Replay',
    access: 'All Access',
    date: 'May 2',
  },
  '10': {
    id: '10',
    title: 'AI Tools for Creative Workflow',
    artist: 'Future Makers Hub',
    image: '/images/general/portfolio.jpeg',
    badge: 'Live on Murika',
    access: 'All Access',
    date: 'May 4',
  },
};

function normalizeShowId(id: string) {
  return id.startsWith('ls') ? `${Math.min(10, Number(id.slice(2)) + 1)}` : id;
}

function getBadgeClass(status: string) {
  switch (status) {
    case 'Live on Murika':
      return 'bg-brand-red text-white';
    case 'Premiere':
      return 'bg-murika-yellow text-black';
    case 'Replay':
      return 'bg-murika-purple text-white';
    case 'New':
      return 'bg-white text-black';
    default:
      return 'bg-white/15 text-white';
  }
}

export default function MyShowsPage() {
  const locale = useLocale();
  const [savedShowIds, setSavedShowIds] = useState<string[]>([]);

  useEffect(() => {
    const syncMyShows = () => {
      try {
        const raw = localStorage.getItem('murikaMyShows');
        const parsed = raw ? JSON.parse(raw) : [];
        const ids = Array.isArray(parsed) ? parsed.map(id => normalizeShowId(String(id))) : [];
        setSavedShowIds(Array.from(new Set(ids)));
      } catch {
        setSavedShowIds([]);
      }
    };

    syncMyShows();
    window.addEventListener('storage', syncMyShows);
    window.addEventListener('murika:myshows-updated', syncMyShows as EventListener);

    return () => {
      window.removeEventListener('storage', syncMyShows);
      window.removeEventListener('murika:myshows-updated', syncMyShows as EventListener);
    };
  }, []);

  const items = useMemo(
    () => savedShowIds.map(id => MY_SHOWS_CATALOG[id]).filter(Boolean),
    [savedShowIds]
  );

  const removeFromMyShows = (id: string) => {
    setSavedShowIds(prev => {
      const next = prev.filter(showId => showId !== id);
      localStorage.setItem('murikaMyShows', JSON.stringify(next));
      window.dispatchEvent(new Event('murika:myshows-updated'));
      return next;
    });
  };

  return (
    <main className="min-h-screen bg-[#020202] px-4 pb-20 pt-28 text-white md:px-8 lg:px-16">
      <div className="mx-auto w-full max-w-7xl">
        <header className="mb-12">
          <h1 className="font-heading text-4xl font-black uppercase tracking-tight md:text-6xl">
            My Shows
          </h1>
        </header>

        <section>
          <div className="mb-6 flex items-center justify-between gap-4">
            <h2 className="font-body text-xl font-semibold text-white md:text-2xl">
              Live & Upcoming
            </h2>
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-lg bg-white/15 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/25"
            >
              <CalendarDays className="h-4 w-4" />
              Schedule
            </button>
          </div>

          {items.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-8 text-center">
              <p className="text-base text-white/80">No shows saved yet.</p>
              <Link
                href={`/${locale}/browse`}
                className="mt-4 inline-flex rounded-lg bg-brand-red px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-red/80"
              >
                Browse Shows
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {items.map(item => {
                const detailSuffix = item.badge === 'Replay' ? '?source=asset' : '';
                return (
                  <article
                    key={item.id}
                    className="group relative overflow-hidden rounded-xl border border-white/10 bg-[#0a0a0a] shadow-[0_14px_30px_rgba(0,0,0,0.45)]"
                  >
                    <Link
                      href={`/${locale}/browse/events/${item.id}${detailSuffix}`}
                      className="block"
                    >
                      <div className="relative h-[420px] overflow-hidden">
                        <Image
                          src={item.image}
                          alt={item.title}
                          fill
                          className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                          sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                        <div className="absolute left-3 top-3 z-20 flex flex-wrap items-center gap-2 text-[10px] font-bold md:text-[11px]">
                          {item.badge && (
                            <span
                              className={`rounded-md border border-white/20 px-2.5 py-1 uppercase tracking-wide shadow-[0_6px_18px_rgba(0,0,0,0.28)] backdrop-blur-sm ${getBadgeClass(item.badge)}`}
                            >
                              {item.badge}
                            </span>
                          )}
                          {item.date && (
                            <span className="rounded-md border border-white/15 bg-black/65 px-2.5 py-1 text-white shadow-[0_6px_18px_rgba(0,0,0,0.28)] backdrop-blur-sm">
                              {item.date}
                            </span>
                          )}
                          {item.access && (
                            <span className="rounded-md border border-white/15 bg-black/65 px-2.5 py-1 text-white shadow-[0_6px_18px_rgba(0,0,0,0.28)] backdrop-blur-sm">
                              {item.access}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={event => {
                            event.preventDefault();
                            event.stopPropagation();
                            removeFromMyShows(item.id);
                          }}
                          aria-label="Remove from My Shows"
                          className="absolute right-3 top-3 z-20 inline-flex h-10 w-10 items-center justify-center rounded-md bg-white/50 text-white backdrop-blur-sm transition hover:bg-white/65"
                        >
                          <Check className="h-5 w-5" />
                        </button>

                        <div className="absolute bottom-0 left-0 right-0 z-20 p-5 md:p-4">
                          <h3 className="font-heading text-3xl font-black uppercase leading-none text-white md:text-4xl">
                            {item.artist}
                          </h3>
                          <p className="mt-2 line-clamp-2 font-body text-2xl font-bold uppercase leading-tight text-white/95 md:text-3xl">
                            {item.title}
                          </p>
                        </div>
                      </div>
                    </Link>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
