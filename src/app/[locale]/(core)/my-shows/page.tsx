'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
import { CalendarDays, Check, Loader2 } from 'lucide-react';

import { getLivestreams, getRecordedAssets } from '@/services/events';
import { getVodThumbnail, listVodVideos } from '@/services/vod';
import { isLivestreamLive } from '@/lib/livestreamStatus';
import { getStreamUrl } from '@/utils/fileStreaming';

type MyShowItem = {
  id: string;
  title: string;
  artist: string;
  image: string;
  date?: string;
  badge: string;
  href: string;
};

const FALLBACK_IMAGE = '/images/hero-image.png';

function readSavedIds() {
  try {
    const raw = localStorage.getItem('murikaMyShows');
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function getEventFromSource(source: any) {
  return source?.event || source?.owner || {};
}

function getSourceImage(source: any) {
  const event = getEventFromSource(source);

  return (
    (event.coverImageFileId ? getStreamUrl(event.coverImageFileId) : null) ||
    event.coverImageUrl ||
    source?.owner?.coverImageUrl ||
    (source?.playbackId
      ? `https://image.mux.com/${source.playbackId}/thumbnail.jpg?time=2&width=1200&fit_mode=preserve`
      : '') ||
    FALLBACK_IMAGE
  );
}

function getSourceTitle(source: any, fallback: string) {
  const event = getEventFromSource(source);

  return event.title || source?.owner?.eventTitle || source?.owner?.title || fallback;
}

function getSourceArtist(source: any) {
  const event = getEventFromSource(source);
  const names = event.creative_names ?? source?.owner?.creative_names;

  if (Array.isArray(names)) return names.filter(Boolean).join(', ') || 'Murika creator';

  return names || 'Murika creator';
}

function formatDate(value?: string) {
  if (!value) return '';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '';

  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(date);
}

function buildPlayerHref(
  locale: string,
  routeId: string,
  options: { source?: 'asset'; eventId?: string; title?: string; artist?: string; image?: string }
) {
  const params = new URLSearchParams({ autoplay: '1' });

  if (options.source) params.set('source', options.source);
  if (options.eventId) params.set('eventId', options.eventId);
  if (options.title) params.set('title', options.title);
  if (options.artist) params.set('artist', options.artist);
  if (options.image) params.set('image', options.image);

  return `/${locale}/browse/streams/${routeId}/player?${params.toString()}`;
}

function getBadgeClass(status: string) {
  switch (status) {
    case 'Live':
      return 'bg-brand-red text-white';
    case 'Upcoming':
      return 'bg-murika-yellow text-black';
    case 'Video':
      return 'bg-murika-purple text-white';
    default:
      return 'bg-white/15 text-white';
  }
}

export default function MyShowsPage() {
  const locale = useLocale();
  const [savedShowIds, setSavedShowIds] = useState<string[]>([]);

  useEffect(() => {
    const syncMyShows = () => {
      setSavedShowIds(Array.from(new Set(readSavedIds())));
    };

    syncMyShows();
    window.addEventListener('storage', syncMyShows);
    window.addEventListener('murika:myshows-updated', syncMyShows as EventListener);

    return () => {
      window.removeEventListener('storage', syncMyShows);
      window.removeEventListener('murika:myshows-updated', syncMyShows as EventListener);
    };
  }, []);

  const hasSaved = savedShowIds.length > 0;
  const savedSet = useMemo(() => new Set(savedShowIds), [savedShowIds]);

  const livestreamsQuery = useQuery({
    queryKey: ['my-shows-livestreams'],
    queryFn: () => getLivestreams({ limit: 100 }),
    enabled: hasSaved,
    staleTime: 30_000,
    retry: false,
  });

  const replaysQuery = useQuery({
    queryKey: ['my-shows-replays'],
    queryFn: () => getRecordedAssets({ limit: 100 }),
    enabled: hasSaved,
    staleTime: 30_000,
    retry: false,
  });

  const vodQuery = useQuery({
    queryKey: ['my-shows-vod'],
    queryFn: () => listVodVideos(),
    enabled: hasSaved,
    staleTime: 30_000,
    retry: false,
  });

  const items = useMemo<MyShowItem[]>(() => {
    const collected = new Map<string, MyShowItem>();

    const livestreams = livestreamsQuery.data?.data ?? [];

    for (const stream of livestreams) {
      const streamId = String(stream?.id || stream?.streamId || '');

      if (!streamId || !savedSet.has(streamId)) continue;

      const event = getEventFromSource(stream);
      const title = getSourceTitle(stream, 'Live on Murika');
      const artist = getSourceArtist(stream);
      const image = getSourceImage(stream);
      const isLive = isLivestreamLive(stream);

      collected.set(streamId, {
        id: streamId,
        title,
        artist,
        image,
        date: formatDate(event.startAt),
        badge: isLive ? 'Live' : 'Upcoming',
        href: buildPlayerHref(locale, streamId, {
          eventId: event.id,
          title,
          artist,
          image,
        }),
      });
    }

    const replays = replaysQuery.data?.data ?? [];

    for (const asset of replays) {
      const ids = [asset?.id, asset?.muxAssetId, asset?.mux_asset_id]
        .filter(Boolean)
        .map(String);
      const matchedId = ids.find(id => savedSet.has(id));

      if (!matchedId) continue;

      const event = getEventFromSource(asset);
      const title = getSourceTitle(asset, 'Recorded replay');
      const artist = getSourceArtist(asset);
      const image = getSourceImage(asset);

      collected.set(matchedId, {
        id: matchedId,
        title,
        artist,
        image,
        date: formatDate(event.startAt),
        badge: 'Replay',
        href: buildPlayerHref(locale, String(asset?.id || matchedId), {
          source: 'asset',
          eventId: event.id,
          title,
          artist,
          image,
        }),
      });
    }

    for (const video of vodQuery.data ?? []) {
      if (!savedSet.has(video.id)) continue;

      collected.set(video.id, {
        id: video.id,
        title: video.title || 'Untitled video',
        artist: 'Murika creator',
        image: getVodThumbnail(video),
        date: formatDate(video.createdAt),
        badge: video.isPaidContent ? 'Premium' : 'Video',
        href: `/${locale}/browse/videos/${video.id}`,
      });
    }

    return Array.from(collected.values());
  }, [livestreamsQuery.data, replaysQuery.data, vodQuery.data, savedSet, locale]);

  const isFetching =
    hasSaved && (livestreamsQuery.isFetching || replaysQuery.isFetching || vodQuery.isFetching);
  const needsSignIn = Boolean(livestreamsQuery.error || replaysQuery.error);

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
          <h1 className="page-title">
            My Shows
          </h1>
          <p className="mt-3 max-w-xl text-sm text-white/50">
            Everything you saved — live broadcasts, upcoming shows, replays and videos.
          </p>
        </header>

        <section>
          <div className="mb-6 flex items-center justify-between gap-4">
            <h2 className="font-body text-xl font-semibold text-white md:text-2xl">
              Live & Upcoming
            </h2>
            <Link
              href={`/${locale}/browse`}
              className="inline-flex items-center gap-2 rounded-lg bg-white/15 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/25"
            >
              <CalendarDays className="h-4 w-4" />
              Browse schedule
            </Link>
          </div>

          {!hasSaved ? (
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-8 text-center">
              <p className="text-base text-white/80">No shows saved yet.</p>
              <Link
                href={`/${locale}/browse`}
                className="mt-4 inline-flex rounded-lg bg-brand-red px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-red/80"
              >
                Browse Shows
              </Link>
            </div>
          ) : isFetching && items.length === 0 ? (
            <div className="flex items-center justify-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-10 text-sm text-white/60">
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
              Loading your saved shows…
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-8 text-center">
              <p className="text-base text-white/80">
                {needsSignIn
                  ? 'Sign in to see your saved livestreams and replays.'
                  : 'Your saved shows are no longer available.'}
              </p>
              <Link
                href={
                  needsSignIn
                    ? `/${locale}/signin?redirect=${encodeURIComponent('/my-shows')}`
                    : `/${locale}/browse`
                }
                className="mt-4 inline-flex rounded-lg bg-brand-red px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-red/80"
              >
                {needsSignIn ? 'Sign in' : 'Browse Shows'}
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {items.map(item => (
                <article
                  key={item.id}
                  className="group relative overflow-hidden rounded-xl border border-white/10 bg-[#0a0a0a] shadow-[0_14px_30px_rgba(0,0,0,0.45)]"
                >
                  <Link href={item.href} className="block">
                    <div className="relative h-[420px] overflow-hidden">
                      <img
                        src={item.image}
                        alt={item.title}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                        loading="lazy"
                        onError={event => {
                          event.currentTarget.onerror = null;
                          event.currentTarget.src = FALLBACK_IMAGE;
                        }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                      <div className="absolute left-3 top-3 z-20 flex flex-wrap items-center gap-2 text-[10px] font-bold md:text-[11px]">
                        <span
                          className={`rounded-md border border-white/20 px-2.5 py-1 uppercase tracking-wide shadow-[0_6px_18px_rgba(0,0,0,0.28)] backdrop-blur-sm ${getBadgeClass(item.badge)}`}
                        >
                          {item.badge}
                        </span>
                        {item.date && (
                          <span className="rounded-md border border-white/15 bg-black/65 px-2.5 py-1 text-white shadow-[0_6px_18px_rgba(0,0,0,0.28)] backdrop-blur-sm">
                            {item.date}
                          </span>
                        )}
                      </div>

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

                  <button
                    type="button"
                    onClick={() => removeFromMyShows(item.id)}
                    aria-label="Remove from My Shows"
                    className="absolute right-3 top-3 z-20 inline-flex h-10 w-10 items-center justify-center rounded-md bg-white/50 text-white backdrop-blur-sm transition hover:bg-white/65"
                  >
                    <Check className="h-5 w-5" />
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
