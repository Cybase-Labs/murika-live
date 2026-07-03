"use client";

import Image from "next/image";
import Link from "next/link";
import { useLocale } from "next-intl";
import { CalendarDays, Eye, KeyRound, MapPin, Settings2, Users } from "lucide-react";
import { ProgressBar, StatusBadge } from "@/components/dashboard";
import {
  type DashboardEvent,
  type DashboardEventStatus,
  type DashboardPayoutStatus,
  formatEventStatus,
  formatEventType,
  formatPayoutStatus,
} from "@/lib/dashboard/mock-events";

type EventCardProps = {
  event: DashboardEvent;
  onCredentials: (event: DashboardEvent) => void;
};

const statusTone: Record<DashboardEventStatus, "green" | "yellow" | "blue" | "gray"> = {
  upcoming: "blue",
  live_ready: "green",
  draft: "yellow",
  completed: "gray",
};

const payoutTone: Record<DashboardPayoutStatus, "green" | "yellow" | "purple" | "red"> = {
  pending: "yellow",
  scheduled: "purple",
  paid: "green",
  on_hold: "red",
};

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-RW", {
    style: "currency",
    currency: "RWF",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatEventDate(date: string, time: string) {
  const eventDate = new Date(`${date}T${time}:00`);

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(eventDate);
}

export default function EventCard({ event, onCredentials }: EventCardProps) {
  const locale = useLocale();
  const soldTickets = event.physicalTicketsSold + event.streamAccessSold;

  return (
    <article className="overflow-hidden rounded-[28px] border border-white/10 bg-white/[0.045] shadow-2xl shadow-black/20">
      <div className="grid gap-0 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className="relative min-h-[220px] bg-zinc-900">
          <Image
            src={event.coverImage}
            alt={`${event.title} cover`}
            fill
            sizes="(min-width: 1024px) 320px, 100vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
          <div className="absolute left-4 top-4 flex flex-wrap gap-2">
            <StatusBadge label={formatEventStatus(event.status)} tone={statusTone[event.status]} />
            <StatusBadge label={formatEventType(event.type)} tone="gray" />
          </div>
        </div>

        <div className="min-w-0 p-5 md:p-6">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
            <div className="min-w-0">
              <h2 className="text-2xl font-bold text-white [letter-spacing:0!important] [text-transform:none!important]">
                {event.title}
              </h2>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-zinc-400">
                <span className="inline-flex items-center gap-2">
                  <CalendarDays className="h-4 w-4 text-primary" />
                  {formatEventDate(event.date, event.time)}
                </span>
                <span className="inline-flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-primary" />
                  {event.venue}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                href={`/${locale}/dashboard/creative/events/${event.id}`}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-sm font-bold text-zinc-950 transition hover:bg-zinc-200"
              >
                <Settings2 className="h-4 w-4 shrink-0" />
                Manage
              </Link>
              <button
                type="button"
                onClick={() => onCredentials(event)}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-white/[0.1]"
              >
                <KeyRound className="h-4 w-4 shrink-0" />
                Credentials
              </button>
              <Link
                href={`/${locale}/events/${event.slug}`}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-sm font-bold text-zinc-300 transition hover:bg-white/[0.08] hover:text-white"
              >
                <Eye className="h-4 w-4 shrink-0" />
                Preview Public Page
              </Link>
            </div>
          </div>

          <div className="mt-6">
            <ProgressBar value={soldTickets} max={event.ticketGoal} label="Ticket sales progress" />
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <div className="rounded-2xl bg-white/[0.04] p-4">
              <p className="text-xs font-semibold text-zinc-500">Attendees</p>
              <p className="mt-2 flex items-center gap-2 text-lg font-bold text-white">
                <Users className="h-4 w-4 text-primary" />
                {event.totalAttendees.toLocaleString()}
              </p>
            </div>
            <div className="rounded-2xl bg-white/[0.04] p-4">
              <p className="text-xs font-semibold text-zinc-500">Physical tickets</p>
              <p className="mt-2 text-lg font-bold text-white">
                {event.physicalTicketsSold.toLocaleString()}
              </p>
            </div>
            <div className="rounded-2xl bg-white/[0.04] p-4">
              <p className="text-xs font-semibold text-zinc-500">Stream access</p>
              <p className="mt-2 text-lg font-bold text-white">
                {event.streamAccessSold.toLocaleString()}
              </p>
            </div>
            <div className="rounded-2xl bg-white/[0.04] p-4">
              <p className="text-xs font-semibold text-zinc-500">Revenue</p>
              <p className="mt-2 text-lg font-bold text-white">{formatCurrency(event.revenue)}</p>
            </div>
            <div className="rounded-2xl bg-white/[0.04] p-4">
              <p className="text-xs font-semibold text-zinc-500">Replay / payout</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <StatusBadge label={event.replayEnabled ? "Replay On" : "Replay Off"} tone={event.replayEnabled ? "green" : "gray"} />
                <StatusBadge label={formatPayoutStatus(event.payoutStatus)} tone={payoutTone[event.payoutStatus]} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
