"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { useQuery } from "@tanstack/react-query";

import { ExternalLink, PlusCircle } from "lucide-react";

import { PageHeader } from "@/components/dashboard";
import { getCurrentUserProfile } from "@/services/profile";

export default function CreativeOverviewHeader() {
  const locale = useLocale();
  const { data: profile } = useQuery({
    queryKey: ["currentUserProfile"],
    queryFn: async () => {
      const response = await getCurrentUserProfile();
      return response.data;
    },
    retry: false,
  });
  const publicProfilePath = profile?.username
    ? `/${locale}/creative/${encodeURIComponent(profile.username)}`
    : "";

  return (
    <PageHeader
      title="Creative studio"
      description="Manage your livestreams, viewers, revenue, and payouts."
      action={
        <>
          <Link
            href={`/${locale}/dashboard/creative/events/create`}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-white shadow-[0_6px_18px_-8px_rgba(247,24,73,0.55)] transition hover:bg-primary/90"
          >
            <PlusCircle className="h-4 w-4" />
            Create livestream
          </Link>

          {publicProfilePath ? (
            <Link
              href={publicProfilePath}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-background-elevated px-5 text-sm font-semibold text-text transition hover:bg-border-subtle"
            >
              <ExternalLink className="h-4 w-4 text-primary" />
              View public profile
            </Link>
          ) : (
            <button
              type="button"
              disabled
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-background-elevated px-5 text-sm font-semibold text-text-muted"
            >
              <ExternalLink className="h-4 w-4 text-primary" />
              View public profile
            </button>
          )}
        </>
      }
    />
  );
}
