"use client";

import { use, useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Play, RefreshCw } from "lucide-react";

import BrowseSeeAllCard, { BrowseSeeAllCardItem } from "../../../BrowseSeeAllCard";
import { listVodVideos } from "@/services/vod";
import { getStreamUrl } from "@/utils/fileStreaming";

type Props = {
  params: Promise<{ locale: string; creatorKey: string }>;
};

type CreatorIdentity = {
  key: string;
  name: string;
  image: string;
};

const FALLBACK_IMAGE = "/images/hero-image.png";
const FALLBACK_CREATOR_IMAGE = "/images/auth/122879.jpg.jpeg";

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

function slugifyCreatorKey(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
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

  const publicPlayback = playbackIds.find((item: any) => item?.policy === "public");
  const signedPlayback = playbackIds.find((item: any) => item?.policy === "signed");

  return publicPlayback?.id || signedPlayback?.id || playbackIds?.[0]?.id || undefined;
}

function getImageFromVideo(source: any) {
  const fileId =
    source?.coverImageFileId ||
    source?.cover_image_file_id ||
    source?.thumbnailFileId ||
    source?.thumbnail_file_id ||
    source?.imageFileId ||
    source?.image_file_id ||
    source?.owner?.coverImageFileId ||
    source?.owner?.cover_image_file_id ||
    source?.gallery?.[0]?.imageId ||
    source?.gallery?.[0]?.fileId;

  const streamedImage = fileId ? getStreamUrl(fileId) : "";

  if (streamedImage) return streamedImage;

  const direct =
    source?.thumbnailUrl ||
    source?.thumbnail_url ||
    source?.coverImageUrl ||
    source?.cover_image_url ||
    source?.imageUrl ||
    source?.image_url ||
    source?.posterUrl ||
    source?.poster_url ||
    source?.owner?.coverImageUrl ||
    source?.owner?.cover_image_url ||
    source?.gallery?.[0]?.imageUrl ||
    source?.gallery?.[0]?.url;

  if (direct) return direct;

  const playbackId = extractPlaybackId(source);

  if (playbackId) {
    return `https://image.mux.com/${playbackId}/thumbnail.jpg?time=2&width=1200&fit_mode=preserve`;
  }

  return FALLBACK_IMAGE;
}

function getProfileFromSource(source: any) {
  return (
    source?.organiserProfile ||
    source?.organizerProfile ||
    source?.creativeProfile ||
    source?.creative_profile ||
    source?.profile ||
    source?.userProfile ||
    source?.user_profile ||
    source?.owner?.organiserProfile ||
    source?.owner?.organizerProfile ||
    source?.owner?.creativeProfile ||
    source?.owner?.creative_profile ||
    source?.owner?.profile ||
    {}
  );
}

function getArtistName(source: any) {
  const profile = getProfileFromSource(source);
  const name =
    source?.creative_names ||
    source?.creativeNames ||
    source?.creatorName ||
    source?.creator_name ||
    source?.owner?.creative_names ||
    source?.owner?.creativeNames ||
    source?.owner?.name ||
    source?.artist ||
    profile?.stage_name ||
    profile?.stageName ||
    profile?.official_name ||
    profile?.officialName ||
    profile?.full_name ||
    profile?.fullName ||
    profile?.headline ||
    profile?.username;

  if (Array.isArray(name)) return name.filter(Boolean).join(", ");
  if (typeof name === "string" && name.trim()) return name;

  return "Murika Creator";
}

function getCreatorImage(source: any) {
  const profile = getProfileFromSource(source);
  const fileId =
    profile?.profile_image_file_id ||
    profile?.profileImageFileId ||
    profile?.profileImageFileID ||
    profile?.avatar_file_id ||
    profile?.avatarFileId;

  const streamedImage = fileId ? getStreamUrl(fileId) : "";

  return (
    streamedImage ||
    profile?.profile_image_url ||
    profile?.profileImageUrl ||
    profile?.avatar_url ||
    profile?.avatarUrl ||
    source?.owner?.profileImageUrl ||
    source?.owner?.profile_image_url ||
    FALLBACK_CREATOR_IMAGE
  );
}

function getCreatorIdentity(source: any): CreatorIdentity {
  const profile = getProfileFromSource(source);
  const name = getArtistName(source);
  const key =
    source?.creatorId ||
    source?.creator_id ||
    source?.creativeProfileId ||
    source?.creative_profile_id ||
    source?.profileId ||
    source?.profile_id ||
    source?.ownerId ||
    source?.owner_id ||
    source?.userId ||
    source?.user_id ||
    source?.owner?.id ||
    source?.owner?.userId ||
    source?.owner?.user_id ||
    profile?.id ||
    profile?.username ||
    profile?.slug ||
    source?.owner?.username ||
    source?.creatorUsername ||
    source?.creator_username ||
    slugifyCreatorKey(name);

  return {
    key: String(key),
    name,
    image: getCreatorImage(source),
  };
}

function getCreatorKeyCandidates(source: any) {
  const identity = getCreatorIdentity(source);
  const profile = getProfileFromSource(source);
  const values = [
    identity.key,
    slugifyCreatorKey(identity.name),
    source?.creatorId,
    source?.creator_id,
    source?.creativeProfileId,
    source?.creative_profile_id,
    source?.profileId,
    source?.profile_id,
    source?.ownerId,
    source?.owner_id,
    source?.userId,
    source?.user_id,
    source?.owner?.id,
    source?.owner?.userId,
    source?.owner?.user_id,
    source?.owner?.username,
    source?.creatorUsername,
    source?.creator_username,
    profile?.id,
    profile?.username,
    profile?.slug,
  ];

  return values
    .filter((value) => value !== undefined && value !== null && String(value).trim())
    .flatMap((value) => {
      const stringValue = String(value).trim();
      return [stringValue, slugifyCreatorKey(stringValue)];
    });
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

function isPremiumVideo(source: any) {
  const price =
    source?.price ??
    source?.amount ??
    source?.videoPrice ??
    source?.vodPrice ??
    source?.paymentAmount;

  return Boolean(source?.isPaidContent || source?.isPaid || Number(price) > 0);
}

function mapVodToCard(source: any): BrowseSeeAllCardItem {
  const playbackId = extractPlaybackId(source);
  const id = String(
    source?.id ||
      source?.videoId ||
      source?.video_id ||
      source?.muxAssetId ||
      source?.mux_asset_id ||
      playbackId ||
      "",
  );
  const creator = getCreatorIdentity(source);

  return {
    id,
    videoId: id,
    title: source?.title || source?.name || source?.video?.title || "Untitled video",
    artist: creator.name,
    creatorKey: creator.key,
    ownerImage: creator.image,
    description: source?.description || source?.summary || "",
    image: getImageFromVideo(source),
    date: source?.createdAt || source?.created_at || source?.updatedAt || source?.updated_at,
    viewCount: extractViewCount(source),
    playbackId,
    isFree: !isPremiumVideo(source),
    quality: source?.quality || source?.resolution || "HD",
    type: "vod",
  };
}

function getVideoHref(locale: string, item?: BrowseSeeAllCardItem | null) {
  if (!item?.videoId) return `/${locale}/browse`;
  return `/${locale}/browse/videos/${item.videoId}`;
}

function createPreviewVideos(creatorKey: string, creatorName: string, creatorImage: string) {
  const safeCreatorKey = slugifyCreatorKey(creatorKey || creatorName || "preview-creator");

  return [
    {
      id: `${safeCreatorKey}-preview-1`,
      videoId: `${safeCreatorKey}-preview-1`,
      title: "Creator Spotlight Reel",
      artist: creatorName,
      creatorKey,
      ownerImage: creatorImage,
      description:
        "A preview reel for this creator page while real videos are loading or awaiting publication.",
      image: "/images/auth/122879.jpg.jpeg",
      date: new Date().toISOString(),
      viewCount: 12800,
      isFree: true,
      quality: "HD",
      type: "vod" as const,
    },
    {
      id: `${safeCreatorKey}-preview-2`,
      videoId: `${safeCreatorKey}-preview-2`,
      title: "Behind the Work",
      artist: creatorName,
      creatorKey,
      ownerImage: creatorImage,
      description: "A sample behind-the-scenes video card for previewing the creator video grid.",
      image: "/images/auth/2148171587.jpg.jpeg",
      date: new Date(Date.now() - 86400000).toISOString(),
      viewCount: 9400,
      isFree: true,
      quality: "HD",
      type: "vod" as const,
    },
    {
      id: `${safeCreatorKey}-preview-3`,
      videoId: `${safeCreatorKey}-preview-3`,
      title: "Studio Session",
      artist: creatorName,
      creatorKey,
      ownerImage: creatorImage,
      description: "A sample session card to show how multiple videos by the creator will appear.",
      image:
        "/images/auth/portrait-scary-african-shaman-female-with-petrified-cracked-skin-dreadlocks-holds-traditional-mask-dark-background-make-up-concept.jpg.jpeg",
      date: new Date(Date.now() - 172800000).toISOString(),
      viewCount: 7200,
      isFree: true,
      quality: "HD",
      type: "vod" as const,
    },
  ];
}

export default function CreatorVideosPage({ params }: Props) {
  const { locale, creatorKey } = use(params);
  const decodedCreatorKey = decodeURIComponent(creatorKey);
  const normalizedCreatorKey = slugifyCreatorKey(decodedCreatorKey);
  const [heroItem, setHeroItem] = useState<BrowseSeeAllCardItem | null>(null);

  const videosQuery = useQuery({
    queryKey: ["browse-creator-videos", decodedCreatorKey],
    queryFn: () =>
      (listVodVideos as any)({
        page: 1,
        limit: 96,
      }),
    staleTime: 60_000,
    retry: 1,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const rawCreatorVideos = useMemo(() => {
    return normalizeArray(videosQuery.data).filter((item: any) => {
      const candidates = getCreatorKeyCandidates(item);

      return candidates.some((candidate) => {
        return candidate === decodedCreatorKey || slugifyCreatorKey(candidate) === normalizedCreatorKey;
      });
    });
  }, [decodedCreatorKey, normalizedCreatorKey, videosQuery.data]);

  const videos = useMemo(() => {
    return rawCreatorVideos
      .map((item: any) => mapVodToCard(item))
      .filter((item: BrowseSeeAllCardItem) => item.id);
  }, [rawCreatorVideos]);

  const creator = useMemo(() => {
    return rawCreatorVideos[0] ? getCreatorIdentity(rawCreatorVideos[0]) : null;
  }, [rawCreatorVideos]);

  const creatorName = creator?.name || decodedCreatorKey;
  const creatorImage = creator?.image || FALLBACK_CREATOR_IMAGE;
  const previewVideos = useMemo(
    () => createPreviewVideos(decodedCreatorKey, creatorName, creatorImage),
    [creatorImage, creatorName, decodedCreatorKey],
  );
  const displayVideos = videos.length > 0 ? videos : previewVideos;
  const isShowingPreviewVideos = videos.length === 0 && !videosQuery.isLoading;

  const featuredVideo = useMemo(() => {
    if (heroItem && displayVideos.some((item: BrowseSeeAllCardItem) => item.id === heroItem.id)) {
      return heroItem;
    }

    return displayVideos[0] || null;
  }, [displayVideos, heroItem]);

  const heroImage = featuredVideo?.image || FALLBACK_IMAGE;
  const heroHref = isShowingPreviewVideos ? `/${locale}/browse` : getVideoHref(locale, featuredVideo);

  return (
    <main className="min-h-screen bg-[#05050b] text-white">
      <section className="relative min-h-[560px] overflow-hidden md:min-h-[640px]">
        <img
          src={heroImage}
          alt={featuredVideo?.title || `${creatorName} videos`}
          className="absolute inset-0 h-full w-full object-cover"
        />

        <div className="absolute inset-0 bg-gradient-to-r from-[#02030a] via-[#030712]/88 to-[#05050b]/56" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#05050b] via-[#05050b]/60 to-black/25" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_24%,rgba(247,24,73,0.22),transparent_34%)]" />

        <div className="px-4 sm:px-6 md:px-8 lg:px-10">
          <div className="relative z-10 mx-auto flex min-h-[560px] w-full max-w-7xl flex-col md:min-h-[640px]">
            <div className="mt-auto max-w-5xl pb-12">
              <div className="mb-6 inline-flex items-center gap-3">
                <span className="h-12 w-12 overflow-hidden rounded-full border border-white/20 bg-white/10">
                  <img src={creatorImage} alt={creatorName} className="h-full w-full object-cover" />
                </span>
                <span className="text-sm font-black text-white/80 md:text-base">{creatorName}</span>
              </div>

              <h1
                className="max-w-5xl text-3xl font-black uppercase leading-[0.9] tracking-wide text-white sm:text-4xl md:text-5xl lg:text-[3.3rem]"
                style={{ fontFamily: 'var(--font-body)' }}
              >
                Videos by {creatorName}
              </h1>

              <p className="max-w-2xl pt-4 text-base font-semibold leading-8 text-white/65 md:text-lg">
                Watch every on-demand video from this creator, starting with their featured upload.
              </p>

              {featuredVideo ? (
                <Link
                  href={heroHref}
                  className="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-black text-black shadow-[0_18px_45px_rgba(0,0,0,0.35)] transition hover:bg-white/90"
                >
                  <Play className="h-4 w-4 fill-current" />
                  {isShowingPreviewVideos ? "Preview browse" : "Watch featured"}
                </Link>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <div className="px-4 pb-16 sm:px-6 md:px-8 lg:px-10">
        <section className="mx-auto max-w-7xl">
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2
                className="mt-4 text-2xl font-black uppercase leading-none tracking-tight text-white md:text-3xl"
                style={{ fontFamily: 'var(--font-body)' }}
              >
                All videos
              </h2>
            </div>
          </div>

          {videosQuery.isLoading ? (
            <div className="flex min-h-[260px] items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04]">
              <Loader2 className="h-10 w-10 animate-spin text-[#f71849]" />
            </div>
          ) : (
            <>
              {videosQuery.isError && (
                <div className="mb-6 rounded-2xl border border-white/10 bg-white/[0.04] p-5">
                  <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div>
                      <p className="text-xs font-black uppercase tracking-[0.22em] text-[#f71849]">
                        Preview mode
                      </p>

                      <p className="mt-2 text-sm font-semibold leading-6 text-white/65">
                        We could not load this creator&apos;s real videos, so sample videos are shown
                        for preview.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => videosQuery.refetch()}
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white px-5 text-sm font-black text-black transition hover:bg-white/90"
                    >
                      <RefreshCw className="h-4 w-4" />
                      Try again
                    </button>
                  </div>
                </div>
              )}

              {isShowingPreviewVideos && (
                <div className="mb-6 rounded-2xl border border-[#f71849]/20 bg-[#f71849]/10 p-5">
                  <p className="text-xs font-black uppercase tracking-[0.22em] text-[#f71849]">
                    Preview content
                  </p>

                  <p className="mt-2 text-sm font-semibold leading-6 text-white/65">
                    These sample videos are only here to preview the creator page layout. Real
                    videos from this creator will replace them automatically.
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
                {displayVideos.map((item: BrowseSeeAllCardItem) => (
                  <BrowseSeeAllCard
                    key={item.id}
                    item={item}
                    locale={locale}
                    onPreviewItem={setHeroItem}
                  />
                ))}
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
