"use client";

import { useQuery } from "@tanstack/react-query";
import { BadgeDollarSign, Eye, Ticket, TrendingUp, Undo2, Wallet } from "lucide-react";
import { BarChart, DataCard, MetricCard } from "@/components/dashboard";
import { ApiErrorState } from "@/components/dashboard/ApiErrorState";
import { getCreativeAnalytics } from "@/services/creative-dashboard";
import EventPerformanceBreakdown from "./EventPerformanceBreakdown";

const truncate = (value: string, length = 14) =>
  value.length > length ? `${value.slice(0, length - 1)}…` : value;

export default function CreativeEarningsAnalytics() {
  const query = useQuery({
    queryKey: ["creative-dashboard-analytics"],
    queryFn: getCreativeAnalytics,
  });
  const stats = query.data?.summary;
  const financials = query.data?.financials;
  const events = query.data?.eventBreakdown ?? [];
  const currency = (amount: number, code?: string) =>
    new Intl.NumberFormat("en-RW", {
      style: "currency",
      currency: code || "RWF",
      maximumFractionDigits: 0,
    }).format(amount);

  const rankedEvents = [...events].sort((a, b) => b.revenue - a.revenue);
  const revenueBars = rankedEvents.slice(0, 7).map((event) => ({
    label: truncate(event.title),
    value: event.revenue,
    color: "#F71849",
  }));

  if (query.isPending) {
    return (
      <div className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 6 }, (_, index) => (
            <div
              key={index}
              className="h-32 animate-pulse rounded-[20px] bg-background-elevated"
            />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-[20px] bg-background-elevated" />
        <div className="h-64 animate-pulse rounded-[20px] bg-background-elevated" />
      </div>
    );
  }

  if (query.error) {
    return (
      <ApiErrorState
        error={query.error}
        resource="your earnings analytics"
        onRetry={() => void query.refetch()}
        retrying={query.isFetching}
      />
    );
  }

  if (!stats || !financials) return null;

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Total revenue"
          value={currency(stats.totalRevenue, stats.currency)}
          detail="Across all livestreams"
          icon={BadgeDollarSign}
          tone="primary"
          compact
        />
        <MetricCard
          label="Revenue this month"
          value={currency(financials.monthlyGross, financials.currency)}
          detail="Gross this calendar month"
          icon={TrendingUp}
          tone="orange"
          compact
        />
        <MetricCard
          label="Total viewers"
          value={stats.totalViewers.toLocaleString()}
          detail="People who accessed streams"
          icon={Eye}
          tone="purple"
          compact
        />
        <MetricCard
          label="Access sold"
          value={stats.totalAccessSold.toLocaleString()}
          detail={`${stats.liveReady} streams ready to watch`}
          icon={Ticket}
          tone="lime"
          compact
        />
        <MetricCard
          label="Refunded"
          value={currency(financials.refundedTotal, financials.currency)}
          detail="Payments returned"
          icon={Undo2}
          tone="neutral"
          compact
        />
        <MetricCard
          label="Available gross"
          value={currency(financials.availableGross, financials.currency)}
          detail="Before fees and payout requests"
          icon={Wallet}
          tone="primary"
          compact
        />
      </div>

      <DataCard
        eyebrow="Performance"
        title="Revenue by event"
        description="Highest-grossing livestreams first."
        action={
          <span className="rounded-full bg-background-elevated px-3 py-1.5 text-xs font-medium text-text-secondary">
            {events.length} {events.length === 1 ? "event" : "events"}
          </span>
        }
      >
        {revenueBars.length ? (
          <BarChart
            data={revenueBars}
            height={220}
            formatValue={(value) => currency(value, stats.currency)}
          />
        ) : (
          <p className="py-16 text-center text-sm text-text-muted">
            Once an event earns revenue it will be charted here.
          </p>
        )}
      </DataCard>

      <EventPerformanceBreakdown
        events={events}
        totalRevenue={stats.totalRevenue}
        currencyCode={stats.currency}
      />
    </div>
  );
}
