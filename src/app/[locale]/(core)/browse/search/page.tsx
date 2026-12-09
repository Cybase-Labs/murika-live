'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useLocale } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import {
  CalendarDays,
  Loader2,
  Play,
  Search,
  UserRound,
  Video,
} from 'lucide-react';

import { API_BASE_URL } from '@/config/api';
import { getAllEvents, type Event } from '@/services/events';
import { listVodVideos, getVodThumbnail } from '@/services/vod';
import { getStreamUrl } from '@/utils/fileStreaming';

const RESULT_LIMIT = 12;

type CreatorResult = {
  id: string;
  username?: string;
  stage_name?: string;
  official_name?: string;
  title?: string | null;
  short_bio?: string;
  profile_image_file_id?: string | null;
  profile_image_url?: string;
  user_type?: string;
};

function formatDate(value?: string) {
  if (!value) return '';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

function creatorName(creator: CreatorResult) {
  return (
    creator.stage_name ||
    creator.official_name ||
    creator.username ||
    'Murika creator'
  );
}

function creatorImage(creator: CreatorResult) {
  const streamed = creator.profile_image_file_id
    ? getStreamUrl(creator.profile_image_file_id)
    : null;

  return streamed || creator.profile_image_url || '';
}

function eventImage(event: Event) {
  return (
    (event.coverImageFileId ? getStreamUrl(event.coverImageFileId) : null) ||
    event.coverImageUrl ||
    '/images/hero-image.png'
  );
}

function ResultRow({
  href,
  image,
  title,
  meta,
  description,
  badge,
  round,
}: {
  href: string;
  image: string;
  title: string;
  meta?: string;
  description?: string;
  badge?: string;
  round?: boolean;
}) {
  return (
    <Link
      href={href}
      className="group flex flex-col gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-3 transition hover:border-primary/45 hover:bg-white/[0.06] sm:flex-row sm:items-center"
    >
      <div
        className={`relative shrink-0 overflow-hidden bg-black ${
          round
            ? 'h-20 w-20 rounded-full sm:h-24 sm:w-24'
            : 'aspect-video w-full rounded-xl sm:w-64'
        }`}
      >
        {image ? (
          <img
            src={image}
            alt={title}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="grid h-full w-full place-items-center text-white/40">
            {round ? <UserRound className="h-8 w-8" /> : <Video className="h-8 w-8" />}
          </div>
        )}

        {!round && (
          <span className="absolute inset-0 grid place-items-center bg-black/25 opacity-0 transition group-hover:opacity-100">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-white text-black">
              <Play className="h-5 w-5 fill-current" />
            </span>
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        {badge && (
          <span className="mb-2 inline-flex rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-white/80">
            {badge}
          </span>
        )}
        <h3 className="line-clamp-2 text-lg font-bold leading-snug text-white transition group-hover:text-primary">
          {title}
        </h3>
        {meta && <p className="mt-1.5 truncate text-sm text-white/55">{meta}</p>}
        {description && (
          <p className="mt-2 line-clamp-2 text-sm leading-6 text-white/40">
            {description}
          </p>
        )}
      </div>
    </Link>
  );
}

function BrowseSearchPageContent() {
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();

  const query = (searchParams.get('q') || '').trim();
  const [input, setInput] = useState(query);

  useEffect(() => {
    setInput(query);
  }, [query]);

  const eventsQuery = useQuery({
    queryKey: ['browse-search-events', query],
    queryFn: () => getAllEvents({ search: query, limit: RESULT_LIMIT }),
    enabled: query.length > 0,
  });

  const videosQuery = useQuery({
    queryKey: ['browse-search-videos'],
    queryFn: () => listVodVideos(),
    enabled: query.length > 0,
  });

  const creatorsQuery = useQuery({
    queryKey: ['browse-search-creators', query],
    queryFn: async () => {
      const response = await axios.get(`${API_BASE_URL}/v1/profiles/all`, {
        params: { search: query, limit: 8 },
        paramsSerializer: { indexes: null },
      });

      const body = response.data;
      const data = body?.data?.data ?? body?.data ?? body ?? [];

      return (Array.isArray(data) ? data : []) as CreatorResult[];
    },
    enabled: query.length > 0,
  });

  const videos = useMemo(() => {
    const needle = query.toLowerCase();
    const all = videosQuery.data ?? [];

    return all
      .filter(video => {
        if (!needle) return false;

        return (
          video.title?.toLowerCase().includes(needle) ||
          video.description?.toLowerCase().includes(needle) ||
          (video.tags ?? []).some(tag => String(tag).toLowerCase().includes(needle))
        );
      })
      .slice(0, RESULT_LIMIT);
  }, [query, videosQuery.data]);

  const events = (eventsQuery.data?.events ?? []).slice(0, RESULT_LIMIT);
  const creators = creatorsQuery.data ?? [];

  const isSearching =
    eventsQuery.isFetching || videosQuery.isFetching || creatorsQuery.isFetching;

  const totalResults = events.length + videos.length + creators.length;

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const value = input.trim();

    if (!value) return;

    router.push(`/${locale}/browse/search?q=${encodeURIComponent(value)}`);
  };

  return (
    <main className="min-h-screen bg-[#020202] px-4 pb-20 pt-28 text-white md:px-8 lg:px-16">
      <div className="mx-auto w-full max-w-5xl">
        <header className="mb-10">
          <h1 className="font-heading text-4xl font-black uppercase tracking-tight md:text-5xl">
            Search
          </h1>

          <form
            role="search"
            onSubmit={handleSubmit}
            className="mt-6 flex items-center gap-3 rounded-full border border-white/15 bg-white/[0.06] px-5 py-3 focus-within:border-primary/60"
          >
            <Search className="h-5 w-5 shrink-0 text-white/50" />
            <input
              type="search"
              value={input}
              onChange={event => setInput(event.target.value)}
              placeholder="Search events, videos, creators..."
              autoFocus
              className="w-full bg-transparent text-[15px] text-white outline-none placeholder:text-white/40"
            />
            <button
              type="submit"
              className="shrink-0 rounded-full bg-primary px-5 py-2 text-sm font-bold text-white transition hover:bg-primary/85"
            >
              Search
            </button>
          </form>

          {query && (
            <p className="mt-4 flex items-center gap-2 text-sm text-white/50">
              {isSearching ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : null}
              {isSearching
                ? `Searching for “${query}”…`
                : `${totalResults} result${totalResults === 1 ? '' : 's'} for “${query}”`}
            </p>
          )}
        </header>

        {!query ? (
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-10 text-center">
            <p className="text-lg text-white/70">
              Type a keyword to find live shows, replays, videos and creators.
            </p>
          </div>
        ) : totalResults === 0 && !isSearching ? (
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-10 text-center">
            <p className="text-lg text-white/80">No results found.</p>
            <p className="mt-2 text-sm text-white/45">
              Try a different keyword or browse everything on Murika.
            </p>
            <Link
              href={`/${locale}/browse`}
              className="mt-5 inline-flex rounded-lg bg-brand-red px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-red/80"
            >
              Browse all
            </Link>
          </div>
        ) : (
          <div className="space-y-12">
            {creators.length > 0 && (
              <section>
                <h2 className="mb-4 flex items-center gap-2 text-xs font-black uppercase tracking-[0.18em] text-white/45">
                  <UserRound className="h-4 w-4 text-primary" />
                  Creators
                </h2>

                <div className="grid gap-3 sm:grid-cols-2">
                  {creators.map(creator => {
                    const key = creator.username || creator.id;
                    const image = creatorImage(creator);

                    return (
                      <ResultRow
                        key={creator.id}
                        href={`/${locale}/browse/creators/${encodeURIComponent(key)}/videos`}
                        image={image}
                        title={creatorName(creator)}
                        meta={creator.title || creator.short_bio || 'Creative on Murika'}
                        round
                      />
                    );
                  })}
                </div>
              </section>
            )}

            {events.length > 0 && (
              <section>
                <h2 className="mb-4 flex items-center gap-2 text-xs font-black uppercase tracking-[0.18em] text-white/45">
                  <CalendarDays className="h-4 w-4 text-primary" />
                  Events
                </h2>

                <div className="space-y-3">
                  {events.map(event => (
                    <ResultRow
                      key={event.id}
                      href={`/${locale}/browse/events/${event.id}`}
                      image={eventImage(event)}
                      title={event.title}
                      badge={event.isLivestream ? 'Livestream' : 'Event'}
                      meta={formatDate(event.startAt)}
                      description={event.description}
                    />
                  ))}
                </div>
              </section>
            )}

            {videos.length > 0 && (
              <section>
                <h2 className="mb-4 flex items-center gap-2 text-xs font-black uppercase tracking-[0.18em] text-white/45">
                  <Video className="h-4 w-4 text-primary" />
                  Videos
                </h2>

                <div className="space-y-3">
                  {videos.map(video => (
                    <ResultRow
                      key={video.id}
                      href={`/${locale}/browse/videos/${video.id}`}
                      image={getVodThumbnail(video)}
                      title={video.title || 'Untitled video'}
                      badge={video.isPaidContent ? 'Premium video' : 'Video'}
                      meta={formatDate(video.createdAt)}
                      description={video.description}
                    />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </main>
  );
}

export default function BrowseSearchPage() {
  return (
    <Suspense
      fallback={
        <main className="grid min-h-screen place-items-center bg-[#020202] text-white">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </main>
      }
    >
      <BrowseSearchPageContent />
    </Suspense>
  );
}
