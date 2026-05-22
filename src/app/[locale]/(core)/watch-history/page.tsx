'use client';

import Link from 'next/link';
import { useLocale } from 'next-intl';
import { CalendarClock, History, Play, Radio, RotateCcw } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

const WATCH_HISTORY_STORAGE_KEY = 'murikaPaidWatchedStreams';

const DEFAULT_IMAGES = [
  '/images/general/murika_about_us.png',
  '/images/auth/2148171587.jpg.jpeg',
  '/images/auth/122879.jpg.jpeg',
  '/images/auth/portrait-scary-african-shaman-female-with-petrified-cracked-skin-dreadlocks-holds-traditional-mask-dark-background-make-up-concept.jpg.jpeg',
];

type WatchHistoryItem = {
  id: string;
  streamId?: string;
  eventId?: string;
  title: string;
  artist: string;
  image?: string;
  playbackId?: string;
  watchedAt?: string;
  startAt?: string;
  endAt?: string;
  progress?: number;
  note?: string;
};

const FALLBACK_HISTORY: WatchHistoryItem[] = [
  {
    id: 'demo-1',
    title: 'Murika Live Sessions',
    artist: 'Murika Creator',
    image: DEFAULT_IMAGES[0],
    progress: 72,
    watchedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    note: 'Resume from your last unlocked stream',
  },
  {
    id: 'demo-2',
    title: 'Creative Night Replay',
    artist: 'Murika Live',
    image: DEFAULT_IMAGES[1],
    progress: 46,
    watchedAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    note: 'Continue watching',
  },
  {
    id: 'demo-3',
    title: 'Studio Session Highlights',
    artist: 'Murika Artists',
    image: DEFAULT_IMAGES[2],
    progress: 88,
    watchedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    note: 'Nearly finished',
  },
];

function getFallbackImage(index: number) {
  return DEFAULT_IMAGES[index % DEFAULT_IMAGES.length];
}

function getPoster(item: WatchHistoryItem, index: number) {
  if (item.image) return item.image;

  if (item.playbackId) {
    return `https://image.mux.com/${item.playbackId}/thumbnail.jpg?time=2`;
  }

  return getFallbackImage(index);
}

function formatLastWatched(value?: string) {
  if (!value) return 'Recently watched';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Recently watched';

  const diffMs = Date.now() - date.getTime();
  const minute = 60 * 1000;
  const hour = 60 * minute;
  const day = 24 * hour;

  if (diffMs < hour) {
    const minutes = Math.max(1, Math.round(diffMs / minute));
    return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'} ago`;
  }

  if (diffMs < day) {
    const hours = Math.max(1, Math.round(diffMs / hour));
    return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`;
  }

  if (diffMs < 7 * day) {
    const days = Math.max(1, Math.round(diffMs / day));
    return days === 1 ? 'Yesterday' : `${days} days ago`;
  }

  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
  }).format(date);
}

function normalizeHistoryItem(entry: any, index: number): WatchHistoryItem | null {
  const streamId = entry?.streamId || entry?.stream_id || entry?.id;
  const title = entry?.title || entry?.event?.title;

  if (!streamId || !title) return null;

  return {
    id: String(entry?.id || streamId),
    streamId: String(streamId),
    eventId: entry?.eventId || entry?.event_id || entry?.event?.id,
    title: String(title),
    artist: entry?.artist || entry?.creative_names || entry?.event?.creative_names || 'Murika',
    image: entry?.image || entry?.coverImageUrl || entry?.event?.coverImageUrl || getFallbackImage(index),
    playbackId: entry?.playbackId,
    watchedAt: entry?.watchedAt || entry?.updatedAt || entry?.createdAt,
    startAt: entry?.startAt || entry?.event?.startAt,
    endAt: entry?.endAt || entry?.event?.endAt,
    progress: Number.isFinite(Number(entry?.progress)) ? Number(entry.progress) : undefined,
    note: entry?.note || 'Ready to resume',
  };
}

export default function WatchHistoryPage() {
  const locale = useLocale();
  const [savedItems, setSavedItems] = useState<WatchHistoryItem[]>([]);

  useEffect(() => {
    const loadHistory = () => {
      try {
        const raw = window.localStorage.getItem(WATCH_HISTORY_STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        const next = Array.isArray(parsed)
          ? parsed
              .map((entry, index) => normalizeHistoryItem(entry, index))
              .filter(Boolean)
          : [];

        setSavedItems(next as WatchHistoryItem[]);
      } catch {
        setSavedItems([]);
      }
    };

    loadHistory();

    window.addEventListener('storage', loadHistory);
    window.addEventListener('murika:paid-watched-streams-updated', loadHistory);

    return () => {
      window.removeEventListener('storage', loadHistory);
      window.removeEventListener('murika:paid-watched-streams-updated', loadHistory);
    };
  }, []);

  const items = useMemo(
    () => (savedItems.length > 0 ? savedItems : FALLBACK_HISTORY),
    [savedItems]
  );
  const heroItem = items[0];
  const heroPoster = getPoster(heroItem, 0);

  return (
    <main className="min-h-screen bg-[#05050b] text-white">
      <section className="relative min-h-[72vh] overflow-hidden px-[var(--page-gutter)] pb-14 pt-36">
        <img
          src={heroPoster}
          alt={heroItem.title}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-black/60" />
        <div className="absolute inset-0 bg-gradient-to-r from-black via-black/82 to-black/30" />
        <div className="absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-[#05050b] to-transparent" />

        <div className="relative z-10 mx-auto flex min-h-[54vh] max-w-7xl flex-col justify-end">
          <div className="max-w-4xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-black uppercase tracking-[0.28em] text-murika-yellow backdrop-blur">
              <History className="h-4 w-4" />
              Viewer Library
            </div>

            <h1
              className="mt-5 text-4xl font-black uppercase leading-[0.86] text-white md:text-6xl lg:text-7xl"
              style={{ fontFamily: 'Glancyr' }}
            >
              Watch History
            </h1>

            <p className="mt-6 max-w-2xl text-base font-semibold leading-8 text-white/72 md:text-lg">
              Resume paid streams and replays you unlocked on Murika. Your most recent watch is
              ready first, with quick paths back to the player.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href={`/${locale}/browse`}
                className="inline-flex h-12 items-center gap-2 rounded-full bg-[#f71849] px-6 text-sm font-black text-white shadow-[0_18px_45px_rgba(247,24,73,0.28)] transition hover:bg-[#de1642]"
              >
                <Radio className="h-4 w-4" />
                Browse live streams
              </Link>

              <Link
                href={`/${locale}/browse/see-all/replays`}
                className="inline-flex h-12 items-center gap-2 rounded-full border border-white/15 bg-white/10 px-6 text-sm font-black text-white backdrop-blur transition hover:bg-white/15"
              >
                <RotateCcw className="h-4 w-4" />
                Recent replays
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="relative z-10 mx-auto max-w-7xl px-[var(--page-gutter)] pb-20">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.24em] text-[#f71849]">
              Paid and Watched
            </p>
            <h2 className="mt-2 text-2xl font-black uppercase text-white md:text-3xl">
              Continue watching
            </h2>
          </div>

          <p className="text-sm font-semibold text-white/50">
            {savedItems.length > 0
              ? `${savedItems.length} saved ${savedItems.length === 1 ? 'stream' : 'streams'}`
              : 'Preview library'}
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {items.map((item, index) => {
            const poster = getPoster(item, index);
            const progress = Math.max(12, Math.min(100, item.progress ?? 100));
            const playerHref = item.streamId
              ? `/${locale}/browse/streams/${item.streamId}/player?autoplay=1`
              : `/${locale}/browse`;
            const detailsHref = item.eventId
              ? `/${locale}/browse/events/${item.eventId}`
              : `/${locale}/browse`;

            return (
              <article
                key={`${item.id}-${index}`}
                className="group overflow-hidden rounded-[18px] border border-white/10 bg-white/[0.045] shadow-[0_22px_70px_rgba(0,0,0,0.32)] backdrop-blur"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-[#111]">
                  <img
                    src={poster}
                    alt={item.title}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    onError={event => {
                      event.currentTarget.src = getFallbackImage(index);
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/86 via-black/12 to-transparent" />
                  <div className="absolute left-4 top-4 rounded-full border border-white/15 bg-black/55 px-3 py-1 text-[11px] font-black uppercase tracking-[0.16em] text-white backdrop-blur">
                    {progress}% watched
                  </div>
                  <div className="absolute bottom-4 left-4 right-4">
                    <p className="line-clamp-2 text-lg font-black uppercase leading-tight text-white">
                      {item.title}
                    </p>
                  </div>
                </div>

                <div className="p-5">
                  <div className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.2em] text-white/45">
                    <CalendarClock className="h-3.5 w-3.5 text-[#f98d21]" />
                    {formatLastWatched(item.watchedAt)}
                  </div>

                  <p className="mt-3 line-clamp-1 text-sm font-black text-white/70">
                    {item.artist}
                  </p>

                  <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-[#f71849]"
                      style={{ width: `${progress}%` }}
                    />
                  </div>

                  <p className="mt-3 min-h-5 text-sm font-semibold text-white/52">{item.note}</p>

                  <div className="mt-5 flex gap-3">
                    <Link
                      href={playerHref}
                      className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-white px-4 text-sm font-black text-black transition hover:bg-white/90"
                    >
                      <Play className="h-4 w-4 fill-current" />
                      Resume
                    </Link>

                    <Link
                      href={detailsHref}
                      className="inline-flex h-11 items-center justify-center rounded-full border border-white/15 bg-white/5 px-5 text-sm font-black text-white transition hover:bg-white/10"
                    >
                      Details
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}
