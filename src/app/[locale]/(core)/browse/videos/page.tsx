"use client";

import { use, useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
    Loader2,
    Play,
    RefreshCw,
} from "lucide-react";

import { listVodVideos } from "@/services/vod";
import { getStreamUrl } from "@/utils/fileStreaming";
import BrowseSeeAllCard, { BrowseSeeAllCardItem } from "../BrowseSeeAllCard";

type Props = {
    params: Promise<{ locale: string }>;
};

function normalizeArray(response: any) {
    if (Array.isArray(response)) return response;
    if (Array.isArray(response?.data)) return response.data;
    if (Array.isArray(response?.data?.data)) return response.data.data;
    if (Array.isArray(response?.items)) return response.items;
    if (Array.isArray(response?.data?.items)) return response.data.items;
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

function getImageFromVideo(source: any) {
    const fileId =
        source?.coverImageFileId ||
        source?.cover_image_file_id ||
        source?.thumbnailFileId ||
        source?.thumbnail_file_id ||
        source?.imageFileId ||
        source?.image_file_id ||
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
        source?.gallery?.[0]?.imageUrl ||
        source?.gallery?.[0]?.url;

    if (direct) return direct;

    const playbackId = extractPlaybackId(source);

    if (playbackId) {
        return `https://image.mux.com/${playbackId}/thumbnail.jpg?time=2&width=1200&fit_mode=preserve`;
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
        source?.owner?.name ||
        source?.profile?.headline ||
        source?.creativeProfile?.headline ||
        source?.userProfile?.headline;

    if (Array.isArray(name)) return name.filter(Boolean).join(", ");
    if (typeof name === "string" && name.trim()) return name;

    return "Murika Creator";
}

function extractViewCount(source: any) {
    const value =
        source?.viewCount ??
        source?.viewsCount ??
        source?.views ??
        source?.playbackCount ??
        source?.watchCount ??
        source?.analytics?.viewCount ??
        source?.stats?.viewCount;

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
        source?.id || source?.videoId || source?.muxAssetId || playbackId || "",
    );

    return {
        id,
        videoId: id,
        title: source?.title || source?.name || "Untitled video",
        artist: getArtistName(source),
        description: source?.description || source?.summary || "",
        image: getImageFromVideo(source),
        date: source?.createdAt || source?.updatedAt,
        viewCount: extractViewCount(source),
        playbackId,
        seriesId: source?.seriesId || null,
        seriesTitle: source?.seriesTitle || null,
        seriesPricing: source?.seriesPricing || null,
        episodeNumber: source?.episodeNumber ?? null,
        isFree: !isPremiumVideo(source),
        quality: source?.quality || "HD",
        type: "vod",
    };
}

function getVideoHref(locale: string, item?: BrowseSeeAllCardItem | null) {
    if (!item?.videoId) return `/${locale}/browse`;
    return `/${locale}/browse/videos/${item.videoId}`;
}

export default function BrowseVideosPage({ params }: Props) {
    const { locale } = use(params);
    const [heroItem, setHeroItem] = useState<BrowseSeeAllCardItem | null>(null);

    const videosQuery = useQuery({
        queryKey: ["browse-videos-page", "vod"],
        queryFn: () =>
            (listVodVideos as any)({
                page: 1,
                limit: 48,
            }),
        staleTime: 60_000,
        retry: 1,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
    });

    const videos = useMemo(() => {
        return normalizeArray(videosQuery.data)
            .map((item: any) => mapVodToCard(item))
            .filter((item: BrowseSeeAllCardItem) => item.id);
    }, [videosQuery.data]);

    const featuredVideo = useMemo(() => {
        if (
            heroItem &&
            videos.some((item: BrowseSeeAllCardItem) => item.id === heroItem.id)
        ) {
            return heroItem;
        }

        return videos[0] || null;
    }, [heroItem, videos]);

    const heroImage = featuredVideo?.image || "/images/hero-image.png";
    const heroHref = getVideoHref(locale, featuredVideo);

    return (
        <main className="min-h-screen bg-[#05050b] text-white">
            <section className="relative min-h-[560px] overflow-hidden md:min-h-[640px]">
                <img
                    src={heroImage}
                    alt={featuredVideo?.title || "Videos on demand"}
                    className="absolute inset-0 h-full w-full object-cover"
                />

                <div className="absolute inset-0 bg-gradient-to-r from-[#02030a] via-[#030712]/88 to-[#05050b]/56" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#05050b] via-[#05050b]/55 to-black/25" />
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(247,24,73,0.22),transparent_34%)]" />
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_82%_24%,rgba(249,141,33,0.16),transparent_30%)]" />
                <div className="absolute inset-0 bg-[linear-gradient(115deg,rgba(2,6,23,0.94)_0%,rgba(2,6,23,0.74)_42%,rgba(0,0,0,0.68)_100%)]" />
                <div className="px-4 sm:px-6 md:px-8 lg:px-10">
                    <div className="relative z-10 mx-auto flex min-h-[560px] w-full max-w-7xl flex-col md:min-h-[640px]">
                        <div className="mt-auto grid gap-8 pb-12 lg:grid-cols-[minmax(0,1fr)_220px] lg:gap-12">
                            <div className="max-w-5xl">
                                <h1
                                    className="max-w-5xl text-3xl font-black uppercase leading-[0.88] tracking-wide text-white sm:text-4xl md:text-5xl lg:text-[3.3rem]"
                                    style={{ fontFamily: 'var(--font-body)' }}
                                >
                                    Learn, watch, and unlock creative videos.
                                </h1>

                                <p className="max-w-2xl text-base pt-4 leading-8 text-white/65 md:text-lg">
                                    Explore free and paid video content uploaded by creatives from
                                    their profile dashboard.
                                </p>

                                {featuredVideo ? (
                                    <div className="mt-8 flex flex-wrap items-center gap-3">
                                        <Link
                                            href={heroHref}
                                            className="inline-flex items-center gap-2 rounded-full bg-[#f71849] px-6 py-3 text-sm font-black text-white shadow-[0_18px_45px_rgba(247,24,73,0.25)] transition hover:bg-[#de1642]"
                                        >
                                            <Play className="h-4 w-4 fill-current" />
                                            Watch featured
                                        </Link>
                                    </div>
                                ) : null}
                            </div>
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
                                Videos on Demand
                            </h2>
                        </div>
                    </div>

                    {videosQuery.isLoading ? (
                        <div className="flex min-h-[260px] items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04]">
                            <Loader2 className="h-10 w-10 animate-spin text-[#f71849]" />
                        </div>
                    ) : videosQuery.isError ? (
                        <div className="mb-6 rounded-2xl border border-white/10 bg-white/[0.04] p-6 sm:p-8">
                            <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
                                <div className="max-w-xl">
                                    <p className="text-xs font-black uppercase tracking-[0.24em] text-[#f71849]">
                                        Videos unavailable
                                    </p>

                                    <h3 className="mt-3 text-2xl font-black uppercase text-white">
                                        We could not load videos on demand.
                                    </h3>

                                    <p className="mt-2 text-sm font-semibold leading-6 text-white/55">
                                        The video service did not respond. Try again, or go back to
                                        browse while we reconnect.
                                    </p>
                                </div>

                                <div className="flex flex-col gap-3 sm:flex-row">
                                    <button
                                        type="button"
                                        onClick={() => videosQuery.refetch()}
                                        className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white px-5 text-sm font-black text-black transition hover:bg-white/90"
                                    >
                                        <RefreshCw className="h-4 w-4" />
                                        Try again
                                    </button>

                                    <Link
                                        href={`/${locale}/browse`}
                                        className="inline-flex h-12 items-center justify-center rounded-full border border-white/15 px-5 text-sm font-black text-white/80 transition hover:border-white/35 hover:text-white"
                                    >
                                        Back to browse
                                    </Link>
                                </div>
                            </div>
                        </div>
                    ) : videos.length === 0 ? (
                        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-8 text-center">
                            <h3 className="text-2xl font-black uppercase text-white">
                                No videos yet
                            </h3>

                            <p className="mt-2 text-sm font-semibold text-white/45">
                                Videos uploaded by creatives will appear here automatically.
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
                            {videos.map((item: BrowseSeeAllCardItem) => (
                                <BrowseSeeAllCard
                                    key={item.id}
                                    item={item}
                                    locale={locale}
                                    onPreviewItem={setHeroItem}
                                />
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </main>
    );
}
