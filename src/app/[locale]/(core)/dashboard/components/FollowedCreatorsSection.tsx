"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { ExternalLink, HeartOff } from "lucide-react";
import { ActionButton, DataCard, EmptyState, StatusBadge } from "@/components/dashboard";

export type FollowedCreatorCard = { id: string; name: string; avatar: string; category: string; profileUrl: string };

export default function FollowedCreatorsSection({ creators, onUnfollow }: { creators: FollowedCreatorCard[]; onUnfollow?: (creatorId: string) => void }) {
  const locale = useLocale();

  return (
    <DataCard title="Followed Livestream Creators" description="Creators you follow and their upcoming live broadcasts.">
      {creators.length === 0 ? (
        <EmptyState title="No followed creators" description="Follow livestream creators to see their next broadcasts here." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {creators.map((creator) => (
            <article key={creator.id} className="rounded-2xl border border-white/10 bg-white/[0.035] p-4">
              <div className="flex items-center gap-3">
                <img src={creator.avatar} alt="" className="h-14 w-14 rounded-2xl object-cover" />
                <div className="min-w-0">
                  <h3 className="truncate text-base font-bold text-white [letter-spacing:0!important] [text-transform:none!important]">
                    {creator.name}
                  </h3>
                  <p className="mt-1 text-sm text-zinc-500">{creator.category}</p>
                </div>
              </div>
              <div className="mt-4">
                <StatusBadge label="Following" tone="blue" />
              </div>
              <div className="mt-4 flex gap-2">
                <Link href={`/${locale}${creator.profileUrl}`} className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm font-bold text-white transition hover:bg-white/[0.09]">
                  <ExternalLink className="h-4 w-4" />Explore Creators
                </Link>
                {onUnfollow && <ActionButton type="button" variant="secondary" aria-label={`Unfollow ${creator.name}`} onClick={() => onUnfollow(creator.id)}><HeartOff className="h-4 w-4" /></ActionButton>}
              </div>
            </article>
          ))}
        </div>
      )}
    </DataCard>
  );
}
