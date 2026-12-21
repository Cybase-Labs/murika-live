"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useLocale } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { PlayCircle } from "lucide-react";
import { DashboardSkeleton, EmptyState, PageHeader } from "@/components/dashboard";
import { ApiErrorState } from "@/components/dashboard/ApiErrorState";
import { getAudienceReplays } from "@/services/creative-dashboard";
import { getStreamUrl } from "@/utils/fileStreaming";

const WATCH_HISTORY_STORAGE_KEY = "murikaPaidWatchedStreams";
const FALLBACK_IMAGE = "/images/general/murika_about_us.png";

type HistoryItem = {
  key: string;
  id: string;
  assetId?: string;
  streamId?: string;
  eventId?: string;
  videoId?: string;
  isVod?: boolean;
  title: string;
  artist: string;
  image?: string;
  playbackId?: string;
  statusLabel: string;
  watchedLabel: string;
  watchedAt?: string;
  startAt?: string;
  canPlay: boolean;
};

type BackendReplay = {
  id?: string;
  status?: string;
  watched?: boolean;
  canReplay?: boolean;
  playbackId?: string;
  createdAt?: string;
  updatedAt?: string;
  event?: {
    id?: string;
    title?: string;
    startAt?: string;
    coverImageUrl?: string;
    coverImageFileId?: string;
    organizer?: { name?: string | string[] };
  };
  livestream?: { id?: string };
};

function firstString(value: unknown) {
  if (Array.isArray(value)) return value.filter(Boolean).join(", ");
  return typeof value === "string" ? value : "";
}

function normalizeArtist(value: unknown) {
  return firstString(value) || "Murika creator";
}

function getReplayImage(source: {
  coverImageFileId?: string | null;
  coverImageUrl?: string | null;
  image?: string | null;
  playbackId?: string | null;
}) {
  const fileUrl = source.coverImageFileId ? getStreamUrl(source.coverImageFileId) : null;
  if (fileUrl) return fileUrl;
  if (source.coverImageUrl) return source.coverImageUrl;
  if (source.image) return source.image;
  if (source.playbackId) return `https://image.mux.com/${source.playbackId}/thumbnail.jpg?time=2&width=1200&fit_mode=preserve`;
  return FALLBACK_IMAGE;
}

function formatDate(value?: string) {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return date.toLocaleString();
}

function formatWatched(value?: string, watched?: boolean) {
  if (!watched) return "Not watched yet";
  if (!value) return "Watched";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Watched";
  return `Watched ${date.toLocaleDateString()}`;
}

function buildPlayerHref(locale: string, item: HistoryItem) {
  if (item.isVod && item.videoId) {
    return `/${locale}/browse/videos/${item.videoId}`;
  }

  const params = new URLSearchParams({ autoplay: "1" });
  if (item.eventId) params.set("eventId", item.eventId);
  if (item.streamId) params.set("streamId", item.streamId);
  if (item.title) params.set("title", item.title);
  if (item.artist) params.set("artist", item.artist);
  if (item.image) params.set("image", item.image);
  if (item.startAt) params.set("startAt", item.startAt);

  if (item.assetId) {
    params.set("source", "asset");
    return `/${locale}/browse/streams/${item.assetId}/player?${params.toString()}`;
  }

  if (item.eventId) {
    return `/${locale}/browse/events/${item.eventId}/player?${params.toString()}`;
  }

  return `/${locale}/browse`;
}

function mapBackendReplay(replay: BackendReplay, locale: string): HistoryItem | null {
  const event = replay.event || {};
  const eventId = event.id || "";
  const assetId = replay.id || "";
  if (!eventId && !assetId) return null;

  const title = event.title || "Purchased video";
  const artist = normalizeArtist(event.organizer?.name);
  const image = getReplayImage({
    coverImageFileId: event.coverImageFileId,
    coverImageUrl: event.coverImageUrl,
    playbackId: replay.playbackId,
  });
  const canPlay =
    Boolean(replay.canReplay) && Boolean(assetId || eventId);

  return {
    key: assetId || eventId,
    id: assetId || eventId,
    assetId: assetId || undefined,
    streamId: replay.livestream?.id || undefined,
    eventId: eventId || undefined,
    title,
    artist,
    image,
    playbackId: replay.playbackId || undefined,
    statusLabel: canPlay ? "Ready to watch" : "Processing",
    watchedLabel: formatWatched(replay.updatedAt || replay.createdAt, replay.watched),
    watchedAt: replay.updatedAt || replay.createdAt,
    startAt: event.startAt,
    canPlay,
  };
}

function mapLocalHistory(entry: any, index: number, locale: string): HistoryItem | null {
  const isVod = entry?.type === "vod";
  const videoId = isVod ? entry?.videoId || entry?.video_id || entry?.id : "";
  const assetId = !isVod
    ? entry?.recordingId || entry?.recording_id || entry?.assetId || entry?.asset_id || ""
    : "";
  const streamId = isVod ? "" : entry?.streamRouteId || entry?.streamId || entry?.stream_id || entry?.id;
  const eventId = entry?.eventId || entry?.event_id || entry?.event?.id || "";
  const title = entry?.title || entry?.event?.title || "Watched video";
  if (!videoId && !streamId && !eventId) return null;

  const image = getReplayImage({
    coverImageUrl: entry?.event?.coverImageUrl || entry?.coverImageUrl,
    image: entry?.image,
    playbackId: entry?.playbackId,
  });

  return {
    key: String(assetId || eventId || videoId || streamId || `local-${index}`),
    id: String(assetId || eventId || videoId || streamId),
    assetId: assetId || undefined,
    streamId: streamId || undefined,
    eventId: eventId || undefined,
    videoId: videoId || undefined,
    isVod,
    title,
    artist: normalizeArtist(entry?.artist || entry?.event?.creative_names),
    image,
    playbackId: entry?.playbackId,
    statusLabel: isVod ? "Video" : assetId ? "Replay ready" : "Paid and watched",
    watchedLabel: formatWatched(entry?.watchedAt || entry?.updatedAt, true),
    watchedAt: entry?.watchedAt || entry?.updatedAt,
    startAt: entry?.startAt || entry?.event?.startAt,
    canPlay: true,
  };
}

export default function LiveReplaysPage() {
  const locale = useLocale();
  const [localItems, setLocalItems] = useState<HistoryItem[]>([]);
  const query = useQuery({
    queryKey: ["audience-replays"],
    queryFn: () => getAudienceReplays({ page: 1, limit: 50 }),
  });

  useEffect(() => {
    const loadLocal = () => {
      try {
        const raw = window.localStorage.getItem(WATCH_HISTORY_STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        const next = Array.isArray(parsed)
          ? parsed
              .map((entry: any, index: number) => mapLocalHistory(entry, index, locale))
              .filter((item: HistoryItem | null): item is HistoryItem => Boolean(item))
          : [];
        setLocalItems(next);
      } catch {
        setLocalItems([]);
      }
    };

    loadLocal();
    window.addEventListener("storage", loadLocal);
    window.addEventListener("murika:paid-watched-streams-updated", loadLocal);
    return () => {
      window.removeEventListener("storage", loadLocal);
      window.removeEventListener("murika:paid-watched-streams-updated", loadLocal);
    };
  }, [locale]);

  const items = useMemo(() => {
    const backendData = Array.isArray((query.data as any)?.data)
      ? (query.data as any).data
      : [];
    const backendItems = backendData
      .map((replay: BackendReplay) => mapBackendReplay(replay, locale))
      .filter((item: HistoryItem | null): item is HistoryItem => Boolean(item));

    const merged = new Map<string, HistoryItem>();
    for (const item of backendItems) merged.set(item.key, item);
    for (const item of localItems) {
      const existing =
        merged.get(item.key) ||
        Array.from(merged.values()).find(
          (candidate) =>
            (item.assetId && candidate.assetId === item.assetId) ||
            (item.eventId && candidate.eventId === item.eventId) ||
            (item.videoId && candidate.videoId === item.videoId),
        );
      if (existing) {
        const watchedAt =
          item.watchedAt && (!existing.watchedAt || Date.parse(item.watchedAt) > Date.parse(existing.watchedAt))
            ? item.watchedAt
            : existing.watchedAt;
        merged.set(existing.key, {
          ...existing,
          image: existing.image === FALLBACK_IMAGE ? item.image : existing.image,
          watchedLabel: formatWatched(watchedAt, true),
          watchedAt,
        });
      } else {
        merged.set(item.key, item);
      }
    }

    return Array.from(merged.values()).sort((a, b) => {
      const left = Date.parse(a.watchedAt || a.startAt || "");
      const right = Date.parse(b.watchedAt || b.startAt || "");
      return (Number.isFinite(right) ? right : 0) - (Number.isFinite(left) ? left : 0);
    });
  }, [localItems, locale, query.data]);

  const showSkeleton = query.isPending && localItems.length === 0;

  return (
    <section className="space-y-5">
      <PageHeader
        title="Watch"
        description="Paid and watched livestreams and replays you can watch again."
      />

      {showSkeleton ? (
        <DashboardSkeleton variant="cards" count={4} />
      ) : query.error && items.length === 0 ? (
        <ApiErrorState
          error={query.error}
          resource="your watch list"
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      ) : items.length === 0 ? (
        <EmptyState
          title="Nothing to watch yet"
          description="Livestreams you pay for or watch will appear here."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <article
              key={item.key}
              className="overflow-hidden rounded-[24px] border border-border bg-background-card shadow-[0_14px_34px_-30px_rgba(16,24,40,0.35)]"
            >
              <div className="relative aspect-video w-full overflow-hidden bg-background-elevated">
                <img
                  src={item.image || FALLBACK_IMAGE}
                  alt={item.title}
                  loading="lazy"
                  className="h-full w-full object-cover"
                  onError={(event) => {
                    if (event.currentTarget.src.endsWith(FALLBACK_IMAGE)) return;
                    event.currentTarget.src = FALLBACK_IMAGE;
                  }}
                />
              </div>
              <div className="p-5">
                <p className="text-xs uppercase tracking-wide text-text-muted">
                  {item.statusLabel} · {item.watchedLabel}
                </p>
                <h2 className="mt-2 line-clamp-2 text-lg font-bold text-text">{item.title}</h2>
                <p className="mt-1 truncate text-sm text-text-secondary">{item.artist}</p>
                <p className="mt-1 text-sm text-text-muted">{formatDate(item.startAt)}</p>
                <div className="mt-4">
                  {item.canPlay ? (
                    <Link
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary/90"
                      href={buildPlayerHref(locale, item)}
                    >
                      <PlayCircle className="h-4 w-4" />
                      Watch
                    </Link>
                  ) : (
                    <span className="text-sm text-text-muted">Not ready to watch yet.</span>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
