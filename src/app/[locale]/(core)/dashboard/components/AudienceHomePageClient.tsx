"use client";

import { useQuery } from "@tanstack/react-query";
import { DashboardSkeleton } from "@/components/dashboard";
import { ApiErrorState } from "@/components/dashboard/ApiErrorState";
import {
  getAudienceDashboardSummary,
  getAudienceRecentPayments,
} from "@/services/audience-dashboard";
import AudienceHomeHeader from "./AudienceHomeHeader";
import AudienceSummaryCards from "./AudienceSummaryCards";
import RecentPaymentsSection from "./RecentPaymentsSection";

export default function AudienceHomePageClient() {
  const { data, isPending, isFetching, error, refetch } = useQuery({
    queryKey: ["audience-dashboard", "home"],
    queryFn: async () => {
      const [summary, recentPayments] = await Promise.all([
        getAudienceDashboardSummary(),
        getAudienceRecentPayments(),
      ]);

      return { summary, recentPayments };
    },
    staleTime: 15_000,
    refetchInterval: 30_000,
  });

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
          <RecentPaymentsSection payments={data.recentPayments} />
        </>
      ) : null}
    </section>
  );
}
