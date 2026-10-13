"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { BarChart3, CalendarDays, KeyRound, PlusCircle, Users, WalletCards } from "lucide-react";
import { DataCard } from "@/components/dashboard";
import type { DashboardEvent } from "@/lib/dashboard/mock-events";

type CreativeQuickActionsProps = {
  credentialsEvent: DashboardEvent | null;
  onCredentials: (event: DashboardEvent) => void;
};

export default function CreativeQuickActions({ credentialsEvent, onCredentials }: CreativeQuickActionsProps) {
  const locale = useLocale();
  const actions = [
    { label: "Create Livestream", href: "/dashboard/creative/events/create", icon: PlusCircle },
    { label: "Manage Streams", href: "/dashboard/creative/events", icon: CalendarDays },
    { label: "Stream Audience", href: "/dashboard/creative/attendees", icon: Users },
    { label: "Analytics", href: "/dashboard/creative/analytics", icon: BarChart3 },
    { label: "Payments & Payouts", href: "/dashboard/creative/payouts", icon: WalletCards },
  ];

  return (
    <DataCard title="Quick Actions" description="Fast links for livestream operations.">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <Link key={action.label} href={`/${locale}${action.href}`} className="flex min-h-[92px] items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.035] p-4 text-white transition hover:border-primary/40 hover:bg-primary/10">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-primary/15 text-primary">
                <Icon className="h-5 w-5" />
              </span>
              <span className="text-sm font-bold">{action.label}</span>
            </Link>
          );
        })}
        <button type="button" disabled={!credentialsEvent} onClick={() => credentialsEvent && onCredentials(credentialsEvent)} className="flex min-h-[92px] items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.035] p-4 text-left text-white transition hover:border-primary/40 hover:bg-primary/10 disabled:cursor-not-allowed disabled:opacity-50">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-primary/15 text-primary">
            <KeyRound className="h-5 w-5" />
          </span>
          <span className="text-sm font-bold">Stream Credentials</span>
        </button>
      </div>
    </DataCard>
  );
}
