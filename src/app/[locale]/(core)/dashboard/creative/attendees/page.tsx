"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { Users } from "lucide-react";
import { DashboardSkeleton, EmptyState, PageHeader } from "@/components/dashboard";
import { ApiErrorState } from "@/components/dashboard/ApiErrorState";
import { getAllMyEvents } from "@/services/events";

export default function CreativeAttendeesPage() {
  const locale = useLocale();
  const query = useQuery({ queryKey: ["creative-attendee-events"], queryFn: getAllMyEvents });
  const events = (query.data || []).filter((event) => event.isLivestream);
  return <section className="space-y-5"><PageHeader eyebrow="Creative" title="Attendees" description="Choose a livestream to review its paid audience." />
    {query.isPending ? <DashboardSkeleton variant="cards" count={3} /> : query.error ? <ApiErrorState error={query.error} resource="your livestreams" onRetry={() => void query.refetch()} retrying={query.isFetching} /> : !events.length ? <EmptyState title="No livestream events" description="Livestream events you organize will appear here." icon={Users} /> : <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{events.map((event) => <article key={event.id} className="rounded-[20px] bg-background-card shadow-[0_14px_34px_-30px_rgba(16,24,40,0.35)] p-5 overflow-hidden">{event.coverImageUrl && <img src={event.coverImageUrl} alt="" className="h-48 w-full object-cover mb-4" onError={(e) => { e.currentTarget.style.display = 'none'; }} />}<p className="text-xs uppercase tracking-wide text-text-secondary">{event.status || "Livestream"}</p><h2 className="mt-2 text-lg font-bold text-text">{event.title}</h2><p className="mt-1 text-sm text-text-muted">{event.startAt ? new Date(event.startAt).toLocaleString() : "Date unavailable"}</p><Link href={`/${locale}/dashboard/creative/attendees/${event.id}`} className="mt-4 inline-flex items-center justify-center rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white transition hover:bg-primary/90">View paid audience</Link></article>)}</div>}
  </section>;
}
