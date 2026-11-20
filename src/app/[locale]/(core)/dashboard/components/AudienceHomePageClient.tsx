"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  followCreator,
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
import RecentPaymentsSection from "./RecentPaymentsSection";
import FollowedCreatorsSection from "./FollowedCreatorsSection";
import RecommendedEventsSection from "./RecommendedEventsSection";

export default function AudienceHomePageClient() {
  const queryClient = useQueryClient();
  const { data, isPending, error, refetch } = useQuery({
    queryKey: ["audience-dashboard"],
    queryFn: async () => {
      const [summary, tickets, recentPayments, followedCreators, recommendedEvents] = await Promise.all([
        getAudienceDashboardSummary(),
        getAudienceTickets(),
        getAudienceRecentPayments(),
        getFollowedCreators(),
        getRecommendedEvents(),
      ]);

      return { summary, tickets, recentPayments, followedCreators, recommendedEvents };
    },
  });
  const refresh = async () => queryClient.invalidateQueries({ queryKey: ["audience-dashboard"] });
  const followMutation = useMutation({ mutationFn: followCreator, onSuccess: async () => { toast.success("Creator followed."); await refresh(); }, onError: (e: any) => toast.error(e?.response?.data?.message || "Could not follow creator.") });
  const unfollowMutation = useMutation({ mutationFn: unfollowCreator, onSuccess: async () => { toast.success("Creator unfollowed."); await refresh(); }, onError: (e: any) => toast.error(e?.response?.data?.message || "Could not unfollow creator.") });
  const featuredStream =
    data?.tickets.find((ticket) => ticket.ticketStatus === "live_available") ??
    data?.tickets.find((ticket) => ticket.ticketStatus === "upcoming") ??
    null;
  const followedCreatorCards = (data?.followedCreators || []).map((creator) => ({ id: creator.organiserUserId, name: creator.name, avatar: "/images/auth/122879.jpg.jpeg", category: "Livestream creator", profileUrl: "/creatives" }));
  const followedIds = new Set(followedCreatorCards.map((creator) => creator.id));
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
    <section className="space-y-5">
      <AudienceHomeHeader />
      {isPending ? (
        <p role="status" className="text-sm text-zinc-400">Loading your audience dashboard…</p>
      ) : error ? (
        <div role="alert" className="rounded-2xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-100">
          Could not load your audience dashboard.{" "}
          <button type="button" className="font-bold underline" onClick={() => refetch()}>
            Try again
          </button>
        </div>
      ) : data ? (
        <>
          <AudienceHeroCard streamAccess={featuredStream} />
          <AudienceSummaryCards summary={data.summary} />
          <RecentPaymentsSection payments={data.recentPayments} />
          <FollowedCreatorsSection creators={followedCreatorCards} onUnfollow={(id) => unfollowMutation.mutate(id)} />
          <RecommendedEventsSection events={recommendedEventCards} onFollow={(id) => {
            if (followedIds.has(id)) toast("You already follow this creator.");
            else followMutation.mutate(id);
          }} />
        </>
      ) : null}
    </section>
  );
}
