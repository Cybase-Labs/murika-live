"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";

import { DashboardSkeleton } from "@/components/dashboard";
import { ApiErrorState } from "@/components/dashboard/ApiErrorState";
import { getAllMyEvents } from "@/services/events";
import { getCreativeOverview } from "@/services/creative-dashboard";
import {
  followCreator,
  getAudienceDashboardSummary,
  getAudienceRecentPayments,
  getAudienceTickets,
  getCreatorSuggestions,
  getFollowedCreators,
  getRecommendedEvents,
  unfollowCreator,
} from "@/services/audience-dashboard";

import { toDashboardEvent } from "@/lib/dashboard/creative-events";

import AudienceHeroCard from "../../components/AudienceHeroCard";
import AudienceSummaryCards from "../../components/AudienceSummaryCards";
import FollowedCreatorsSection from "../../components/FollowedCreatorsSection";
import QuickActions from "../../components/QuickActions";
import RecentPaymentsSection from "../../components/RecentPaymentsSection";
import RecommendedEventsSection from "../../components/RecommendedEventsSection";
import SuggestedCreatorsSection from "../../components/SuggestedCreatorsSection";
import CreativeHeroEventCard from "./CreativeHeroEventCard";
import CreativeOverviewHeader from "./CreativeOverviewHeader";
import CreativeSummaryCards from "./CreativeSummaryCards";
import UpcomingStreamsSection from "./UpcomingStreamsSection";

export default function CreativeOverviewPageClient() {
  const queryClient = useQueryClient();
  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: ["creative-events"],
    queryFn: async () => {
      const [events, overview] = await Promise.all([
        getAllMyEvents(),
        getCreativeOverview(),
      ]);

      return { events, overview };
    },
  });

  const audienceQuery = useQuery({
    queryKey: ["audience-dashboard"],
    queryFn: async () => {
      const [
        summary,
        tickets,
        recentPayments,
        followedCreators,
        recommendedEvents,
        suggestedCreators,
      ] = await Promise.all([
        getAudienceDashboardSummary(),
        getAudienceTickets(),
        getAudienceRecentPayments(),
        getFollowedCreators(),
        getRecommendedEvents(),
        getCreatorSuggestions(6).catch(() => []),
      ]);

      return {
        summary,
        tickets,
        recentPayments,
        followedCreators,
        recommendedEvents,
        suggestedCreators,
      };
    },
    staleTime: 15_000,
    refetchInterval: 30_000,
  });

  const refreshAudience = () =>
    queryClient.invalidateQueries({ queryKey: ["audience-dashboard"] });

  const followMutation = useMutation({
    mutationFn: followCreator,
    onSuccess: async () => {
      toast.success("Creator followed.");
      await refreshAudience();
    },
    onError: (e: any) =>
      toast.error(e?.response?.data?.message || "Could not follow creator."),
  });

  const unfollowMutation = useMutation({
    mutationFn: unfollowCreator,
    onSuccess: async () => {
      toast.success("Creator unfollowed.");
      await refreshAudience();
    },
    onError: (e: any) =>
      toast.error(e?.response?.data?.message || "Could not unfollow creator."),
  });

  const events = (data?.events ?? []).map(toDashboardEvent);

  const nextEvent =
    events.find((event) => event.status === "upcoming") ??
    events.find((event) => event.status === "draft") ??
    events[0] ??
    null;

  const remainingEvents = nextEvent
    ? events.filter((event) => event.id !== nextEvent.id)
    : [];

  const audienceData = audienceQuery.data;
  const featuredStream =
    audienceData?.tickets.find((ticket) => ticket.ticketStatus === "live_available") ??
    audienceData?.tickets.find((ticket) => ticket.ticketStatus === "upcoming") ??
    null;
  const followedCreatorCards = (audienceData?.followedCreators || []).map((creator) => ({
    id: creator.organiserUserId,
    name: creator.name,
    avatar: creator.avatarUrl || "/images/auth/122879.jpg.jpeg",
    category: creator.location || "Livestream creator",
    profileUrl: creator.username ? `/creative/${creator.username}` : "/creatives",
  }));
  const followedIds = new Set(followedCreatorCards.map((creator) => creator.id));
  const suggestedCreatorCards = (audienceData?.suggestedCreators || [])
    .filter((creator) => !followedIds.has(creator.userId))
    .map((creator) => ({
      id: creator.userId,
      name: creator.name,
      handle: creator.username,
      avatar: creator.avatarUrl || "/images/auth/122879.jpg.jpeg",
      detail: creator.location || "Livestream creator",
      isVerified: creator.isVerified,
      profileUrl: creator.username ? `/creative/${creator.username}` : "/creatives",
    }));
  const recommendedEventCards = (audienceData?.recommendedEvents || []).map((event) => ({
    id: event.id,
    title: event.title,
    organizerName: event.creative_names || "Murika creator",
    coverImage: event.coverImageUrl || "/images/auth/122879.jpg.jpeg",
    category: event.isLivestream
      ? "Livestream"
      : event.format?.replaceAll("_", " ") || "Event",
    eventDate: event.startAt || "",
    priceLabel:
      event.ticketMode === "PAID"
        ? `RWF ${Number(event.streamPrice || 0).toLocaleString()} access`
        : "Free access",
    publicUrl: `/browse/events/${event.id}`,
    organiserUserId: event.organiserUserId,
  }));

  return (
    <section className="space-y-6">
      <CreativeOverviewHeader />

      {isLoading ? (
        <DashboardSkeleton variant="detailed" />
      ) : error ? (
        <ApiErrorState
          error={error}
          resource="your events"
          onRetry={() => void refetch()}
          retrying={isFetching}
        />
      ) : (
        <>
          <CreativeSummaryCards
            summary={{
              totalEvents: events.length,
              upcomingEvents: events.filter(
                (event) => event.status === "upcoming"
              ).length,
              drafts: events.filter(
                (event) => event.status === "draft"
              ).length,
              totalViewers: data?.overview.stats.totalViewers,
              totalRevenue: data?.overview.stats.totalRevenue,
              liveReady: data?.overview.stats.liveReady,
              currency: data?.overview.stats.currency,
            }}
          />

          <CreativeHeroEventCard event={nextEvent} />

          <UpcomingStreamsSection events={remainingEvents} />

          <div className="pt-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-primary">
              Audience
            </p>
            <h2 className="mt-1 text-xl font-semibold text-text">
              Your watchlist and activity
            </h2>
          </div>

          {audienceQuery.isPending ? (
            <DashboardSkeleton variant="cards" count={4} />
          ) : audienceQuery.error ? (
            <ApiErrorState
              error={audienceQuery.error}
              resource="your audience dashboard"
              onRetry={() => void audienceQuery.refetch()}
              retrying={audienceQuery.isFetching}
            />
          ) : audienceData ? (
            <>
              <AudienceSummaryCards summary={audienceData.summary} />

              <div className="grid gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
                <AudienceHeroCard streamAccess={featuredStream} />
                <QuickActions />
              </div>

              <RecentPaymentsSection payments={audienceData.recentPayments} />
              <FollowedCreatorsSection
                creators={followedCreatorCards}
                onUnfollow={(id) => unfollowMutation.mutate(id)}
              />
              <SuggestedCreatorsSection
                creators={suggestedCreatorCards}
                followingIds={followedIds}
                onFollow={(id) => {
                  if (followedIds.has(id)) toast("You already follow this creator.");
                  else followMutation.mutate(id);
                }}
              />
              <RecommendedEventsSection
                events={recommendedEventCards}
                onFollow={(id) => {
                  if (followedIds.has(id)) toast("You already follow this creator.");
                  else followMutation.mutate(id);
                }}
              />
            </>
          ) : null}
        </>
      )}
    </section>
  );
}
