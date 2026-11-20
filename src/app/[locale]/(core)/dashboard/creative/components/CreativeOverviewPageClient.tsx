"use client";

import { useQuery } from "@tanstack/react-query";
import { getAllMyEvents } from "@/services/events";
import { getCreativeOverview } from "@/services/creative-dashboard";
import { toDashboardEvent } from "@/lib/dashboard/creative-events";
import CreativeHeroEventCard from "./CreativeHeroEventCard";
import CreativeOverviewHeader from "./CreativeOverviewHeader";
import CreativeSummaryCards from "./CreativeSummaryCards";
import UpcomingStreamsSection from "./UpcomingStreamsSection";

export default function CreativeOverviewPageClient() {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["creative-events"],
    queryFn: async () => {
      const [events, overview] = await Promise.all([getAllMyEvents(), getCreativeOverview()]);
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
    <section className="space-y-5">
      <CreativeOverviewHeader />
      {isLoading ? (
        <p className="text-sm text-zinc-400">Loading your events…</p>
      ) : error ? (
        <div role="alert" className="rounded-2xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-100">
          Could not load your events.{" "}
          <button type="button" className="font-bold underline" onClick={() => refetch()}>
            Try again
          </button>
        </div>
      ) : (
        <>
          <CreativeSummaryCards
            summary={{
              totalEvents: events.length,
              upcomingEvents: events.filter((event) => event.status === "upcoming").length,
              drafts: events.filter((event) => event.status === "draft").length,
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
