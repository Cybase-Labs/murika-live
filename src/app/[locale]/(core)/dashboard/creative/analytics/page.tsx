"use client";

import { useQuery } from "@tanstack/react-query";
import { BadgeDollarSign, Eye, Ticket, TrendingUp, Undo2, Wallet } from "lucide-react";
import {
  BarChart,
  DataCard,
  DonutChart,
  MetricCard,
  PageHeader,
  chartPalette,
} from "@/components/dashboard";
import { ApiErrorState } from "@/components/dashboard/ApiErrorState";
import { getCreativeAnalytics } from "@/services/creative-dashboard";

const compact = (value: number) =>
  new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(value);

const truncate = (value: string, length = 14) =>
  value.length > length ? `${value.slice(0, length - 1)}…` : value;

export default function CreativeAnalyticsPage() {
  const query = useQuery({ queryKey: ["creative-dashboard-analytics"], queryFn: getCreativeAnalytics });
  const stats = query.data?.summary;
  const financials = query.data?.financials;
  const events = query.data?.eventBreakdown ?? [];
  const currency = (amount: number, code?: string) =>
    new Intl.NumberFormat("en-RW", {
      style: "currency",
      currency: code || "RWF",
      maximumFractionDigits: 0,
    }).format(amount);

  const ranked = [...events].sort((a, b) => b.revenue - a.revenue);
  const revenueBars = ranked.slice(0, 7).map((event) => ({
    label: truncate(event.title),
    value: event.revenue,
    color: "#F71849",
  }));
  const viewerSlices = [...events]
    .sort((a, b) => b.viewers - a.viewers)
    .slice(0, 5)
    .map((event, index) => ({
      label: event.title,
      value: event.viewers,
      color: chartPalette[index % chartPalette.length],
    }));

  return (
    <section className="space-y-5">
      <PageHeader
        eyebrow="Creative workspace"
        title="Analytics"
        description="See how your livestreams reach viewers and generate access sales."
      />

      {query.isPending ? (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="h-32 animate-pulse rounded-[20px] border border-border bg-background-elevated" />
            ))}
          </div>
          <div className="h-72 animate-pulse rounded-[20px] border border-border bg-background-elevated" />
        </div>
      ) : query.error ? (
        <ApiErrorState
          error={query.error}
          resource="creative analytics"
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      ) : stats && financials ? (
        <>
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
              sparkline={events.map((event) => event.viewers)}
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

          <div className="grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
            <DataCard
              eyebrow="Performance"
              title="Revenue by event"
              description="Highest-grossing livestreams first."
              action={
                <span className="rounded-full border border-border bg-background-elevated px-3 py-1.5 text-xs font-medium text-text-secondary">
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

            <DataCard eyebrow="Audience" title="Viewers by event">
              {viewerSlices.length ? (
                <div className="flex flex-col items-center gap-5 sm:flex-row xl:flex-col">
                  <DonutChart
                    data={viewerSlices}
                    centerValue={compact(stats.totalViewers)}
                    centerLabel="viewers"
                  />
                  <ul className="w-full space-y-2">
                    {viewerSlices.map((slice, index) => (
                      <li key={slice.label} className="flex items-center gap-2.5 text-[12.5px]">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ background: chartPalette[index % chartPalette.length] }}
                        />
                        <span className="min-w-0 flex-1 truncate text-text-secondary">{slice.label}</span>
                        <span className="font-semibold text-text">{slice.value.toLocaleString()}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="py-16 text-center text-sm text-text-muted">
                  Viewer distribution will appear after your first streams.
                </p>
              )}
            </DataCard>
          </div>

          <section className="dashboard-card-flat">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border-subtle px-4 py-4 sm:px-5">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-primary">Breakdown</p>
                <h2 className="mt-1 text-[15px] font-semibold text-text">Event performance</h2>
              </div>
              <span className="rounded-full border border-border bg-background-elevated px-3 py-1.5 text-xs font-medium text-text-secondary">
                {events.length} {events.length === 1 ? "event" : "events"}
              </span>
            </div>

            {events.length ? (
              <div className="divide-y divide-border-subtle">
                {events.map((event) => {
                  const share = stats.totalRevenue > 0 ? (event.revenue / stats.totalRevenue) * 100 : 0;

                  return (
                    <article
                      key={event.eventId}
                      className="grid gap-4 px-4 py-4 transition-colors hover:bg-background-elevated/60 sm:grid-cols-[minmax(0,1fr)_auto_auto_auto] sm:items-center sm:px-5"
                    >
                      <div className="min-w-0">
                        <h3 className="truncate font-semibold text-text">{event.title}</h3>
                        <p className="mt-1 text-xs text-text-muted">
                          {event.startAt ? new Date(event.startAt).toLocaleDateString() : event.status}
                        </p>
                        <div className="mt-2 h-1.5 w-full max-w-[220px] overflow-hidden rounded-full bg-background-elevated">
                          <div
                            className="h-full rounded-full bg-primary"
                            style={{ width: `${Math.min(100, Math.max(2, share))}%` }}
                          />
                        </div>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-text">{event.viewers.toLocaleString()}</p>
                        <p className="text-[11px] uppercase tracking-wide text-text-muted">Viewers</p>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-text">{event.accessSold.toLocaleString()}</p>
                        <p className="text-[11px] uppercase tracking-wide text-text-muted">Access sold</p>
                      </div>
                      <div className="sm:text-right">
                        <p className="text-sm font-semibold text-text">{currency(event.revenue, event.currency)}</p>
                        <p className="text-[11px] uppercase tracking-wide text-text-muted">Revenue</p>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="px-6 py-12 text-center">
                <p className="font-semibold text-text">Your event metrics will appear here</p>
                <p className="mt-2 text-sm text-text-muted">
                  Once an event has views or access sales, its performance will be listed here.
                </p>
              </div>
            )}
          </section>

          <p className="text-xs leading-5 text-text-muted">
            This view reflects metrics currently recorded by Murika. Watch duration, conversion rates, and
            revenue over time aren’t available yet.
          </p>
        </>
      ) : null}
    </section>
  );
}
