"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { Users } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/dashboard";
import { getAllMyEvents } from "@/services/events";

export default function CreativeAttendeesPage() {
  const locale = useLocale();
  const query = useQuery({ queryKey: ["creative-attendee-events"], queryFn: getAllMyEvents });
  const events = (query.data || []).filter((event) => event.isLivestream);
  return <section><PageHeader eyebrow="Creative" title="Attendees" description="Choose a livestream to review its paid audience." /><div className="mt-5">
    {query.isPending ? <p className="text-sm text-zinc-300">Loading your livestreams…</p> : query.error ? <div role="alert" className="rounded-2xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-100">Could not load livestreams. <button className="underline" onClick={() => query.refetch()}>Try again</button></div> : !events.length ? <EmptyState title="No livestream events" description="Livestream events you organize will appear here." icon={Users} /> : <div className="grid gap-3 md:grid-cols-2">{events.map((event) => <article key={event.id} className="rounded-3xl border border-white/10 bg-white/[0.035] p-5 overflow-hidden">{event.coverImageUrl && <img src={event.coverImageUrl} alt="" className="h-48 w-full object-cover mb-4" onError={(e) => { e.currentTarget.style.display = 'none'; }} />}<p className="text-xs uppercase tracking-wide text-zinc-300">{event.status || "Livestream"}</p><h2 className="mt-2 text-lg font-bold text-white">{event.title}</h2><p className="mt-1 text-sm text-zinc-400">{event.startAt ? new Date(event.startAt).toLocaleString() : "Date unavailable"}</p><Link href={`/${locale}/dashboard/creative/attendees/${event.id}`} className="mt-4 inline-flex rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white">View paid audience</Link></article>)}</div>}
  </div></section>;
}
