"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { PlayCircle } from "lucide-react";
import { DashboardSkeleton, EmptyState, PageHeader } from "@/components/dashboard";
import { ApiErrorState } from "@/components/dashboard/ApiErrorState";
import { getAudienceReplays } from "@/services/creative-dashboard";

type Replay = { id: string; status?: string; watched?: boolean; canReplay?: boolean; event?: { id?: string; title?: string; startAt?: string; coverImageUrl?: string } };

export default function LiveReplaysPage() {
  const locale = useLocale();
  const query = useQuery({ queryKey: ["audience-replays"], queryFn: () => getAudienceReplays({ page: 1, limit: 50 }) });
  return <section className="space-y-5">
    <PageHeader eyebrow="Audience" title="Live & Replays" description="Livestreams you purchased and replay access available to your account." />
    {query.isPending ? <DashboardSkeleton variant="cards" count={4} /> : query.error ? <ApiErrorState error={query.error} resource="your replays" onRetry={() => void query.refetch()} retrying={query.isFetching} /> : !query.data?.data.length ? <EmptyState title="No replays available" description="Purchased livestreams will appear here when a replay is ready." /> : <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{query.data.data.map((replay: Replay) => <article key={replay.id} className="overflow-hidden rounded-[24px] bg-background-card shadow-[0_14px_34px_-30px_rgba(16,24,40,0.35)]">{replay.event?.coverImageUrl && <img src={replay.event.coverImageUrl} alt="" className="h-44 w-full object-cover" />}<div className="p-5"><p className="text-xs uppercase tracking-wide text-text-muted">{replay.status || "Replay"} · {replay.watched ? "Watched" : "Not watched"}</p><h2 className="mt-2 text-lg font-bold text-text">{replay.event?.title || "Livestream replay"}</h2><p className="mt-1 text-sm text-text-muted">{replay.event?.startAt ? new Date(replay.event.startAt).toLocaleString() : "Date unavailable"}</p><div className="mt-4">{replay.canReplay && replay.event?.id ? <Link className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary/90" href={`/${locale}/browse/events/${replay.event.id}/player`}><PlayCircle className="h-4 w-4" />Watch replay</Link> : <span className="text-sm text-text-muted">Replay is not ready yet.</span>}</div></div></article>)}</div>}
  </section>;
}
