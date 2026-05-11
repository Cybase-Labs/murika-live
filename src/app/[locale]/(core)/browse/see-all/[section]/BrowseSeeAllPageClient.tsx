"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import {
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

const PAGE_SIZE = 10;
const FALLBACK_IMAGE = "/images/auth/122879.jpg.jpeg";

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
    if (Array.isArray(response?.results)) return response.results;
    if (Array.isArray(response?.data?.results)) return response.data.results;
    return [];
}

function readNumber(...values: any[]) {
    for (const value of values) {
        const number = Number(value);
        if (Number.isFinite(number) && number > 0) return number;
    }

    return undefined;
}

function getPaginationMeta(response: any) {
    return (
        response?.meta ||
        response?.pagination ||
        response?.data?.meta ||
        response?.data?.pagination ||
        response?.data?.data?.meta ||
        response?.data?.data?.pagination ||
        {}
    );
}

function getStableSourceId(source: any) {
    return String(
        source?.id ||
        source?.assetId ||
        source?.asset_id ||
        source?.recordingId ||
        source?.videoId ||
        source?.video_id ||
        source?.muxAssetId ||
        source?.mux_asset_id ||
        source?.event?.id ||
        source?.owner?.id ||
        source?.title ||
        JSON.stringify(source),
    );
}

function resolveNextPageParam(
    lastPage: any,
    allPages: any[],
    currentPageFallback: number,
) {
    const list = normalizeArray(lastPage);
    const meta = getPaginationMeta(lastPage);

    const currentPage =
        readNumber(
            meta?.currentPage,
            meta?.current_page,
            meta?.page,
            lastPage?.page,
            lastPage?.data?.page,
        ) || currentPageFallback;

    const totalPages = readNumber(
        meta?.totalPages,
        meta?.total_pages,
        meta?.pages,
        meta?.lastPage,
        meta?.last_page,
        lastPage?.totalPages,
        lastPage?.data?.totalPages,
    );

    const totalItems = readNumber(
        meta?.total,
        meta?.totalItems,
        meta?.total_items,
        meta?.count,
        lastPage?.total,
        lastPage?.data?.total,
    );

    const limit =
        readNumber(
            meta?.limit,
            meta?.pageSize,
            meta?.page_size,
            lastPage?.limit,
            lastPage?.data?.limit,
        ) || PAGE_SIZE;

    const hasNext =
        meta?.hasNextPage ??
        meta?.has_next_page ??
        meta?.hasNext ??
        meta?.has_next ??
        lastPage?.hasNextPage ??
        lastPage?.data?.hasNextPage;

    if (typeof hasNext === "boolean") {
        return hasNext ? currentPage + 1 : undefined;
    }

    if (totalPages) {
        return currentPage < totalPages ? currentPage + 1 : undefined;
    }

    if (totalItems) {
        return currentPage * limit < totalItems ? currentPage + 1 : undefined;
    }

    const previousPages = allPages.slice(0, -1);
    const previousIds = new Set(
        previousPages
            .flatMap((page) => normalizeArray(page))
            .map((item: any) => getStableSourceId(item)),
    );

    const lastIds = list.map((item: any) => getStableSourceId(item));
    const lastPageAlreadyLoaded =
        lastIds.length > 0 && lastIds.every((id: any) => previousIds.has(id));

    if (lastPageAlreadyLoaded) {
        return undefined;
    }

    /**
     * Important:
     * If the API returns more than PAGE_SIZE with no pagination metadata,
     * it probably ignored page/limit and returned an unpaginated list.
     * In that case, stop fetching to avoid repeated replay API calls.
     */
    if (list.length !== limit) {
        return undefined;
    }

    return currentPage + 1;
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
        event?.imageFileId ||
        event?.image_file_id ||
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
        event?.coverImageUrl ||
        event?.cover_image_url ||
        event?.imageUrl ||
        event?.image_url ||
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

    return FALLBACK_IMAGE;
}

function getArtistName(source: any) {
    const event = source?.event || source;

    const name =
        event?.creative_names ||
        event?.creativeNames ||
        source?.creative_names ||
        source?.creativeNames ||
        source?.owner?.creative_names ||
        source?.owner?.creativeNames ||
        source?.owner?.name ||
        source?.artist ||
        source?.creatorName ||
        source?.creator_name ||
        source?.profile?.headline ||
        source?.organiserProfile?.headline ||
        source?.organizerProfile?.headline;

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

function mapLivestreamToCard(ls: any): BrowseSeeAllCardItem {
    const event = ls?.event || {};
    const title =
        event?.title ||
        ls?.title ||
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
        date:
            event?.startAt ||
            event?.start_at ||
            ls?.startAt ||
            ls?.start_at ||
            ls?.createdAt,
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
        ls?.title ||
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
        date:
            event?.startAt ||
            event?.start_at ||
            ls?.startAt ||
            ls?.start_at ||
            ls?.createdAt,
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
        id: String(
            source?.id ||
            source?.assetId ||
            source?.asset_id ||
            source?.recordingId ||
            title,
        ),
        eventId:
            source?.eventId ||
            source?.event_id ||
            source?.event?.id ||
            source?.owner?.eventId,
        streamRouteId:
            source?.liveStreamId ||
            source?.live_stream_id ||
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
        date:
            source?.createdAt ||
            source?.created_at ||
            source?.updatedAt ||
            source?.updated_at ||
            source?.event?.startAt,
        isLive: false,
        playbackId: extractPlaybackId(source),
        viewCount: extractViewCount(source),
        streamedAt:
            source?.createdAt ||
            source?.created_at ||
            source?.readyAt ||
            source?.ready_at ||
            source?.updatedAt ||
            source?.updated_at ||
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
        source?.thumbnail_url ||
        source?.coverImageUrl ||
        source?.cover_image_url ||
        source?.imageUrl ||
        source?.image_url ||
        source?.gallery?.[0]?.imageUrl ||
        source?.gallery?.[0]?.image_url ||
        (playbackId
            ? `https://image.mux.com/${playbackId}/thumbnail.jpg?time=2`
            : "");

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
        artist:
            getArtistName(source) ||
            source?.creative_names ||
            source?.creatorName ||
            source?.creator_name ||
            source?.owner?.creative_names ||
            "Murika Creator",
        description: source?.description || source?.summary || "",
        image: image || FALLBACK_IMAGE,
        date:
            source?.createdAt ||
            source?.created_at ||
            source?.updatedAt ||
            source?.updated_at,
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

    const fileImage =
        profile?.profile_image_file_id || profile?.profileImageFileId
            ? getStreamUrl(profile.profile_image_file_id || profile.profileImageFileId)
            : "";

    const image =
        fileImage ||
        profile?.profile_image_url ||
        profile?.profileImageUrl ||
        profile?.avatar_url ||
        profile?.avatarUrl ||
        source?.image ||
        FALLBACK_IMAGE;

    return {
        id: String(
            profile?.id ||
            source?.id ||
            profile?.username ||
            profile?.stage_name ||
            "artist",
        ),
        title:
            profile?.stage_name ||
            profile?.stageName ||
            profile?.official_name ||
            profile?.officialName ||
            profile?.full_name ||
            profile?.fullName ||
            source?.creative_names ||
            "Murika Artist",
        artist: profile?.headline || profile?.username || "Featured creator",
        description: profile?.bio || profile?.short_bio || profile?.shortBio || "",
        image,
        type: "artist",
    };
}

function getSectionKey(section: string): SectionKey {
    const normalized = section.toLowerCase();

    if (normalized === "live") return "live";
    if (normalized === "upcoming") return "upcoming";
    if (normalized === "vod" || normalized === "videos-on-demand") return "vod";
    if (normalized === "replays" || normalized === "recent-replays") {
        return "replays";
    }
    if (normalized === "artists" || normalized === "featured-artists") {
        return "artists";
    }

    return "live";
}

function dedupeItems(items: BrowseSeeAllCardItem[]) {
    const unique = new Map<string, BrowseSeeAllCardItem>();

    items.forEach((item) => {
        if (!unique.has(item.id)) unique.set(item.id, item);
    });

    return Array.from(unique.values());
}

export default function BrowseSeeAllPageClient({ locale, section }: Props) {
    const sectionKey = getSectionKey(section);
    const config = SECTION_CONFIG[sectionKey];

    const loadMoreRef = useRef<HTMLDivElement | null>(null);

    const query = useInfiniteQuery({
        queryKey: ["browse-see-all", sectionKey, PAGE_SIZE],
        initialPageParam: 1,
        queryFn: async ({ pageParam }) => {
            const page = Number(pageParam) || 1;

            if (sectionKey === "live") {
                return getLivestreams({
                    page,
                    limit: PAGE_SIZE,
                    status: "active",
                });
            }

            if (sectionKey === "upcoming") {
                return getLivestreams({
                    page,
                    limit: PAGE_SIZE,
                    appStatus: "scheduled",
                });
            }

            if (sectionKey === "vod") {
                return (listVodVideos as any)({
                    page,
                    limit: PAGE_SIZE,
                });
            }

            if (sectionKey === "replays") {
                return (getRecordedAssets as any)({
                    page,
                    limit: PAGE_SIZE,
                    status: "ready",
                });
            }

            return (getFeaturedArtistLivestreams as any)({
                page,
                limit: PAGE_SIZE,
            });
        },
        getNextPageParam: (lastPage, allPages) =>
            resolveNextPageParam(lastPage, allPages, allPages.length),
        staleTime: 60_000,
        gcTime: 5 * 60_000,
        retry: 1,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
    });

    const rawList = useMemo(() => {
        return query.data?.pages.flatMap((page) => normalizeArray(page)) || [];
    }, [query.data]);

    const items = useMemo(() => {
        if (sectionKey === "live") {
            return dedupeItems(rawList.map((item: any) => mapLivestreamToCard(item)));
        }

        if (sectionKey === "upcoming") {
            return dedupeItems(rawList.map((item: any) => mapUpcomingToCard(item)));
        }

        if (sectionKey === "vod") {
            return dedupeItems(rawList.map((item: any) => mapVodToCard(item)));
        }

        if (sectionKey === "replays") {
            return dedupeItems(rawList.map((item: any) => mapReplayToCard(item)));
        }

        return dedupeItems(rawList.map((item: any) => mapArtistToCard(item)));
    }, [rawList, sectionKey]);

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

    useEffect(() => {
        const element = loadMoreRef.current;

        if (!element) return;
        if (!query.hasNextPage) return;
        if (query.isFetchingNextPage) return;

        const observer = new IntersectionObserver(
            (entries) => {
                const firstEntry = entries[0];

                if (
                    firstEntry?.isIntersecting &&
                    query.hasNextPage &&
                    !query.isFetchingNextPage &&
                    !query.isFetching
                ) {
                    void query.fetchNextPage();
                }
            },
            {
                root: null,
                rootMargin: "500px",
                threshold: 0,
            },
        );

        observer.observe(element);

        return () => observer.disconnect();
    }, [
        query.hasNextPage,
        query.isFetching,
        query.isFetchingNextPage,
        query.fetchNextPage,
    ]);

    const heroImage = heroItem?.image || FALLBACK_IMAGE;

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
                    <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-7xl flex-col">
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

            <div className="px-4 py-10 sm:px-6 md:px-8 md:py-14">
                <section className="mx-auto max-w-7xl">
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
                        <>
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

                            <div ref={loadMoreRef} className="h-12 w-full" />

                            {query.isFetchingNextPage && (
                                <div className="flex items-center justify-center py-8">
                                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                                </div>
                            )}
                        </>
                    )}
                </section>
            </div>
        </main>
    );
}