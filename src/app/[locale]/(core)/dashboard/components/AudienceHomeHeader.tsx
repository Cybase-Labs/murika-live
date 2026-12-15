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
        <>
          <Link
            href={`/${locale}/events`}
            className="dashboard-primary-action inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-white transition"
          >
            <Search className="h-4 w-4" />
            Explore events
          </Link>
          <Link
            href={`/${locale}/dashboard/tickets`}
            className="dashboard-secondary-action inline-flex h-11 items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold text-text transition"
          >
            <Radio className="h-4 w-4" />
            View stream access
          </Link>
        </>
      }
    />
  );
}
