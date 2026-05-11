"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
    ArrowLeft,
    Film,
    Loader2,
    Radio,
    Sparkles,
    UserRound,
    Video,
} from "lucide-react";

import {
    getFeaturedArtistLivestreams,
    getLivestreams,
    getRecordedAssets,
} from "@/services/events";
import { listVodVideos } from "@/services/vod";
import { getStreamUrl } from "@/utils/fileStreaming";
import BrowseSeeAllCard, { BrowseSeeAllCardItem } from "../../BrowseSeeAllCard";

type Props = {
    locale: string;
    section: string;
};

type SectionKey = "live" | "upcoming" | "vod" | "replays" | "artists";

const SECTION_CONFIG: Record<
    SectionKey,
    {
        title: string;
        eyebrow: string;
        description: string;
        icon: any;
    }
> = {
    live: {
        title: "Live on Murika",
        eyebrow: "Now streaming",
        description: "Watch creators and events currently broadcasting on Murika.",
        icon: Radio,
    },
    upcoming: {
        title: "Live Soon",
        eyebrow: "Coming soon",
        description: "Discover upcoming livestreams and events from Murika creators.",
        icon: Video,
    },
    vod: {
        title: "Videos on Demand",
        eyebrow: "Watch anytime",
        description: "Browse all on-demand videos uploaded by creators.",
        icon: Film,
    },
    replays: {
        title: "Recent Replays",
        eyebrow: "Streamed before",
        description: "Catch up on events and livestreams you missed.",
        icon: Video,
    },
    artists: {
        title: "Featured Artists",
        eyebrow: "Creators",
        description: "Explore featured creators and artists on Murika.",
        icon: UserRound,
    },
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

function getImageFromSource(source: any) {
    const event = source?.event || source;

    const fileId =
        event?.coverImageFileId ||
        event?.cover_image_file_id ||
        source?.coverImageFileId ||
        source?.imageFileId ||
        source?.owner?.coverImageFileId ||
        source?.coverImageFileId;

    const streamedImage = fileId ? getStreamUrl(fileId) : "";

    if (streamedImage) return streamedImage;

    const direct =
        event?.coverImageUrl ||
        event?.cover_image_url ||
        source?.coverImageUrl ||
        source?.thumbnailUrl ||
        source?.imageUrl ||
        source?.owner?.coverImageUrl ||
        source?.gallery?.[0]?.imageUrl;

    if (direct) return direct;

    const playbackId = extractPlaybackId(source);

    if (playbackId) {
        return `https://image.mux.com/${playbackId}/thumbnail.jpg?time=2`;
    }

    return "/images/hero-image.png";
}

function getArtistName(source: any) {
    const event = source?.event || source;

    const name =
        event?.creative_names ||
        event?.creativeNames ||
        source?.creative_names ||
        source?.owner?.creative_names ||
        source?.owner?.name ||
        source?.artist ||
        source?.creatorName ||
        source?.profile?.headline ||
        source?.organiserProfile?.headline;

    if (Array.isArray(name)) return name.filter(Boolean).join(", ");
    if (typeof name === "string" && name.trim()) return name;

    return "Murika Creator";
}

function extractViewerCount(source: any) {
    const possibleValues = [
        source?.viewerCount,
        source?.viewers,
        source?.activeViewers,
        source?.active_viewers,
        source?.liveViewers,
        source?.live_viewers,
        source?.currentViewers,
        source?.current_viewers,
        source?.stats?.viewers,
        source?.metrics?.viewers,
    ];

    for (const value of possibleValues) {
        const count = Number(value);

        if (Number.isFinite(count) && count >= 0) return count;
    }

    return undefined;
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

function mapLivestreamToCard(ls: any): BrowseSeeAllCardItem {
    const event = ls?.event || {};
    const title =
        event?.title ||
        ls?.owner?.eventTitle ||
        ls?.owner?.title ||
        "Untitled Stream";

    return {
        id: String(ls?.id || ls?.muxLiveStreamId || event?.id || title),
        eventId:
            event?.id ||
            ls?.eventId ||
            ls?.event_id ||
            ls?.owner?.eventId ||
            ls?.owner?.event_id,
        streamRouteId:
            ls?.id ||
            ls?.streamId ||
            ls?.stream_id ||
            ls?.liveStreamId ||
            ls?.live_stream_id ||
            ls?.muxLiveStreamId,
        title,
        artist: getArtistName(ls),
        description: event?.description || ls?.description || "",
        image: getImageFromSource(ls),
        date: event?.startAt || ls?.startAt || ls?.createdAt,
        isLive: true,
        playbackId: extractPlaybackId(ls),
        viewerCount: extractViewerCount(ls) ?? extractViewerCount(event),
        type: "live",
    };
}

function mapUpcomingToCard(ls: any): BrowseSeeAllCardItem {
    const event = ls?.event || {};
    const title =
        event?.title ||
        ls?.owner?.eventTitle ||
        ls?.owner?.title ||
        "Upcoming Stream";

    return {
        id: String(ls?.id || ls?.muxLiveStreamId || event?.id || title),
        eventId:
            event?.id ||
            ls?.eventId ||
            ls?.event_id ||
            ls?.owner?.eventId ||
            ls?.owner?.event_id,
        streamRouteId:
            ls?.id ||
            ls?.streamId ||
            ls?.stream_id ||
            ls?.liveStreamId ||
            ls?.live_stream_id ||
            ls?.muxLiveStreamId,
        title,
        artist: getArtistName(ls),
        description: event?.description || ls?.description || "",
        image: getImageFromSource(ls),
        date: event?.startAt || ls?.startAt || ls?.createdAt,
        isLive: false,
        playbackId: extractPlaybackId(ls),
        viewerCount: extractViewerCount(ls) ?? extractViewerCount(event),
        type: "upcoming",
    };
}

function mapReplayToCard(source: any): BrowseSeeAllCardItem {
    const title =
        source?.title ||
        source?.owner?.title ||
        source?.event?.title ||
        "Replay";

    return {
        id: String(source?.id || source?.assetId || source?.recordingId || title),
        eventId: source?.eventId || source?.event?.id || source?.owner?.eventId,
        streamRouteId:
            source?.liveStreamId ||
            source?.streamId ||
            source?.stream_id ||
            source?.id,
        title,
        artist: getArtistName(source),
        description:
            source?.description ||
            source?.owner?.description ||
            source?.event?.description ||
            "",
        image: getImageFromSource(source),
        date: source?.createdAt || source?.updatedAt || source?.event?.startAt,
        isLive: false,
        playbackId: extractPlaybackId(source),
        viewCount: extractViewCount(source),
        streamedAt:
            source?.createdAt ||
            source?.readyAt ||
            source?.updatedAt ||
            source?.event?.endAt ||
            source?.event?.startAt,
        type: "replay",
    };
}

function mapVodToCard(source: any): BrowseSeeAllCardItem {
    const playbackId = extractPlaybackId(source);

    const image =
        getImageFromSource(source) ||
        source?.thumbnailUrl ||
        source?.coverImageUrl ||
        source?.imageUrl ||
        source?.gallery?.[0]?.imageUrl ||
        (playbackId
            ? `https://image.mux.com/${playbackId}/thumbnail.jpg?time=2`
            : "");

    return {
        id: String(
            source?.id || source?.videoId || source?.muxAssetId || Math.random(),
        ),
        videoId: source?.id || source?.videoId,
        title: source?.title || "Untitled video",
        artist:
            source?.creative_names ||
            source?.creatorName ||
            source?.owner?.creative_names ||
            "Murika Creator",
        description: source?.description || "",
        image: image || "/images/hero-image.png",
        date: source?.createdAt || source?.updatedAt,
        viewCount: extractViewCount(source),
        playbackId,
        type: "vod",
    };
}

function mapArtistToCard(source: any): BrowseSeeAllCardItem {
    const profile =
        source?.organiserProfile ||
        source?.organizerProfile ||
        source?.profile ||
        source?.creativeProfile ||
        source;

    const fileImage = profile?.profile_image_file_id
        ? getStreamUrl(profile.profile_image_file_id)
        : "";

    const image =
        fileImage ||
        profile?.profile_image_url ||
        profile?.avatar_url ||
        source?.image ||
        "/images/hero-image.png";

    return {
        id: String(profile?.id || source?.id || Math.random()),
        title:
            profile?.stage_name ||
            profile?.official_name ||
            profile?.full_name ||
            source?.creative_names ||
            "Murika Artist",
        artist: profile?.headline || profile?.username || "Featured creator",
        description: profile?.bio || profile?.short_bio || "",
        image,
        type: "artist",
    };
}

function getSectionKey(section: string): SectionKey {
    const normalized = section.toLowerCase();

    if (normalized === "live") return "live";
    if (normalized === "upcoming") return "upcoming";
    if (normalized === "vod" || normalized === "videos-on-demand") return "vod";
    if (normalized === "replays" || normalized === "recent-replays") return "replays";
    if (normalized === "artists" || normalized === "featured-artists") return "artists";

    return "live";
}

export default function BrowseSeeAllPageClient({ locale, section }: Props) {
    const sectionKey = getSectionKey(section);
    const config = SECTION_CONFIG[sectionKey];
    const Icon = config.icon;

    const query = useQuery({
        queryKey: ["browse-see-all", sectionKey],
        queryFn: async () => {
            if (sectionKey === "live") {
                return getLivestreams({ page: 1, limit: 80, status: "active" });
            }

            if (sectionKey === "upcoming") {
                return getLivestreams({ page: 1, limit: 80, appStatus: "scheduled" });
            }

            if (sectionKey === "vod") {
                return listVodVideos();
            }

            if (sectionKey === "replays") {
                return getRecordedAssets();
            }

            return getFeaturedArtistLivestreams();
        },
        staleTime: 60_000,
        retry: 1,
    });

    const items = useMemo(() => {
        const list = normalizeArray(query.data);

        if (sectionKey === "live") {
            return list.map((item: any) => mapLivestreamToCard(item));
        }

        if (sectionKey === "upcoming") {
            return list.map((item: any) => mapUpcomingToCard(item));
        }

        if (sectionKey === "vod") {
            return list.map((item: any) => mapVodToCard(item));
        }

        if (sectionKey === "replays") {
            return list.map((item: any) => mapReplayToCard(item));
        }

        const unique = new Map<string, BrowseSeeAllCardItem>();

        list.forEach((item: any) => {
            const card = mapArtistToCard(item);

            if (!unique.has(card.id)) unique.set(card.id, card);
        });

        return Array.from(unique.values());
    }, [query.data, sectionKey]);

    const [heroItem, setHeroItem] = useState<BrowseSeeAllCardItem | null>(null);

    useEffect(() => {
        if (!items.length) {
            setHeroItem(null);
            return;
        }

        setHeroItem((current: any) => {
            if (current && items.some((item: any) => item.id === current.id)) {
                return current;
            }

            const randomIndex = Math.floor(Math.random() * items.length);
            return items[randomIndex];
        });
    }, [items]);

    const heroImage = heroItem?.image || "/images/hero-image.png";
    const heroTitle = heroItem?.title || config.title;
    const heroArtist = heroItem?.artist || "Murika";

    return (
        <main className="min-h-screen bg-[#05050b] text-white">
            <section className="relative min-h-screen overflow-hidden border-b border-white/5">
                <img
                    src={heroImage}
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-black/70" />
                <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(0,0,0,0.94)_0%,rgba(0,0,0,0.86)_22%,rgba(0,0,0,0.58)_48%,rgba(0,0,0,0.72)_100%)]" />
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_40%,rgba(247,24,73,0.18),transparent_36%)]" />
                <div className="px-4 sm:px-6 md:px-8">
                    <div className="relative z-10 mx-auto min-h-screen flex flex-col w-full max-w-7xl">
                        <div className="mt-auto grid items-end gap-8 pb-3 lg:grid-cols-[minmax(0,1fr)_220px] lg:gap-12">
                            <div className="max-w-4xl">
                                <h1 className="mt-5 text-5xl font-black uppercase leading-[0.88] tracking-wide text-white sm:text-6xl md:text-7xl lg:text-[5.5rem]">
                                    {config.title}
                                </h1>

                                <p className="mt-5 max-w-2xl text-base leading-8 text-white/65 md:text-lg">
                                    {config.description}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 md:px-8 md:py-14">
                {query.isLoading ? (
                    <div className="flex min-h-[320px] items-center justify-center">
                        <Loader2 className="h-10 w-10 animate-spin text-primary" />
                    </div>
                ) : query.isError ? (
                    <div className="rounded-[2rem] border border-primary/20 bg-primary/10 p-8 text-center">
                        <Sparkles className="mx-auto h-10 w-10 text-primary" />

                        <h2 className="mt-4 text-2xl font-black uppercase text-white">
                            Failed to load
                        </h2>

                        <p className="mt-2 text-sm font-semibold text-white/50">
                            Please try refreshing the page.
                        </p>
                    </div>
                ) : items.length === 0 ? (
                    <div className="rounded-[2rem] border border-white/10 bg-white/[0.04] p-12 text-center">
                        <Sparkles className="mx-auto h-10 w-10 text-white/30" />

                        <h2 className="mt-4 text-2xl font-black uppercase text-white">
                            Nothing here yet
                        </h2>

                        <p className="mt-2 text-sm font-semibold text-white/45">
                            New items from the API will appear here automatically.
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
                        {items.map((item: BrowseSeeAllCardItem) => (
                            <BrowseSeeAllCard
                                key={`${sectionKey}-${item.id}`}
                                item={item}
                                locale={locale}
                                onPreviewItem={setHeroItem}
                            />
                        ))}
                    </div>
                )}
            </section>
        </main>
    );
}