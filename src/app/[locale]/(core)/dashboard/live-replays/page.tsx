"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { PlayCircle } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/dashboard";
import { getAudienceReplays } from "@/services/creative-dashboard";

type Replay = { id: string; status?: string; watched?: boolean; canReplay?: boolean; event?: { id?: string; title?: string; startAt?: string; coverImageUrl?: string } };

export default function LiveReplaysPage() {
  const locale = useLocale();
  const query = useQuery({ queryKey: ["audience-replays"], queryFn: () => getAudienceReplays({ page: 1, limit: 50 }) });
  return <section><PageHeader eyebrow="Audience" title="Live & Replays" description="Livestreams you purchased and replay access available to your account." /><div className="mt-5">
    {query.isPending ? <p className="text-sm text-zinc-400">Loading your replays…</p> : query.error ? <div role="alert" className="rounded-2xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-100">Could not load replays. <button className="underline" onClick={() => query.refetch()}>Try again</button></div> : !query.data?.data.length ? <EmptyState title="No replays available" description="Purchased livestreams will appear here when a replay is ready." /> : <div className="grid gap-4 md:grid-cols-2">{query.data.data.map((replay: Replay) => <article key={replay.id} className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.035]">{replay.event?.coverImageUrl && <img src={replay.event.coverImageUrl} alt="" className="h-44 w-full object-cover" />}<div className="p-5"><p className="text-xs uppercase tracking-wide text-zinc-400">{replay.status || "Replay"} · {replay.watched ? "Watched" : "Not watched"}</p><h2 className="mt-2 text-lg font-bold text-white">{replay.event?.title || "Livestream replay"}</h2><p className="mt-1 text-sm text-zinc-400">{replay.event?.startAt ? new Date(replay.event.startAt).toLocaleString() : "Date unavailable"}</p><div className="mt-4">{replay.canReplay && replay.event?.id ? <Link className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white" href={`/${locale}/browse/events/${replay.event.id}/player`}><PlayCircle className="h-4 w-4" />Watch replay</Link> : <span className="text-sm text-zinc-400">Replay is not ready yet.</span>}</div></div></article>)}</div>}
  </div></section>;
}
