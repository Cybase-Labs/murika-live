"use client";

import { useQuery } from "@tanstack/react-query";
import {
  getAudienceDashboardSummary,
  getAudienceRecentPayments,
  getAudienceTickets,
} from "@/services/audience-dashboard";
import AudienceHeroCard from "./AudienceHeroCard";
import AudienceHomeHeader from "./AudienceHomeHeader";
import AudienceSummaryCards from "./AudienceSummaryCards";
import RecentPaymentsSection from "./RecentPaymentsSection";

export default function AudienceHomePageClient() {
  const { data, isPending, error, refetch } = useQuery({
    queryKey: ["audience-dashboard"],
    queryFn: async () => {
      const [summary, tickets, recentPayments] = await Promise.all([
        getAudienceDashboardSummary(),
        getAudienceTickets(),
        getAudienceRecentPayments(),
      ]);

      return { summary, tickets, recentPayments };
    },
  });
  const featuredStream =
    data?.tickets.find((ticket) => ticket.ticketStatus === "live_available") ??
    data?.tickets.find((ticket) => ticket.ticketStatus === "upcoming") ??
    null;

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
        </>
      ) : null}
    </section>
  );
}
