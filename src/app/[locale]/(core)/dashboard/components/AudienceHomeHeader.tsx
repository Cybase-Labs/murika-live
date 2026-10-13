"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { Radio, Search } from "lucide-react";
import { PageHeader } from "@/components/dashboard";

export default function AudienceHomeHeader() {
  const locale = useLocale();

  return (
    <PageHeader
      eyebrow="Audience"
      title="Welcome back"
      description="Track your livestream access, upcoming broadcasts, payments, and favorite creators."
      action={
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link
            href={`/${locale}/events`}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-3 text-sm font-bold text-white transition hover:bg-primary/90"
          >
            <Search className="h-4 w-4" />Explore Events
          </Link>
          <Link
            href={`/${locale}/dashboard/tickets`}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm font-bold text-white transition hover:bg-white/[0.09]"
          >
            <Radio className="h-4 w-4" />View Stream Access
          </Link>
        </div>
      }
    />
  );
}
