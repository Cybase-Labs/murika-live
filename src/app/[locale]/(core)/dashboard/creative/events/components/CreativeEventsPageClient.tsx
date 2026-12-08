"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useLocale } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { CalendarCheck, Plus } from "lucide-react";
import { DashboardSkeleton, EmptyState, FilterTabs, PageHeader } from "@/components/dashboard";
import { ApiErrorState } from "@/components/dashboard/ApiErrorState";
import { getAllMyEvents, type Event as CreativeEvent } from "@/services/events";
import { toDashboardEvent } from "@/lib/dashboard/creative-events";
import EventCard from "./EventCard";
import StreamCredentialsModal from "./StreamCredentialsModal";
import type { DashboardEvent } from "@/lib/dashboard/mock-events";

type EventFilter = "all" | "upcoming" | "draft" | "completed";

export default function CreativeEventsPageClient() {
  const locale = useLocale();
  const [activeFilter, setActiveFilter] = useState<EventFilter>("all");
  const [credentialsEvent, setCredentialsEvent] = useState<DashboardEvent | null>(null);
  const { data, isLoading, isFetching, error, refetch } = useQuery({
    // Overview caches a different response shape under its own key.
    queryKey: ["creative-event-list"],
    queryFn: getAllMyEvents,
  });

  const rawEvents: CreativeEvent[] = Array.isArray(data) ? data : [];
  const events = useMemo(() => rawEvents.map(toDashboardEvent), [rawEvents]);
  const tabs = useMemo(
    () => [
      { label: "All", value: "all", count: events.length },
      { label: "Upcoming", value: "upcoming", count: events.filter((event) => event.status === "upcoming").length },
      { label: "Drafts", value: "draft", count: events.filter((event) => event.status === "draft").length },
      { label: "Completed", value: "completed", count: events.filter((event) => event.status === "completed").length },
    ],
    [events],
  );
  const filteredEvents = useMemo(
    () => activeFilter === "all" ? events : events.filter((event) => event.status === activeFilter),
    [activeFilter, events],
  );

  return (
    <section>
      <PageHeader
        eyebrow="Creative"
        title="Events"
        description="Manage your livestreams and upcoming events."
        action={
          <Link
            href={`/${locale}/dashboard/creative/events/create`}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white transition hover:bg-primary/90"
          >
            <Plus className="h-4 w-4" />
            Create Event
          </Link>
        }
      />

      <div className="mt-5">
        <FilterTabs
          tabs={tabs}
          activeValue={activeFilter}
          onChange={(value) => setActiveFilter(value as EventFilter)}
        />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {isLoading ? (
          <div className="sm:col-span-2 xl:col-span-3">
            <DashboardSkeleton variant="cards" count={3} />
          </div>
        ) : error ? (
          <div className="sm:col-span-2 xl:col-span-3">
            <ApiErrorState error={error} resource="your events" onRetry={() => void refetch()} retrying={isFetching} />
          </div>
        ) : filteredEvents.length > 0 ? (
          filteredEvents.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              onCredentials={setCredentialsEvent}
            />
          ))
        ) : (
          <div className="sm:col-span-2 xl:col-span-3">
            <EmptyState
              title={events.length === 0 ? "No events yet" : "No events match this filter"}
              description={
                events.length === 0
                  ? "Create your first event to see it here."
                  : "Choose another status to see more events."
              }
              icon={CalendarCheck}
            />
          </div>
        )}
      </div>
      <StreamCredentialsModal
        event={credentialsEvent}
        onClose={() => setCredentialsEvent(null)}
      />
    </section>
  );
}
