"use client";

import { useQuery } from "@tanstack/react-query";
import { DataCard, DashboardSkeleton, EmptyState, PageHeader, StatusBadge } from "@/components/dashboard";
import { ApiErrorState } from "@/components/dashboard/ApiErrorState";
import { getFollowers } from "@/services/audience-dashboard";

export default function FollowersPageClient() {
  const query = useQuery({ queryKey: ["audience-followers"], queryFn: getFollowers });
  const followers = query.data || [];

  return (
    <section className="space-y-5">
      <PageHeader
        eyebrow="Creative"
        title="Followers"
        description="See the people who follow your creator account."
      />
      <DataCard
        title="Followers"
        description="People following your creator account. Following is free and does not grant paid stream access."
      >
        {query.isPending ? (
          <DashboardSkeleton variant="list" count={4} />
        ) : query.error ? (
          <ApiErrorState
            compact
            error={query.error}
            resource="followers"
            onRetry={() => void query.refetch()}
            retrying={query.isFetching}
          />
        ) : followers.length === 0 ? (
          <EmptyState
            title="No followers yet"
            description="When people follow your creator account, they will appear here."
          />
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {followers.map((follower) => (
              <article
                key={follower.id}
                className="flex items-center gap-3 rounded-2xl border border-border bg-background-elevated p-4"
              >
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary/15 text-sm font-bold text-primary">
                  {follower.name.slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="truncate font-bold text-text">{follower.name}</h2>
                    <StatusBadge label="Follower" tone="blue" />
                  </div>
                  {follower.username ? (
                    <p className="mt-0.5 truncate text-xs text-text-muted">@{follower.username}</p>
                  ) : null}
                  <p className="mt-1 text-xs text-text-muted">
                    Following since {new Date(follower.followedAt).toLocaleDateString()}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </DataCard>
    </section>
  );
}
