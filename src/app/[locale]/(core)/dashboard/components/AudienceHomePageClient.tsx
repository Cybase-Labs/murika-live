"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { DashboardSkeleton } from "@/components/dashboard";
import { ApiErrorState } from "@/components/dashboard/ApiErrorState";
import {
  followCreator,
  getCreatorSuggestions,
  getFollowedCreators,
  getAudienceDashboardSummary,
  getRecommendedEvents,
  getAudienceRecentPayments,
  getAudienceTickets,
  unfollowCreator,
} from "@/services/audience-dashboard";
import AudienceHeroCard from "./AudienceHeroCard";
import AudienceHomeHeader from "./AudienceHomeHeader";
import AudienceSummaryCards from "./AudienceSummaryCards";
import QuickActions from "./QuickActions";
import RecentPaymentsSection from "./RecentPaymentsSection";
import FollowedCreatorsSection from "./FollowedCreatorsSection";
import SuggestedCreatorsSection from "./SuggestedCreatorsSection";
import RecommendedEventsSection from "./RecommendedEventsSection";

export default function AudienceHomePageClient() {
  const queryClient = useQueryClient();
  const { data, isPending, isFetching, error, refetch } = useQuery({
    queryKey: ["audience-dashboard"],
    queryFn: async () => {
      const [summary, tickets, recentPayments, followedCreators, recommendedEvents, suggestedCreators] = await Promise.all([
        getAudienceDashboardSummary(),
        getAudienceTickets(),
        getAudienceRecentPayments(),
        getFollowedCreators(),
        getRecommendedEvents(),
        getCreatorSuggestions(6).catch(() => []),
      ]);

      return { summary, tickets, recentPayments, followedCreators, recommendedEvents, suggestedCreators };
    },
    staleTime: 15_000,
    refetchInterval: 30_000,
  });
  const refresh = async () => queryClient.invalidateQueries({ queryKey: ["audience-dashboard"] });
  const followMutation = useMutation({ mutationFn: followCreator, onSuccess: async () => { toast.success("Creator followed."); await refresh(); }, onError: (e: any) => toast.error(e?.response?.data?.message || "Could not follow creator.") });
  const unfollowMutation = useMutation({ mutationFn: unfollowCreator, onSuccess: async () => { toast.success("Creator unfollowed."); await refresh(); }, onError: (e: any) => toast.error(e?.response?.data?.message || "Could not unfollow creator.") });
  const featuredStream =
    data?.tickets.find((ticket) => ticket.ticketStatus === "live_available") ??
    data?.tickets.find((ticket) => ticket.ticketStatus === "upcoming") ??
    null;
  const followedCreatorCards = (data?.followedCreators || []).map((creator) => ({
    id: creator.organiserUserId,
    name: creator.name,
    avatar: creator.avatarUrl || "/images/auth/122879.jpg.jpeg",
    category: creator.location || "Livestream creator",
    profileUrl: creator.username ? `/creative/${creator.username}` : "/creatives",
  }));
  const followedIds = new Set(followedCreatorCards.map((creator) => creator.id));
  const suggestedCreatorCards = (data?.suggestedCreators || [])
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
  const recommendedEventCards = (data?.recommendedEvents || []).map((event) => ({
    id: event.id,
    title: event.title,
    organizerName: event.creative_names || "Murika creator",
    coverImage: event.coverImageUrl || "/images/auth/122879.jpg.jpeg",
    category: event.isLivestream ? "Livestream" : event.format?.replaceAll("_", " ") || "Event",
    eventDate: event.startAt || "",
    priceLabel: event.ticketMode === "PAID" ? `RWF ${Number(event.streamPrice || 0).toLocaleString()} access` : "Free access",
    publicUrl: `/browse/events/${event.id}`,
    organiserUserId: event.organiserUserId,
  }));

  return (
    <section className="space-y-6">
      <AudienceHomeHeader />

      {isPending ? (
        <DashboardSkeleton variant="detailed" />
      ) : error ? (
        <ApiErrorState
          error={error}
          resource="your audience dashboard"
          onRetry={() => void refetch()}
          retrying={isFetching}
        />
      ) : data ? (
        <>
          <AudienceSummaryCards summary={data.summary} />

          <div className="grid gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
            <AudienceHeroCard streamAccess={featuredStream} />
            <QuickActions />
          </div>

          <RecentPaymentsSection payments={data.recentPayments} />
          <FollowedCreatorsSection creators={followedCreatorCards} onUnfollow={(id) => unfollowMutation.mutate(id)} />
          <SuggestedCreatorsSection
            creators={suggestedCreatorCards}
            followingIds={followedIds}
            onFollow={(id) => {
              if (followedIds.has(id)) toast("You already follow this creator.");
              else followMutation.mutate(id);
            }}
          />
          <RecommendedEventsSection events={recommendedEventCards} onFollow={(id) => {
            if (followedIds.has(id)) toast("You already follow this creator.");
            else followMutation.mutate(id);
          }} />
        </>
      ) : null}
    </section>
  );
}
