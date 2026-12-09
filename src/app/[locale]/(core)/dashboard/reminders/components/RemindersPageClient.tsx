"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useLocale } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  BellOff,
  CalendarDays,
  Clock3,
  ExternalLink,
  Radio,
  Ticket,
} from "lucide-react";
import toast from "react-hot-toast";
import { DashboardSkeleton, EmptyState, PageHeader } from "@/components/dashboard";
import { ApiErrorState } from "@/components/dashboard/ApiErrorState";
import {
  getAudienceReminders,
  getAudienceTickets,
  removeAudienceReminder,
  type AudienceReminderRecord,
} from "@/services/audience-dashboard";
import type { AudienceTicket } from "@/lib/dashboard/audience-types";

function formatStart(value?: string | null) {
  if (!value) return "Date to be announced";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date to be announced";
  return new Intl.DateTimeFormat("en", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function countdownLabel(reminder: AudienceReminderRecord) {
  if (reminder.isLive) return "Live now";
  if (!reminder.startsInMs || reminder.startsInMs <= 0) return "Starting soon";
  const minutes = Math.round(reminder.startsInMs / 60_000);
  if (minutes < 60) return `Starts in ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `Starts in ${hours} h`;
  return `Starts in ${Math.round(hours / 24)} d`;
}

function ticketStart(ticket: AudienceTicket) {
  if (!ticket.eventDate) return "";
  return `${ticket.eventDate}T${ticket.eventTime || "00:00"}:00`;
}

export default function RemindersPageClient() {
  const locale = useLocale();
  const queryClient = useQueryClient();

  const remindersQuery = useQuery({
    queryKey: ["audience-reminders"],
    queryFn: getAudienceReminders,
  });
  const ticketsQuery = useQuery({
    queryKey: ["audience-reminder-tickets"],
    queryFn: getAudienceTickets,
  });

  const removeMutation = useMutation({
    mutationFn: removeAudienceReminder,
    onSuccess: async () => {
      toast.success("Reminder removed.");
      await queryClient.invalidateQueries({ queryKey: ["audience-reminders"] });
      await queryClient.invalidateQueries({ queryKey: ["audience-dashboard"] });
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || "Could not remove this reminder.");
    },
  });

  const reminders = remindersQuery.data ?? [];
  const upcomingTickets = useMemo(() => {
    const tickets = ticketsQuery.data ?? [];
    const now = Date.now();
    return tickets
      .filter(
        (ticket) =>
          ticket.paymentStatus === "paid" &&
          (ticket.ticketStatus === "upcoming" ||
            ticket.ticketStatus === "live_available" ||
            ticket.ticketStatus === "active"),
      )
      .filter((ticket) => {
        const start = new Date(ticketStart(ticket)).getTime();
        return !Number.isFinite(start) || start >= now - 4 * 60 * 60 * 1000;
      })
      .sort((a, b) => new Date(ticketStart(a)).getTime() - new Date(ticketStart(b)).getTime());
  }, [ticketsQuery.data]);

  const liveCount = reminders.filter((reminder) => reminder.isLive).length;
  const activeReminderIds = new Set(reminders.map((reminder) => reminder.eventId));
  const watchOnlyTickets = upcomingTickets.filter((ticket) => !activeReminderIds.has(ticket.eventId || ""));

  const isLoading = remindersQuery.isPending || ticketsQuery.isPending;
  const remindersUnavailable = remindersQuery.isError;
  const ticketsUnavailable = ticketsQuery.isError;
  const retryReminders = () => {
    void remindersQuery.refetch();
  };
  const retryTickets = () => {
    void ticketsQuery.refetch();
  };

  return (
    <section className="space-y-5">
      <PageHeader
        eyebrow="Audience"
        title="Reminders"
        description="Never miss a livestream. We email you before the stream starts, and streams you already have access to appear here."
        action={
          <Link
            href={`/${locale}/browse`}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-background-card px-4 text-[13px] font-semibold text-text transition hover:bg-background-elevated"
          >
            <Radio className="h-4 w-4 text-primary" />
            Discover streams
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryTile label="Saved reminders" value={reminders.length} icon={Bell} tone="purple" />
        <SummaryTile label="Live now" value={liveCount} icon={Radio} tone="primary" />
        <SummaryTile label="Upcoming access" value={upcomingTickets.length} icon={Ticket} tone="orange" />
      </div>

      {isLoading ? (
        <DashboardSkeleton variant="list" count={4} />
      ) : (
        <div className="space-y-8">
          <section>
            <div className="mb-3 flex items-end justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-text">Livestream reminders</h2>
                <p className="mt-1 text-sm text-text-muted">
                  Streams you asked us to remind you about.
                </p>
              </div>
            </div>

            {remindersUnavailable ? (
              <ApiErrorState
                error={remindersQuery.error}
                resource="your livestream reminders"
                onRetry={retryReminders}
                retrying={remindersQuery.isFetching}
                compact
              />
            ) : reminders.length === 0 ? (
              <EmptyState
                title="No livestream reminders yet"
                description="Tap “Notify me” on any upcoming stream to save it here."
                icon={Bell}
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {reminders.map((reminder) => (
                  <ReminderCard
                    key={reminder.id}
                    reminder={reminder}
                    locale={locale}
                    removing={removeMutation.isPending && removeMutation.variables === reminder.streamId}
                    onRemove={() => removeMutation.mutate(reminder.streamId)}
                  />
                ))}
              </div>
            )}
          </section>

          <section>
            <div className="mb-3">
              <h2 className="text-base font-semibold text-text">Upcoming streams you have access to</h2>
              <p className="mt-1 text-sm text-text-muted">
                Your paid tickets appear here so you can jump in when the stream goes live.
              </p>
            </div>

            {ticketsUnavailable ? (
              <ApiErrorState
                error={ticketsQuery.error}
                resource="your upcoming streams"
                onRetry={retryTickets}
                retrying={ticketsQuery.isFetching}
                compact
              />
            ) : watchOnlyTickets.length === 0 ? (
              <EmptyState
                title="No upcoming streams"
                description="Buy access to a stream and it will show up here before it starts."
                icon={Ticket}
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {watchOnlyTickets.map((ticket) => (
                  <TicketCard key={ticket.id} ticket={ticket} locale={locale} />
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </section>
  );
}

function ReminderCard({
  reminder,
  locale,
  removing,
  onRemove,
}: {
  reminder: AudienceReminderRecord;
  locale: string;
  removing: boolean;
  onRemove: () => void;
}) {
  return (
    <article className="dashboard-card dashboard-hover group flex flex-col overflow-hidden">
      <div className="relative aspect-[16/9] overflow-hidden bg-background-elevated">
        {reminder.coverImageUrl ? (
          <img
            src={reminder.coverImageUrl}
            alt={reminder.title}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="grid h-full w-full place-items-center text-text-muted">
            <Radio className="h-8 w-8 opacity-40" />
          </div>
        )}
        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
          <span className={`h-1.5 w-1.5 rounded-full ${reminder.isLive ? "animate-pulse bg-white" : "bg-white/80"}`} />
          {countdownLabel(reminder)}
        </span>
        <button
          type="button"
          onClick={onRemove}
          disabled={removing}
          title="Remove reminder"
          aria-label="Remove reminder"
          className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-black/55 text-white backdrop-blur-sm transition hover:bg-black/75 disabled:opacity-60"
        >
          <BellOff className="h-4 w-4" />
        </button>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-1 text-sm font-semibold text-text">{reminder.title}</h3>
        <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-text-muted">
          <Clock3 className="h-3.5 w-3.5 text-primary" />
          {formatStart(reminder.startAt)}
        </p>
        {reminder.location ? (
          <p className="mt-1 line-clamp-1 text-xs text-text-muted">{reminder.location}</p>
        ) : null}
        <div className="mt-4 flex items-center gap-2 border-t border-border-subtle pt-3">
          <Link
            href={`/${locale}/browse/events/${reminder.eventId}/player`}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-xs font-bold text-white transition hover:bg-primary/90"
          >
            <Radio className="h-3.5 w-3.5" />
            {reminder.isLive ? "Watch live" : "Stream page"}
          </Link>
          <Link
            href={`/${locale}/browse/events/${reminder.eventId}`}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-background-card px-3 py-2 text-xs font-bold text-text-secondary transition hover:bg-background-elevated hover:text-text"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Details
          </Link>
        </div>
      </div>
    </article>
  );
}

function TicketCard({ ticket, locale }: { ticket: AudienceTicket; locale: string }) {
  return (
    <article className="dashboard-card dashboard-hover group flex flex-col overflow-hidden">
      <div className="relative aspect-[16/9] overflow-hidden bg-background-elevated">
        {ticket.coverImage ? (
          <img
            src={ticket.coverImage}
            alt={ticket.eventTitle}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="grid h-full w-full place-items-center text-text-muted">
            <Ticket className="h-8 w-8 opacity-40" />
          </div>
        )}
        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
          <span className="h-1.5 w-1.5 rounded-full bg-white/80" />
          {ticket.ticketStatus === "live_available" ? "Live now" : "Upcoming"}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-1 text-sm font-semibold text-text">{ticket.eventTitle}</h3>
        <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-text-muted">
          <CalendarDays className="h-3.5 w-3.5 text-primary" />
          {formatStart(ticketStart(ticket))}
        </p>
        {ticket.organizerName ? (
          <p className="mt-1 text-xs text-text-muted">{ticket.organizerName}</p>
        ) : null}
        <div className="mt-4 flex items-center gap-2 border-t border-border-subtle pt-3">
          <Link
            href={`/${locale}/browse/events/${ticket.eventId}/player`}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-xs font-bold text-white transition hover:bg-primary/90"
          >
            <Radio className="h-3.5 w-3.5" />
            {ticket.ticketStatus === "live_available" ? "Watch live" : "Open stream"}
          </Link>
          <Link
            href={`/${locale}/browse/events/${ticket.eventId}`}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-background-card px-3 py-2 text-xs font-bold text-text-secondary transition hover:bg-background-elevated hover:text-text"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Details
          </Link>
        </div>
      </div>
    </article>
  );
}

function SummaryTile({
  label,
  value,
  icon: Icon,
  tone,
}: {
  label: string;
  value: number;
  icon: typeof Bell;
  tone: "primary" | "purple" | "orange";
}) {
  const toneClass =
    tone === "purple"
      ? "text-murika-purple"
      : tone === "orange"
        ? "text-brand-orange"
        : "text-primary";

  return (
    <div className="dashboard-card dashboard-card-hover flex items-center justify-between gap-3 p-4">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-text-muted">{label}</p>
        <p className="mt-1.5 text-2xl font-semibold tracking-tight text-text">{value}</p>
      </div>
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-background-elevated">
        <Icon className={`h-5 w-5 ${toneClass}`} />
      </span>
    </div>
  );
}
