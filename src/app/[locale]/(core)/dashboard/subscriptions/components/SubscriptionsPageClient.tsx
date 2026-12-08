"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { ExternalLink, HeartOff } from "lucide-react";
import { ActionButton, DashboardSkeleton, DataCard, EmptyState, PageHeader, StatusBadge } from "@/components/dashboard";
import { ApiErrorState } from "@/components/dashboard/ApiErrorState";
import { getFollowedCreators, unfollowCreator } from "@/services/audience-dashboard";

export default function SubscriptionsPageClient() {
  const locale = useLocale();
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ["audience-followed-creators"], queryFn: getFollowedCreators });
  const mutation = useMutation({
    mutationFn: unfollowCreator,
    onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ["audience-followed-creators"] }); await queryClient.invalidateQueries({ queryKey: ["audience-dashboard"] }); toast.success("Creator unfollowed."); },
    onError: (error: any) => toast.error(error?.response?.data?.message || "Could not unfollow creator."),
  });
  const creators = query.data || [];
  return <section className="space-y-5">
    <PageHeader eyebrow="Audience" title="Creator follows" description="Manage the creators you follow. Paid recurring subscriptions aren’t available yet." action={<Link href={`/${locale}/creatives`} className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-background-elevated px-4 py-2.5 text-sm font-semibold text-text transition hover:bg-border-subtle"><ExternalLink className="h-4 w-4" />Explore Creators</Link>} />
    <DataCard title="Followed Creators" description="Following is free and does not grant paid stream access.">
      {query.isPending ? <DashboardSkeleton variant="list" count={4} /> : query.error ? <ApiErrorState compact error={query.error} resource="followed creators" onRetry={() => void query.refetch()} retrying={query.isFetching} /> : creators.length === 0 ? <EmptyState title="No followed creators" description="Follow a creator to see them here." /> : <div className="grid gap-3 md:grid-cols-2">{creators.map((creator) => <article key={creator.id} className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-background-elevated p-4"><div className="min-w-0"><div className="flex items-center gap-2"><h2 className="truncate font-bold text-text">{creator.name}</h2><StatusBadge label="Following" tone="blue" /></div><p className="mt-1 text-xs text-text-muted">Followed {new Date(creator.followedAt).toLocaleDateString()}</p></div><ActionButton type="button" variant="secondary" disabled={mutation.isPending} aria-label={`Unfollow ${creator.name}`} onClick={() => mutation.mutate(creator.organiserUserId)}><HeartOff className="h-4 w-4" />Unfollow</ActionButton></article>)}</div>}
    </DataCard>
  </section>;
}
