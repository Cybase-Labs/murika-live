'use client';

import Link from 'next/link';
import { useLocale } from 'next-intl';
import { CalendarClock, History, Play, Radio, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';

const WATCH_HISTORY_STORAGE_KEY = 'murikaPaidWatchedStreams';

const DEFAULT_IMAGES = [
  '/images/general/murika_about_us.png',
  '/images/auth/2148171587.jpg.jpeg',
  '/images/auth/122879.jpg.jpeg',
  '/images/auth/portrait-scary-african-shaman-female-with-petrified-cracked-skin-dreadlocks-holds-traditional-mask-dark-background-make-up-concept.jpg.jpeg',
];

type WatchHistoryItem = {
  id: string;
  type?: 'vod';
  streamId?: string;
  eventId?: string;
  title: string;
  artist: string;
  image?: string;
  playbackId?: string;
  recordingId?: string;
  watchedAt?: string;
  startAt?: string;
  endAt?: string;
  progress?: number;
};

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

function normalizeHistoryItem(entry: any): WatchHistoryItem | null {
  const isVod = entry?.type === 'vod';
  const streamId = isVod
    ? entry?.videoId || entry?.video_id || entry?.id
    : entry?.streamRouteId || entry?.streamId || entry?.stream_id || entry?.id;
  const title = entry?.title || entry?.event?.title;

  if (!streamId || !title) return null;

  return {
    id: String(entry?.id || streamId),
    type: isVod ? 'vod' : undefined,
    streamId: String(streamId),
    eventId: entry?.eventId || entry?.event_id || entry?.event?.id,
    title: String(title),
    artist: entry?.artist || entry?.creative_names || entry?.event?.creative_names || 'Murika',
    image: entry?.image || entry?.coverImageUrl || entry?.event?.coverImageUrl,
    playbackId: entry?.playbackId,
    recordingId:
      entry?.recordingId ||
      entry?.recording_id ||
      entry?.assetId ||
      entry?.asset_id ||
      entry?.muxAssetId ||
      entry?.mux_asset_id,
    watchedAt: entry?.watchedAt || entry?.updatedAt || entry?.createdAt,
    startAt: entry?.startAt || entry?.event?.startAt,
    endAt: entry?.endAt || entry?.event?.endAt,
    progress:
      entry?.progress !== undefined &&
      entry?.progress !== null &&
      Number.isFinite(Number(entry.progress))
        ? Number(entry.progress)
        : undefined,
  };
}

function getPlayerHref(locale: string, item: WatchHistoryItem) {
  if (item.type === 'vod') {
    return `/${locale}/browse/videos/${item.streamId}`;
  }

  const params = new URLSearchParams({ autoplay: '1' });

  if (item.eventId) params.set('eventId', item.eventId);
  if (item.title) params.set('title', item.title);
  if (item.artist) params.set('artist', item.artist);
  if (item.image) params.set('image', item.image);
  if (item.startAt) params.set('startAt', item.startAt);

  if (item.recordingId) {
    params.set('source', 'asset');
    params.set('streamId', item.streamId || '');
    return `/${locale}/browse/streams/${item.recordingId}/player?${params.toString()}`;
  }

  return `/${locale}/browse/streams/${item.streamId}/player?${params.toString()}`;
}

export default function WatchHistoryPage() {
  const locale = useLocale();
  const [savedItems, setSavedItems] = useState<WatchHistoryItem[]>([]);
  const [isHistoryLoaded, setIsHistoryLoaded] = useState(false);

  useEffect(() => {
    const loadHistory = () => {
      try {
        const raw = window.localStorage.getItem(WATCH_HISTORY_STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        const next = Array.isArray(parsed)
          ? parsed.map(normalizeHistoryItem).filter(Boolean)
          : [];

        setSavedItems(
          (next as WatchHistoryItem[]).sort(
            (left, right) => {
              const leftDate = Date.parse(left.watchedAt || '');
              const rightDate = Date.parse(right.watchedAt || '');
              return (
                (Number.isFinite(rightDate) ? rightDate : 0) -
                (Number.isFinite(leftDate) ? leftDate : 0)
              );
            }
          )
        );
      } catch {
        setSavedItems([]);
      } finally {
        setIsHistoryLoaded(true);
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

  const items = savedItems;
  const heroItem = items[0];
  const heroPoster = heroItem ? getPoster(heroItem, 0) : null;

  return (
    <main className="min-h-screen bg-[#05050b] text-white">
      <section className="relative min-h-[52vh] overflow-hidden px-4 pb-12 pt-32 md:px-8 md:pt-36 lg:px-16">
        {heroPoster ? (
          <img
            src={heroPoster}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_75%_25%,rgba(247,24,73,0.2),transparent_38%),linear-gradient(135deg,#14121a,#05050b_70%)]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-black/95 via-black/75 to-black/35" />
        <div className="absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-[#05050b] to-transparent" />

        <div className="relative z-10 mx-auto flex min-h-[36vh] max-w-7xl flex-col justify-end">
          <div className="max-w-4xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-xs font-black uppercase tracking-[0.24em] text-murika-yellow backdrop-blur">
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
              Pick up where you left off or revisit a stream you unlocked. Your latest activity
              appears first.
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

      <section className="relative z-10 px-4 pb-20 md:px-8 lg:px-16">
        <div className="mx-auto w-full max-w-7xl">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.24em] text-[#f71849]">
              Your library
            </p>
            <h2 className="mt-2 text-2xl font-black uppercase text-white md:text-3xl">
              Continue watching
            </h2>
          </div>

          <p className="text-sm font-semibold text-white/50">
            {isHistoryLoaded
              ? `${items.length} ${items.length === 1 ? 'item' : 'items'}`
              : 'Loading'}
          </p>
        </div>

        {!isHistoryLoaded ? (
          <div role="status" className="rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-10 text-center text-sm text-white/60">
            Loading your watch history…
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-white/15 bg-white/[0.025] px-6 py-12 text-center">
            <History className="h-10 w-10 text-white/45" />
            <h3 className="mt-4 text-lg font-black text-white">No watch history yet</h3>
            <p className="mt-2 max-w-md text-sm leading-6 text-white/60">
              Streams you unlock will appear here, ready to watch again.
            </p>
            <Link
              href={`/${locale}/browse`}
              className="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-[#f71849] px-5 text-sm font-black text-white transition hover:bg-[#de1642]"
            >
              <Radio className="h-4 w-4" />
              Explore streams
            </Link>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((item, index) => {
              const poster = getPoster(item, index);
              const progress =
                typeof item.progress === 'number'
                  ? Math.max(0, Math.min(100, item.progress))
                  : null;
              const playerHref = getPlayerHref(locale, item);
              const detailsHref = item.eventId
                ? `/${locale}/browse/events/${item.eventId}`
                : `/${locale}/browse`;

              return (
                <article
                  key={`${item.id}-${index}`}
                  className="group overflow-hidden rounded-xl border border-white/10 bg-[#111116] shadow-[0_18px_48px_rgba(0,0,0,0.3)] transition duration-300 hover:-translate-y-1 hover:border-white/20 hover:shadow-[0_24px_60px_rgba(0,0,0,0.45)]"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-[#17171d]">
                    <img
                      src={poster}
                      alt={item.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
                      onError={event => {
                        event.currentTarget.onerror = null;
                        event.currentTarget.src = getFallbackImage(index);
                      }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-transparent" />
                    <span className="absolute left-3 top-3 rounded-full bg-black/65 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.15em] text-white backdrop-blur">
                      {progress !== null && progress > 0
                        ? `${Math.round(progress)}% watched`
                        : item.type === 'vod'
                          ? 'Video'
                          : item.recordingId
                            ? 'Replay available'
                            : 'Watched'}
                    </span>
                    <div className="absolute inset-x-4 bottom-4">
                      <p className="line-clamp-2 text-lg font-black leading-tight text-white drop-shadow-lg">
                        {item.title}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-4 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="min-w-0 truncate text-sm font-bold text-white/80">
                        {item.artist}
                      </p>
                      <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-white/50">
                        <CalendarClock className="h-3.5 w-3.5 text-[#f98d21]" />
                        {formatLastWatched(item.watchedAt)}
                      </span>
                    </div>

                    {progress !== null && (
                      <div
                        role="progressbar"
                        aria-label={`${Math.round(progress)} percent watched`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.round(progress)}
                        className="h-1.5 overflow-hidden rounded-full bg-white/10"
                      >
                        <div
                          className="h-full rounded-full bg-[#f71849]"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    )}

                    <div className="flex gap-2.5">
                      <Link
                        href={playerHref}
                        className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-white px-4 text-sm font-black text-black transition hover:bg-white/90"
                      >
                        <Play className="h-4 w-4 fill-current" />
                        {progress !== null && progress > 0 && progress < 100
                          ? 'Resume'
                          : 'Watch again'}
                      </Link>
                      <Link
                        href={detailsHref}
                        className="inline-flex h-11 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] px-4 text-sm font-bold text-white transition hover:bg-white/10"
                      >
                        Details
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
        </div>
      </section>
    </main>
  );
}
