"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useLocale } from "next-intl";
import { CalendarCheck, Download, Plus, Radio, Ticket, Users, WalletCards } from "lucide-react";
import { EmptyState, FilterTabs, MetricCard, PageHeader } from "@/components/dashboard";
import {
  type DashboardEvent,
  mockCreativeEvents,
} from "@/lib/dashboard/mock-events";
import EventCard from "./EventCard";
import StreamCredentialsModal from "./StreamCredentialsModal";

type EventFilter = "all" | "upcoming" | "live_ready" | "draft" | "completed" | "replay_enabled";

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-RW", {
    style: "currency",
    currency: "RWF",
    maximumFractionDigits: 0,
    notation: value >= 1000000 ? "compact" : "standard",
  }).format(value);
}

export default function CreativeEventsPageClient() {
  const locale = useLocale();
  const [activeFilter, setActiveFilter] = useState<EventFilter>("all");
  const [credentialsEvent, setCredentialsEvent] = useState<DashboardEvent | null>(null);

  const summary = useMemo(() => {
    return mockCreativeEvents.reduce(
      (acc, event) => {
        acc.totalEvents += 1;
        acc.liveUpcoming += event.status === "upcoming" || event.status === "live_ready" ? 1 : 0;
        acc.drafts += event.status === "draft" ? 1 : 0;
        acc.totalRevenue += event.revenue;
        acc.totalAttendees += event.totalAttendees;
        return acc;
      },
      {
        totalEvents: 0,
        liveUpcoming: 0,
        drafts: 0,
        totalRevenue: 0,
        totalAttendees: 0,
      },
    );
  }, []);

  const tabs = useMemo(
    () => [
      { label: "All", value: "all", count: mockCreativeEvents.length },
      {
        label: "Upcoming",
        value: "upcoming",
        count: mockCreativeEvents.filter((event) => event.status === "upcoming").length,
      },
      {
        label: "Live Ready",
        value: "live_ready",
        count: mockCreativeEvents.filter((event) => event.status === "live_ready").length,
      },
      {
        label: "Drafts",
        value: "draft",
        count: mockCreativeEvents.filter((event) => event.status === "draft").length,
      },
      {
        label: "Completed",
        value: "completed",
        count: mockCreativeEvents.filter((event) => event.status === "completed").length,
      },
      {
        label: "Replay Enabled",
        value: "replay_enabled",
        count: mockCreativeEvents.filter((event) => event.replayEnabled).length,
      },
    ],
    [],
  );

  const filteredEvents = useMemo(() => {
    if (activeFilter === "all") return mockCreativeEvents;
    if (activeFilter === "replay_enabled") {
      return mockCreativeEvents.filter((event) => event.replayEnabled);
    }

    return mockCreativeEvents.filter((event) => event.status === activeFilter);
  }, [activeFilter]);

  const csvDownloadHref = useMemo(() => {
    const headers = [
      "id",
      "slug",
      "title",
      "type",
      "status",
      "date",
      "time",
      "venue",
      "totalAttendees",
      "physicalTicketsSold",
      "streamAccessSold",
      "revenue",
      "ticketGoal",
      "replayEnabled",
      "payoutStatus",
    ];
    const rows = filteredEvents.map((event) =>
      headers.map((key) => {
        const value = event[key as keyof DashboardEvent];
        return `"${String(value).replaceAll('"', '""')}"`;
      }).join(","),
    );
    const csv = [headers.join(","), ...rows].join("\n");
    return `data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`;
  }, [activeFilter, filteredEvents]);

  return (
    <section>
      <PageHeader
        eyebrow="Creative"
        title="Events"
        description="Manage your live, upcoming, draft, and replay events."
        action={
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              href={`/${locale}/dashboard/creative/events/create`}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-3 text-sm font-bold text-white transition hover:bg-primary/90"
            >
              <Plus className="h-4 w-4" />
              Create Event
            </Link>
            <a
              href={csvDownloadHref}
              download={`murika-events-${activeFilter}.csv`}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm font-bold text-white transition hover:bg-white/[0.09]"
            >
              <Download className="h-4 w-4" />
              Export Events
            </a>
          </div>
        }
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <MetricCard
          label="Total Events"
          value={summary.totalEvents.toLocaleString()}
          detail="Across published and draft events"
          icon={CalendarCheck}
        />
        <MetricCard
          label="Live / Upcoming"
          value={summary.liveUpcoming.toLocaleString()}
          detail="Ready or actively selling"
          icon={Radio}
        />
        <MetricCard
          label="Drafts"
          value={summary.drafts.toLocaleString()}
          detail="Still in setup"
          icon={Ticket}
        />
        <MetricCard
          label="Total Revenue"
          value={formatCurrency(summary.totalRevenue)}
          detail="Gross mock ticket revenue"
          icon={WalletCards}
        />
        <MetricCard
          label="Total Attendees"
          value={summary.totalAttendees.toLocaleString()}
          detail="Physical and streaming access"
          icon={Users}
        />
      </div>

      <div className="mt-7">
        <FilterTabs
          tabs={tabs}
          activeValue={activeFilter}
          onChange={(value) => setActiveFilter(value as EventFilter)}
        />
      </div>

      <div className="mt-6 space-y-5">
        {filteredEvents.length > 0 ? (
          filteredEvents.map((event) => (
            <EventCard key={event.id} event={event} onCredentials={setCredentialsEvent} />
          ))
        ) : (
          <EmptyState
            title="No events match this filter"
            description="Try a different event status or create a new event when you are ready."
            icon={CalendarCheck}
          />
        )}
      </div>

      <StreamCredentialsModal
        event={credentialsEvent}
        onClose={() => setCredentialsEvent(null)}
      />
    </section>
  );
}
