"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { CreditCard, Heart, Radio, Search, Wifi } from "lucide-react";
import { DataCard } from "@/components/dashboard";

const actions = [
  { label: "Stream Access", href: "/dashboard/tickets", icon: Radio },
  { label: "Live Access", href: "/dashboard/live-replays", icon: Wifi },
  { label: "Payments & Receipts", href: "/dashboard/payments", icon: CreditCard },
  { label: "Explore Livestreams", href: "/events", icon: Search },
  { label: "Followed Creators", href: "/creators", icon: Heart },
];

export default function QuickActions() {
  const locale = useLocale();

  return (
    <DataCard title="Quick Actions" description="Jump to the livestream tasks you use most.">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {actions.map((action) => {
          const Icon = action.icon;

          return (
            <Link
              key={action.label}
              href={`/${locale}${action.href}`}
              className="flex min-h-[92px] items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.035] p-4 text-white transition hover:border-primary/40 hover:bg-primary/10"
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-primary/15 text-primary">
                <Icon className="h-5 w-5" />
              </span>
              <span className="text-sm font-bold">{action.label}</span>
            </Link>
          );
        })}
      </div>
    </DataCard>
  );
}
