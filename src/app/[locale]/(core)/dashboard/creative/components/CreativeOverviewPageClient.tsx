"use client";

import { useQuery } from "@tanstack/react-query";

import { DashboardSkeleton } from "@/components/dashboard";
import { ApiErrorState } from "@/components/dashboard/ApiErrorState";
import { getAllMyEvents } from "@/services/events";
import { getCreativeOverview } from "@/services/creative-dashboard";

import { toDashboardEvent } from "@/lib/dashboard/creative-events";

import CreativeHeroEventCard from "./CreativeHeroEventCard";
import CreativeOverviewHeader from "./CreativeOverviewHeader";
import CreativeSummaryCards from "./CreativeSummaryCards";
import UpcomingStreamsSection from "./UpcomingStreamsSection";

export default function CreativeOverviewPageClient() {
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

  const events = (data?.events ?? []).map(toDashboardEvent);

  const nextEvent =
    events.find((event) => event.status === "upcoming") ??
    events.find((event) => event.status === "draft") ??
    events[0] ??
    null;

  const remainingEvents = nextEvent
    ? events.filter((event) => event.id !== nextEvent.id)
    : [];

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
        </>
      )}
    </section>
  );
}