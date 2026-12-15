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
      className="dashboard-shortcuts h-full"
    >
      <div className="grid gap-3">
        {actions.map((action) => {
          const Icon = action.icon;

          return (
            <Link
              key={action.label}
              href={`/${locale}${action.href}`}
              className="dashboard-shortcut-link group flex items-center gap-4 rounded-2xl border px-5 py-3 transition hover:-translate-y-px hover:shadow-[0_14px_30px_-22px_rgba(16,24,40,0.3)]"
            >
              <span className="grid h-9 w-7 shrink-0 place-items-center text-primary">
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
