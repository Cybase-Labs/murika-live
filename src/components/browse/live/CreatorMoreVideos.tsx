'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Loader2, Play } from 'lucide-react';
import { getLivestreams, type LiveStream } from '@/services/live-events';
import { getVodThumbnail, listVodVideos, type VodVideo } from '@/services/vod';
import { getStreamUrl } from '@/utils/fileStreaming';

type Props = {
  locale: string;
  stream: LiveStream;
};

type MoreItem = {
  key: string;
  href: string;
  title: string;
  subtitle: string;
  image: string;
  badge: string;
  badgeClass: string;
};

function toArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map(item => String(item || '').trim()).filter(Boolean);
  }
  if (typeof value === 'string') {
    return value
      .split(',')
      .map(item => item.trim())
      .filter(Boolean);
  }
  return [];
}

function normalizeName(value: unknown) {
  return String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function getOwnerIds(event: any): string[] {
  const values = [
    event?.organiserUserId,
    event?.organizerUserId,
    event?.creative_profile_id,
    event?.creativeProfileId,
    event?.ownerId,
    event?.userId,
  ];
  return Array.from(
    new Set(
      values
        .filter(value => value !== undefined && value !== null && String(value).trim())
        .map(value => String(value).trim().toLowerCase())
    )
  );
}

function getOwnerNames(event: any): string[] {
  const profile = event?.organiserProfile || event?.organizerProfile;
  return Array.from(
    new Set(
      [
        ...toArray(event?.creative_names),
        profile?.displayName,
        profile?.display_name,
        profile?.name,
        profile?.official_name,
        profile?.stage_name,
      ]
        .map(normalizeName)
        .filter(Boolean)
    )
  );
}

function isSameOwner(current: any, candidate: any) {
  const currentIds = getOwnerIds(current);
  const candidateIds = getOwnerIds(candidate);
  if (currentIds.length > 0 && candidateIds.length > 0) {
    return currentIds.some(id => candidateIds.includes(id));
  }

  const currentNames = getOwnerNames(current);
  const candidateNames = getOwnerNames(candidate);
  return currentNames.some(name => candidateNames.includes(name));
}

function getStreamImage(stream: LiveStream) {
  const event = stream.event as any;
  const coverFileId = event?.coverImageFileId || event?.cover_image_file_id;
  const streamedCover = coverFileId ? getStreamUrl(coverFileId) : null;
  if (streamedCover) return streamedCover;
  if (event?.coverImageUrl) return event.coverImageUrl;
  if (event?.cover_image_url) return event.cover_image_url;

  const profile = event?.organiserProfile || event?.organizerProfile;
  const profileFileId = profile?.profile_image_file_id || profile?.profileImageFileId;
  const streamedProfile = profileFileId ? getStreamUrl(profileFileId) : null;
  if (streamedProfile) return streamedProfile;

  const playbackId =
    stream.playbackId ||
    stream.playbackIds?.find(item => item.policy === 'public')?.id ||
    stream.playbackIds?.[0]?.id;
  if (playbackId) {
    return `https://image.mux.com/${playbackId}/thumbnail.jpg?time=2&width=1200&fit_mode=preserve`;
  }

  return '/images/hero-image.png';
}

function getStreamBadge(stream: LiveStream) {
  const status = String(stream.appStatus || stream.status || '').toLowerCase();
  if (status === 'live' || status === 'active') {
    return { badge: 'Live', badgeClass: 'bg-[#f71849] text-white' };
  }
  if (status === 'ended' || status === 'idle') {
    return { badge: 'Replay', badgeClass: 'bg-purple-500/80 text-white' };
  }
  return { badge: 'Upcoming', badgeClass: 'bg-white/15 text-white/75' };
}

function getVodImage(video: any) {
  const coverFileId =
    video?.coverImageFileId || video?.cover_image_file_id || video?.thumbnailFileId;
  const streamedCover = coverFileId ? getStreamUrl(coverFileId) : null;
  if (streamedCover) return streamedCover;
  return getVodThumbnail(video);
}

function normalizeVodList(payload: any): VodVideo[] {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.data?.data)) return payload.data.data;
  return [];
}

export default function CreatorMoreVideos({ locale, stream }: Props) {
  const event = stream.event as any;
  const ownerEventId = event?.id || stream.eventId || '';
  const creatorName =
    toArray(event?.creative_names)[0] ||
    event?.organiserProfile?.displayName ||
    event?.organiserProfile?.name ||
    event?.organiserProfile?.official_name ||
    event?.organiserProfile?.stage_name ||
    event?.organizerProfile?.displayName ||
    event?.organizerProfile?.name ||
    'Murika Creator';

  const ownerIds = useMemo(() => getOwnerIds(event), [event]);
  const ownerKey = ownerIds.join('|') || creatorName.toLowerCase();

  const streamsQuery = useQuery({
    queryKey: ['creator-more-streams', ownerKey],
    queryFn: () => getLivestreams({ page: 1, limit: 100 }),
    staleTime: 60_000,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const videosQuery = useQuery({
    queryKey: ['creator-more-videos', ownerKey],
    queryFn: () => listVodVideos({ page: 1, limit: 100 }),
    staleTime: 60_000,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const items = useMemo<MoreItem[]>(() => {
    const streamItems: MoreItem[] = (streamsQuery.data?.data || [])
      .filter(candidate => {
        if (!candidate?.event) return false;
        if (candidate.id === stream.id) return false;
        if (ownerEventId && candidate.eventId === ownerEventId) return false;
        if (ownerEventId && candidate.event?.id === ownerEventId) return false;
        return isSameOwner(event, candidate.event);
      })
      .map(candidate => {
        const candidateEvent = candidate.event as any;
        const status = String(candidate.appStatus || candidate.status || '').toLowerCase();
        const id = candidateEvent?.id || candidate.eventId || candidate.id;
        const { badge, badgeClass } = getStreamBadge(candidate);
        const startAt = candidateEvent?.startAt
          ? new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(
              new Date(candidateEvent.startAt)
            )
          : '';

        return {
          key: `stream-${candidate.id}`,
          href: `/${locale}/browse/events/${id}`,
          title: candidateEvent?.title || 'Murika Livestream',
          subtitle:
            status === 'live' || status === 'active'
              ? 'Live now'
              : startAt || 'Livestream',
          image: getStreamImage(candidate),
          badge,
          badgeClass,
        };
      });

    const vodItems: MoreItem[] = normalizeVodList(videosQuery.data)
      .filter(candidate => {
        if (!candidate?.id) return false;
        const userId = String(candidate.userId || '').trim().toLowerCase();
        return Boolean(userId) && ownerIds.includes(userId);
      })
      .map(candidate => ({
        key: `vod-${candidate.id}`,
        href: `/${locale}/browse/videos/${candidate.id}`,
        title: candidate.title || 'Untitled video',
        subtitle: candidate.createdAt
          ? new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(
              new Date(candidate.createdAt)
            )
          : 'On-demand video',
        image: getVodImage(candidate),
        badge: candidate.isPaidContent ? 'Premium' : 'Video',
        badgeClass: candidate.isPaidContent ? 'bg-[#f98d21] text-black' : 'bg-white/15 text-white/75',
      }));

    return [...streamItems, ...vodItems].slice(0, 8);
  }, [event, locale, ownerEventId, ownerIds, stream.id, streamsQuery.data, videosQuery.data]);

  const isLoading = streamsQuery.isLoading || videosQuery.isLoading;

  return (
    <section className="rounded-[2rem] border border-white/10 bg-white/[0.06] p-5 backdrop-blur">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-sm font-black uppercase tracking-[0.2em] text-white/55">
          More from {creatorName}
        </h2>
      </div>

      {isLoading ? (
        <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-6 text-sm text-white/50">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading more videos…
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-6 text-sm text-white/50">
          No other videos from this creator yet.
        </div>
      ) : (
        <div className="space-y-2">
          {items.map(item => (
            <Link
              key={item.key}
              href={item.href}
              className="group flex gap-3 rounded-xl p-2 transition hover:bg-white/[0.06]"
            >
              <div className="relative aspect-video w-32 shrink-0 overflow-hidden rounded-lg bg-black">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.image}
                  alt={item.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
                <span
                  className={`absolute left-1.5 top-1.5 rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-wide ${item.badgeClass}`}
                >
                  {item.badge}
                </span>
                <span className="absolute inset-0 flex items-center justify-center opacity-0 transition group-hover:opacity-100">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-black/70 text-white">
                    <Play className="h-4 w-4 fill-white" />
                  </span>
                </span>
              </div>

              <div className="min-w-0 flex-1 py-0.5">
                <p className="line-clamp-2 text-sm font-bold leading-snug text-white transition group-hover:text-[#f71849]">
                  {item.title}
                </p>
                <p className="mt-1 truncate text-xs font-semibold text-white/45">
                  {item.subtitle}
                </p>
                <p className="mt-1 truncate text-[11px] font-black uppercase tracking-wide text-white/35">
                  {creatorName}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
