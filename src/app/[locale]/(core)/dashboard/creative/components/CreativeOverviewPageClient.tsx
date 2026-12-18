"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { DashboardSkeleton } from "@/components/dashboard";
import { ApiErrorState } from "@/components/dashboard/ApiErrorState";
import { getAllMyEvents } from "@/services/events";
import { getCreativeAnalytics, getCreativeOverview } from "@/services/creative-dashboard";
import { getAudienceDashboardSummary } from "@/services/audience-dashboard";
import { getMyVodPaymentsSummary } from "@/services/vod";

import { toDashboardEvent } from "@/lib/dashboard/creative-events";

import CreativeHeroEventCard from "./CreativeHeroEventCard";
import CreativeOverviewHeader from "./CreativeOverviewHeader";
import CreativeSummaryCards from "./CreativeSummaryCards";
import EventPerformanceBreakdown from "./EventPerformanceBreakdown";
import CreativeViewersByEvent from "./CreativeViewersByEvent";
import UpcomingStreamsSection from "./UpcomingStreamsSection";
import VideosOnDemandSection from "./VideosOnDemandSection";
import { useMyVodVideos } from "../videos/useMyVodVideos";
import StreamCredentialsModal from "../events/components/StreamCredentialsModal";
import type { DashboardEvent } from "@/lib/dashboard/mock-events";

export default function CreativeOverviewPageClient() {
  const [credentialsEvent, setCredentialsEvent] = useState<DashboardEvent | null>(null);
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
    queryKey: ["audience-dashboard", "summary"],
    queryFn: getAudienceDashboardSummary,
    staleTime: 15_000,
    refetchInterval: 30_000,
  });

  const analyticsQuery = useQuery({
    queryKey: ["creative-dashboard-analytics"],
    queryFn: getCreativeAnalytics,
  });

  const { videos: vodVideos, isLoading: vodLoading } = useMyVodVideos();
  const vodSummaryQuery = useQuery({
    queryKey: ["vod-payments-summary"],
    queryFn: getMyVodPaymentsSummary,
    staleTime: 30_000,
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

  const audienceSummary = audienceQuery.data;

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
              totalViewers: data?.overview.stats.totalViewers,
              totalRevenue: data?.overview.stats.totalRevenue,
              liveReady: data?.overview.stats.liveReady,
              currency: data?.overview.stats.currency,
              totalSpent: audienceSummary?.totalSpent,
              audienceCurrency: audienceSummary?.currency,
              vodCount: vodLoading ? undefined : vodVideos.length,
              vodEarnings: vodSummaryQuery.data?.summary.totalEarned,
              vodCurrency:
                vodSummaryQuery.data?.summary.currency ||
                vodVideos.find((video) => video.isPaidContent)?.currency,
            }}
          />

          {nextEvent ? (
            <>
              <CreativeHeroEventCard event={nextEvent} onGoLive={setCredentialsEvent} />

              <UpcomingStreamsSection events={remainingEvents} />

              <VideosOnDemandSection />
            </>
          ) : (
            <>
              <VideosOnDemandSection />

              <CreativeHeroEventCard event={nextEvent} onGoLive={setCredentialsEvent} />
            </>
          )}
          {analyticsQuery.isPending ? (
            <div className="space-y-5">
              <div className="h-64 animate-pulse rounded-[20px] border border-border bg-background-elevated" />
              <div className="h-48 animate-pulse rounded-[20px] border border-border bg-background-elevated" />
            </div>
          ) : analyticsQuery.error ? (
            <ApiErrorState
              error={analyticsQuery.error}
              resource="creative analytics"
              onRetry={() => void analyticsQuery.refetch()}
              retrying={analyticsQuery.isFetching}
            />
          ) : analyticsQuery.data ? (
            <>
              <CreativeViewersByEvent
                events={analyticsQuery.data.eventBreakdown}
                totalViewers={analyticsQuery.data.summary.totalViewers}
              />
              <EventPerformanceBreakdown
                events={analyticsQuery.data.eventBreakdown}
                totalRevenue={analyticsQuery.data.summary.totalRevenue}
                currencyCode={analyticsQuery.data.summary.currency}
              />
            </>
          ) : null}
        </>
      )}
      <StreamCredentialsModal
        event={credentialsEvent}
        onClose={() => setCredentialsEvent(null)}
      />
    </section>
  );
}
