"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { ChevronRight, CreditCard, Heart, PlayCircle, Radio, Search } from "lucide-react";
import { DataCard } from "@/components/dashboard";

const actions = [
  { label: "Stream access", href: "/dashboard/tickets", icon: Radio },
  { label: "Live & replays", href: "/dashboard/live-replays", icon: PlayCircle },
  { label: "Payments & receipts", href: "/dashboard/payments", icon: CreditCard },
  { label: "Followed creators", href: "/dashboard/subscriptions", icon: Heart },
  { label: "Explore livestreams", href: "/events", icon: Search },
];

export default function QuickActions() {
  const locale = useLocale();

  return (
    <DataCard
      title="Shortcuts"
      description="Jump to the tasks you use most."
      className="h-full"
    >
      <div className="grid gap-2.5">
        {actions.map((action) => {
          const Icon = action.icon;

          return (
            <Link
              key={action.label}
              href={`/${locale}${action.href}`}
              className="group flex items-center gap-3 rounded-2xl border border-border bg-background-elevated/70 px-3 py-3 transition hover:-translate-y-px hover:bg-background-elevated hover:shadow-[0_14px_30px_-22px_rgba(16,24,40,0.45)]"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-white!">
                <Icon className="h-[17px] w-[17px]" />
              </span>

              <span className="text-sm font-semibold text-text">
                {action.label}
              </span>

              <ChevronRight className="ml-auto h-4 w-4 text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
            </Link>
          );
        })}
      </div>
    </DataCard>
  );
}
