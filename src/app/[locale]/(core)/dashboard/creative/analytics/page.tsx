"use client";

import { useQuery } from "@tanstack/react-query";
import { LineChart } from "lucide-react";
import { PageHeader } from "@/components/dashboard";
import { ApiErrorState } from "@/components/dashboard/ApiErrorState";
import { getCreativeAnalytics } from "@/services/creative-dashboard";

export default function CreativeAnalyticsPage() {
  const query = useQuery({ queryKey: ["creative-dashboard-analytics"], queryFn: getCreativeAnalytics });
  const stats = query.data?.summary;
  const financials = query.data?.financials;
  const currency = (amount: number, code?: string) => new Intl.NumberFormat("en-RW", { style: "currency", currency: code || "RWF", maximumFractionDigits: 0 }).format(amount);
  const metrics = stats && financials ? [
    ["Total revenue", currency(stats.totalRevenue, stats.currency), "Across all livestreams"],
    ["Revenue this month", currency(financials.monthlyGross, financials.currency), "Gross this calendar month"],
    ["Total viewers", stats.totalViewers.toLocaleString(), "People who accessed streams"],
    ["Access sold", stats.totalAccessSold.toLocaleString(), `${stats.liveReady} streams ready to watch`],
    ["Refunded", currency(financials.refundedTotal, financials.currency), "Payments returned"],
    ["Available gross", currency(financials.availableGross, financials.currency), "Before fees and payout requests"],
  ] : [];
  return <section className="space-y-6">
    <PageHeader eyebrow="Creative workspace" title="Analytics" description="See how your livestreams reach viewers and generate access sales." />
    {query.isPending ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }, (_, index) => <div key={index} className="h-32 animate-pulse rounded-3xl border border-white/10 bg-white/[0.035]" />)}</div> : query.error ? <ApiErrorState error={query.error} resource="creative analytics" onRetry={() => void query.refetch()} retrying={query.isFetching} /> : stats && financials ? <>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{metrics.map(([label, value, hint], index) => <div key={label} className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-br from-white/[0.055] to-white/[0.02] p-5"><div className="flex items-start justify-between"><div><p className="text-sm font-medium text-zinc-400">{label}</p><p className="mt-3 text-2xl font-bold tracking-tight text-white">{value}</p><p className="mt-2 text-xs text-zinc-500">{hint}</p></div><span className="grid h-10 w-10 place-items-center rounded-2xl bg-primary/10 text-primary"><LineChart className="h-5 w-5" /></span></div><div className="pointer-events-none absolute -bottom-10 -right-7 h-24 w-24 rounded-full bg-primary/[0.07] blur-xl" /></div>)}</div>
      <div className="overflow-hidden rounded-3xl border border-white/[0.08] bg-white/[0.025]"><div className="flex flex-wrap items-end justify-between gap-3 border-b border-white/[0.07] px-5 py-5 sm:px-6"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-primary">Breakdown</p><h2 className="mt-1 text-xl font-bold text-white">Event performance</h2></div><span className="rounded-full border border-white/10 px-3 py-1.5 text-xs font-medium text-zinc-400">{query.data.eventBreakdown.length} events</span></div>
      {query.data.eventBreakdown.length ? <div className="divide-y divide-white/[0.06]">{query.data.eventBreakdown.map((event) => <article key={event.eventId} className="grid gap-4 px-5 py-4 transition hover:bg-white/[0.025] sm:grid-cols-[minmax(0,1fr)_auto_auto_auto] sm:items-center sm:px-6"><div className="min-w-0"><h3 className="truncate font-semibold text-white">{event.title}</h3><p className="mt-1 text-xs text-zinc-500">{event.startAt ? new Date(event.startAt).toLocaleDateString() : event.status}</p></div><div><p className="text-sm font-semibold text-zinc-200">{event.viewers.toLocaleString()}</p><p className="text-[11px] uppercase tracking-wide text-zinc-500">Viewers</p></div><div><p className="text-sm font-semibold text-zinc-200">{event.accessSold.toLocaleString()}</p><p className="text-[11px] uppercase tracking-wide text-zinc-500">Access sold</p></div><div className="sm:text-right"><p className="text-sm font-bold text-white">{currency(event.revenue, event.currency)}</p><p className="text-[11px] uppercase tracking-wide text-zinc-500">Revenue</p></div></article>)}</div> : <div className="px-6 py-12 text-center"><p className="font-semibold text-white">Your event metrics will appear here</p><p className="mt-2 text-sm text-zinc-500">Once an event has views or access sales, its performance will be listed here.</p></div>}</div>
      <p className="text-xs leading-5 text-zinc-500">This view reflects metrics currently recorded by Murika. Watch duration, conversion rates, and revenue over time aren’t available yet.</p>
    </> : null}
  </section>;
}
