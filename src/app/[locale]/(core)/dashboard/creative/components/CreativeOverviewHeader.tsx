"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { ExternalLink, PlusCircle } from "lucide-react";
import { PageHeader } from "@/components/dashboard";

export default function CreativeOverviewHeader() {
  const locale = useLocale();

  return (
    <PageHeader
      eyebrow="Creative"
      title="Creative Studio"
      description="Manage your livestreams, viewers, revenue, and payouts."
      action={
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link href={`/${locale}/dashboard/creative/events/create`} className="inline-flex items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-3 text-sm font-bold text-white transition hover:bg-primary/90">
            <PlusCircle className="h-4 w-4" />Create Livestream
          </Link>
          <Link href={`/${locale}/creators/me`} className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm font-bold text-white transition hover:bg-white/[0.09]">
            <ExternalLink className="h-4 w-4" />View Public Profile
          </Link>
        </div>
      }
    />
  );
}
