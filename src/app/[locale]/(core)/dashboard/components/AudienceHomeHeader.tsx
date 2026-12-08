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
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white shadow-[0_6px_18px_-8px_rgba(247,24,73,0.55)] transition hover:bg-primary/90"
          >
            <Search className="h-4 w-4" />
            Explore events
          </Link>
          <Link
            href={`/${locale}/dashboard/tickets`}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-background-elevated px-4 text-sm font-semibold text-text transition hover:bg-border-subtle"
          >
            <Radio className="h-4 w-4" />
            View stream access
          </Link>
        </>
      }
    />
  );
}
