"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { ArrowUpRight, HeartOff } from "lucide-react";
import { ActionButton, DataCard, EmptyState, StatusBadge } from "@/components/dashboard";

export type FollowedCreatorCard = { id: string; name: string; avatar: string; category: string; profileUrl: string };

export default function FollowedCreatorsSection({ creators, onUnfollow }: { creators: FollowedCreatorCard[]; onUnfollow?: (creatorId: string) => void }) {
  const locale = useLocale();

  return (
    <DataCard title="Followed creators" description="Creators you follow and their upcoming live broadcasts.">
      {creators.length === 0 ? (
        <EmptyState title="No followed creators" description="Follow livestream creators to see their next broadcasts here." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {creators.map((creator) => (
            <article key={creator.id} className="dashboard-card dashboard-card-hover flex flex-col p-4">
              <div className="flex items-center gap-3">
                <img
                  src={creator.avatar}
                  alt=""
                  className="h-12 w-12 rounded-full border border-border object-cover"
                />
                <div className="min-w-0">
                  <h3 className="truncate text-base font-semibold text-text">
                    {creator.name}
                  </h3>
                  <p className="mt-0.5 truncate text-sm text-text-muted">{creator.category}</p>
                </div>
              </div>

              <div className="mt-3">
                <StatusBadge label="Following" tone="blue" />
              </div>

              <div className="mt-4 flex gap-2">
                <Link
                  href={`/${locale}${creator.profileUrl}`}
                  className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-border bg-background-card px-3 text-sm font-semibold text-text transition hover:bg-border-subtle"
                >
                  <ArrowUpRight className="h-4 w-4" />
                  View profile
                </Link>

                {onUnfollow && (
                  <ActionButton
                    type="button"
                    variant="secondary"
                    aria-label={`Unfollow ${creator.name}`}
                    onClick={() => onUnfollow(creator.id)}
                    className="!px-3"
                  >
                    <HeartOff className="h-4 w-4" />
                  </ActionButton>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </DataCard>
  );
}
