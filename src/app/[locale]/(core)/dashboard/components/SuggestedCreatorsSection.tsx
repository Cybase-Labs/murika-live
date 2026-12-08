"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { ArrowUpRight, BadgeCheck, Plus } from "lucide-react";
import { ActionButton, DataCard } from "@/components/dashboard";

export type SuggestedCreatorCard = {
  id: string;
  name: string;
  handle?: string | null;
  avatar: string;
  detail: string;
  isVerified?: boolean;
  profileUrl: string;
};

export default function SuggestedCreatorsSection({
  creators,
  onFollow,
  followingIds,
}: {
  creators: SuggestedCreatorCard[];
  onFollow?: (creatorId: string) => void;
  followingIds?: Set<string>;
}) {
  const locale = useLocale();

  if (!creators.length) return null;

  return (
    <DataCard
      title="Creators to follow"
      description="Livestream creators on Murika Live picked for you."
      action={
        <Link
          href={`/${locale}/creatives`}
          className="text-sm font-semibold text-brand-red transition hover:text-brand-red/80"
        >
          Browse all
        </Link>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {creators.map((creator) => {
          const isFollowing = followingIds?.has(creator.id);
          return (
            <article
              key={creator.id}
              className="dashboard-card dashboard-card-hover group relative overflow-hidden p-4"
            >
              <div className="flex items-center gap-3">
                <img
                  src={creator.avatar}
                  alt=""
                  className="h-12 w-12 rounded-full border border-border object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <h3 className="truncate text-base font-semibold text-text">{creator.name}</h3>
                    {creator.isVerified && <BadgeCheck className="h-4 w-4 shrink-0 text-brand-red" />}
                  </div>
                  <p className="mt-0.5 truncate text-sm text-text-muted">
                    {creator.handle ? `@${creator.handle}` : creator.detail}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex gap-2">
                <Link
                  href={`/${locale}${creator.profileUrl}`}
                  className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-border bg-background-card px-3 text-sm font-semibold text-text transition hover:bg-border-subtle"
                >
                  <ArrowUpRight className="h-4 w-4" />
                  View profile
                </Link>
                {onFollow && (
                  <ActionButton
                    type="button"
                    variant={isFollowing ? "secondary" : "primary"}
                    aria-label={`Follow ${creator.name}`}
                    disabled={isFollowing}
                    onClick={() => onFollow(creator.id)}
                    className="!px-3"
                  >
                    <Plus className="h-4 w-4" />
                  </ActionButton>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </DataCard>
  );
}
