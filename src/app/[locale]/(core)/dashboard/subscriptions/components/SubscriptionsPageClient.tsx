"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { CalendarClock, ExternalLink, Heart, PauseCircle, Settings, WalletCards } from "lucide-react";
import { ActionButton, DataCard, EmptyState, MetricCard, PageHeader, StatusBadge } from "@/components/dashboard";
import {
  formatSubscriptionCurrency,
  mockCreatorSubscriptions,
  type AudienceCreatorSubscription,
} from "@/lib/dashboard/mock-subscriptions";

export default function SubscriptionsPageClient() {
  const locale = useLocale();
  const activeCount = mockCreatorSubscriptions.filter((subscription) => subscription.status === "active").length;
  const pausedCount = mockCreatorSubscriptions.filter((subscription) => subscription.status === "paused").length;
  const monthlyTotal = mockCreatorSubscriptions
    .filter((subscription) => subscription.status === "active")
    .reduce((sum, subscription) => sum + subscription.price, 0);
  const upcomingStreams = mockCreatorSubscriptions.reduce((sum, subscription) => sum + subscription.upcomingStreamsCount, 0);

  return (
    <section className="space-y-5">
      <PageHeader
        eyebrow="Audience"
        title="Subscriptions"
        description="Creatives you are subscribed to for livestream access."
        action={
          <div className="flex flex-col gap-3 sm:flex-row">
            <ActionButton type="button">
              <Settings className="h-4 w-4" />Manage Billing
            </ActionButton>
            <Link
              href={`/${locale}/creators`}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm font-bold text-white transition hover:bg-white/[0.09]"
            >
              <ExternalLink className="h-4 w-4" />Explore Creators
            </Link>
          </div>
        }
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Active Subscriptions" value={activeCount.toLocaleString()} icon={Heart} />
        <MetricCard label="Paused" value={pausedCount.toLocaleString()} icon={PauseCircle} />
        <MetricCard label="Monthly Spend" value={formatSubscriptionCurrency(monthlyTotal)} icon={WalletCards} />
        <MetricCard label="Upcoming Streams" value={upcomingStreams.toLocaleString()} icon={CalendarClock} />
      </div>

      <DataCard title="Subscribed Creatives" description="Your livestream creator subscriptions.">
        {mockCreatorSubscriptions.length === 0 ? (
          <EmptyState title="No subscriptions" description="Subscribe to livestream creators to see them here." />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {mockCreatorSubscriptions.map((subscription) => (
              <SubscriptionCard key={subscription.id} subscription={subscription} />
            ))}
          </div>
        )}
      </DataCard>
    </section>
  );
}

function SubscriptionCard({ subscription }: { subscription: AudienceCreatorSubscription }) {
  const locale = useLocale();
  const statusTone = subscription.status === "active" ? "green" : subscription.status === "paused" ? "yellow" : "red";

  return (
    <article className="rounded-2xl border border-white/10 bg-white/[0.035] p-4">
      <div className="flex items-start gap-4">
        <img src={subscription.avatar} alt="" className="h-16 w-16 rounded-2xl object-cover" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge label={subscription.status} tone={statusTone} />
            <StatusBadge label={`${subscription.upcomingStreamsCount} upcoming`} tone="blue" />
          </div>
          <h2 className="mt-3 truncate text-xl font-bold text-white [letter-spacing:0!important] [text-transform:none!important]">
            {subscription.creatorName}
          </h2>
          <p className="mt-1 text-sm text-zinc-500">{subscription.category}</p>
        </div>
      </div>

      <div className="mt-5 grid gap-3">
        <Info label="Plan" value={subscription.planName} />
        <Info label="Price" value={`${formatSubscriptionCurrency(subscription.price, subscription.currency)} / month`} />
        <Info label="Renews" value={new Date(subscription.renewsAt).toLocaleDateString()} />
      </div>

      <div className="mt-5 flex flex-col gap-2 sm:flex-row">
        <Link
          href={`/${locale}${subscription.profileUrl}`}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-3 text-sm font-bold text-white transition hover:bg-primary/90"
        >
          <ExternalLink className="h-4 w-4" />View Profile
        </Link>
        <ActionButton type="button" variant="secondary" className="flex-1">
          <Settings className="h-4 w-4" />Manage
        </ActionButton>
      </div>
    </article>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white/[0.035] p-3">
      <p className="text-xs font-semibold text-zinc-500">{label}</p>
      <p className="mt-1 text-sm font-bold text-white">{value}</p>
    </div>
  );
}
