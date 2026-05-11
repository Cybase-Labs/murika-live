"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  Play,
  Sparkles,
} from "lucide-react";

import { listVodVideos } from "@/services/vod";
import { getStreamUrl } from "@/utils/fileStreaming";

type Props = {
  locale: string;
  seeAllHref: string;
  title?: string;
  subtitle?: string;
  limit?: number;
};

type VodCard = {
  id: string;
  videoId?: string;
  title: string;
  artist: string;
  description?: string;
  image: string;
  date?: string;
  playbackId?: string;
  viewCount?: number;
};

function normalizeArray(response: any) {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.data)) return response.data.data;
  if (Array.isArray(response?.items)) return response.items;
  if (Array.isArray(response?.data?.items)) return response.data.items;
  if (Array.isArray(response?.results)) return response.results;
  if (Array.isArray(response?.data?.results)) return response.data.results;
  return [];
}

function extractPlaybackId(source: any) {
  if (!source) return undefined;

  if (source.publicPlaybackId) return source.publicPlaybackId;
  if (source.playbackId) return source.playbackId;
  if (source.muxPlaybackId) return source.muxPlaybackId;
  if (source.signedPlaybackId) return source.signedPlaybackId;

  const playbackIds = Array.isArray(source.playbackIds)
    ? source.playbackIds
    : Array.isArray(source.playback_ids)
      ? source.playback_ids
      : [];

  const publicPlayback = playbackIds.find(
    (item: any) => item?.policy === "public",
  );
  const signedPlayback = playbackIds.find(
    (item: any) => item?.policy === "signed",
  );

  return (
    publicPlayback?.id ||
    signedPlayback?.id ||
    playbackIds?.[0]?.id ||
    undefined
  );
}

function getImageFromSource(source: any) {
  const fileId =
    source?.coverImageFileId ||
    source?.cover_image_file_id ||
    source?.imageFileId ||
    source?.image_file_id ||
    source?.thumbnailFileId ||
    source?.thumbnail_file_id ||
    source?.owner?.coverImageFileId ||
    source?.owner?.cover_image_file_id;

  const streamedImage = fileId ? getStreamUrl(fileId) : "";

  if (streamedImage) return streamedImage;

  const direct =
    source?.coverImageUrl ||
    source?.cover_image_url ||
    source?.thumbnailUrl ||
    source?.thumbnail_url ||
    source?.imageUrl ||
    source?.image_url ||
    source?.owner?.coverImageUrl ||
    source?.owner?.cover_image_url ||
    source?.gallery?.[0]?.imageUrl ||
    source?.gallery?.[0]?.image_url;

  if (direct) return direct;

  const playbackId = extractPlaybackId(source);

  if (playbackId) {
    return `https://image.mux.com/${playbackId}/thumbnail.jpg?time=2`;
  }

  return "/images/hero-image.png";
}

function getArtistName(source: any) {
  const name =
    source?.creative_names ||
    source?.creativeNames ||
    source?.creatorName ||
    source?.creator_name ||
    source?.owner?.creative_names ||
    source?.owner?.creativeNames ||
    source?.owner?.name ||
    source?.artist ||
    source?.profile?.headline ||
    source?.organiserProfile?.headline ||
    source?.organizerProfile?.headline;

  if (Array.isArray(name)) return name.filter(Boolean).join(", ");
  if (typeof name === "string" && name.trim()) return name;

  return "Murika Creator";
}

function extractViewCount(source: any) {
  const value =
    source?.viewCount ??
    source?.viewsCount ??
    source?.views_count ??
    source?.views ??
    source?.playbackCount ??
    source?.playback_count ??
    source?.watchCount ??
    source?.watch_count ??
    source?.analytics?.viewCount ??
    source?.analytics?.view_count ??
    source?.stats?.viewCount ??
    source?.stats?.view_count;

  const count = Number(value);

  return Number.isFinite(count) && count >= 0 ? count : undefined;
}

function mapVodToCard(source: any): VodCard {
  const playbackId = extractPlaybackId(source);

  const title =
    source?.title ||
    source?.name ||
    source?.video?.title ||
    source?.asset?.title ||
    "Untitled video";

  return {
    id: String(
      source?.id ||
      source?.videoId ||
      source?.video_id ||
      source?.muxAssetId ||
      source?.mux_asset_id ||
      title,
    ),
    videoId:
      source?.id ||
      source?.videoId ||
      source?.video_id ||
      source?.muxAssetId ||
      source?.mux_asset_id,
    title,
    artist: getArtistName(source),
    description: source?.description || source?.summary || "",
    image: getImageFromSource(source),
    date: source?.createdAt || source?.created_at || source?.updatedAt || source?.updated_at,
    viewCount: extractViewCount(source),
    playbackId,
  };
}

function formatViewCount(count?: number) {
  if (typeof count !== "number" || !Number.isFinite(count) || count <= 0) {
    return "Watch now";
  }

  return `${new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(count)} views`;
}

export default function VideosOnDemandSection({
  locale,
  seeAllHref,
  title = "Videos on Demand",
  subtitle = "See all",
  limit = 10,
}: Props) {
  const railRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const pageSize = Math.max(1, limit || 10);

  const {
    data,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["vod-videos", "browse", pageSize],
    queryFn: () => (listVodVideos as any)({ page: 1, limit: pageSize }),
    staleTime: 60_000,
    retry: 1,
  });

  const items = useMemo(() => {
    const unique = new Map<string, VodCard>();

    normalizeArray(data)
      .map((item: any) => mapVodToCard(item))
      .filter((item: VodCard) => Boolean(item.id && item.title))
      .forEach((item: VodCard) => {
        if (!unique.has(item.id)) unique.set(item.id, item);
      });

    return Array.from(unique.values()).slice(0, pageSize);
  }, [data, pageSize]);

  const updateScrollState = () => {
    const rail = railRef.current;
    if (!rail) return;

    const maxScrollLeft = Math.max(0, rail.scrollWidth - rail.clientWidth);

    setCanScrollLeft(rail.scrollLeft > 8);
    setCanScrollRight(rail.scrollLeft < maxScrollLeft - 8);
  };

  useEffect(() => {
    updateScrollState();

    const rail = railRef.current;
    if (!rail) return;

    const handleScroll = () => updateScrollState();

    rail.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll);

    return () => {
      rail.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, [items.length]);

  const scrollRail = (direction: "left" | "right") => {
    const rail = railRef.current;
    if (!rail) return;

    rail.scrollBy({
      left: direction === "right" ? 620 : -620,
      behavior: "smooth",
    });

    window.setTimeout(updateScrollState, 260);
  };

  return (
    <section className="px-[var(--page-gutter)]">
      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black uppercase tracking-tight text-white md:text-3xl">
            {title}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={seeAllHref}
            className="rounded-full bg-white/10 px-4 py-2 text-sm font-bold text-white transition hover:bg-white/15"
          >
            {subtitle}
          </Link>

          <button
            type="button"
            onClick={() => scrollRail("left")}
            disabled={!canScrollLeft}
            className="hidden h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/10 text-white transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-35 md:flex"
            aria-label="Scroll videos left"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() => scrollRail("right")}
            disabled={!canScrollRight}
            className="hidden h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/10 text-white transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-35 md:flex"
            aria-label="Scroll videos right"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex gap-5 overflow-hidden">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-[242px] w-64 shrink-0 animate-pulse rounded-xl bg-white/5 md:h-[282px] md:w-[302px]"
            />
          ))}
        </div>
      ) : isError ? (
        <div className="flex min-h-[180px] flex-col items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 p-6 text-center">
          <Sparkles className="h-8 w-8 text-primary" />

          <p className="mt-3 text-sm font-bold text-white">
            Failed to load videos.
          </p>

          <button
            type="button"
            onClick={() => refetch()}
            className="mt-4 rounded-full bg-white px-4 py-2 text-sm font-black text-black"
          >
            Retry
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="flex min-h-[180px] items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] p-6 text-center">
          <p className="text-sm font-semibold text-white/55">
            No videos on demand are available yet.
          </p>
        </div>
      ) : (
        <div
          ref={railRef}
          className="flex gap-5 overflow-x-auto pb-4 scrollbar-hide"
        >
          {items.map((item) => {
            const href = `/${locale}/browse/videos/${item.videoId || item.id}`;

            return (
              <Link
                key={item.id}
                href={href}
                className="group block w-64 shrink-0 overflow-visible md:w-[302px]"
              >
                <div className="relative h-[190px] overflow-hidden rounded-xl border border-white/10 bg-[#111] transition-shadow duration-300 group-hover:shadow-[0_20px_45px_rgba(0,0,0,0.75)] md:h-[226px]">
                  <img
                    src={item.image || "/images/hero-image.png"}
                    alt={item.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />

                  <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />

                  <span className="absolute left-2.5 top-2.5 rounded-full border border-white/20 bg-black/55 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white backdrop-blur-md">
                    VOD
                  </span>

                  <span className="absolute bottom-3 left-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-black shadow-lg transition group-hover:scale-110">
                    <Play className="h-4 w-4 fill-current" />
                  </span>
                </div>

                <div className="mt-4 min-h-[52px] px-0.5">
                  <p className="line-clamp-1 text-base font-bold leading-6 text-white transition-colors group-hover:text-brand-red md:text-lg">
                    {item.title}
                  </p>

                  <p className="mt-1 line-clamp-1 text-sm font-medium leading-5 text-white/55">
                    {item.artist}
                  </p>

                  <p className="mt-1 line-clamp-1 text-sm font-medium leading-5 text-white/55">
                    {formatViewCount(item.viewCount)}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
