"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useLocale } from "next-intl";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  CalendarDays,
  Edit,
  EyeOff,
  Loader2,
  MoreVertical,
  Send,
} from "lucide-react";
import { updateEvent } from "@/services/events";
import { getApiErrorMessage } from "@/lib/api-error";
import { type DashboardEvent } from "@/lib/dashboard/mock-events";
import EventEditDrawer from "./EventEditDrawer";

type EventCardProps = {
  event: DashboardEvent;
  onCredentials: (event: DashboardEvent) => void;
};

function formatEventDate(date: string, time: string) {
  if (!date) return "Date not set";
  const eventDate = new Date(`${date}T${time || "00:00"}:00`);
  if (Number.isNaN(eventDate.getTime())) return "Date not set";

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(eventDate);
}

const statusLabel: Record<DashboardEvent["status"], string> = {
  upcoming: "Upcoming",
  live_ready: "Live ready",
  draft: "Draft",
  completed: "Completed",
};

const statusDot: Record<DashboardEvent["status"], string> = {
  upcoming: "bg-sky-400",
  live_ready: "bg-emerald-400",
  draft: "bg-amber-400",
  completed: "bg-text-muted",
};

const rawStatusLabel: Record<string, string> = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  CLOSED: "Closed",
  CANCELLED: "Cancelled",
  SUBMITTED: "Submitted",
  REJECTED: "Rejected",
};

export default function EventCard({ event, onCredentials }: EventCardProps) {
  const locale = useLocale();
  const queryClient = useQueryClient();
  const [editOpen, setEditOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const rawStatus = String(event.rawStatus || "").toUpperCase();
  const publishTarget: "PUBLISHED" | "DRAFT" | null =
    rawStatus === "DRAFT" || rawStatus === "CLOSED"
      ? "PUBLISHED"
      : rawStatus === "PUBLISHED"
        ? "DRAFT"
        : !rawStatus
          ? event.status === "draft"
            ? "PUBLISHED"
            : event.status === "upcoming"
              ? "DRAFT"
              : null
          : null;

  useEffect(() => {
    if (!menuOpen) return;
    const closeMenu = (clickEvent: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(clickEvent.target as Node)) {
        setMenuOpen(false);
      }
    };
    const closeOnEscape = (keyEvent: KeyboardEvent) => {
      if (keyEvent.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", closeMenu);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeMenu);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [menuOpen]);

  const statusMutation = useMutation({
    mutationFn: (status: "PUBLISHED" | "DRAFT") => updateEvent(event.id, { status }),
    onSuccess: async (_, status) => {
      setMenuOpen(false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["creative-event-list"] }),
        queryClient.invalidateQueries({ queryKey: ["creative-events"] }),
        queryClient.invalidateQueries({ queryKey: ["creative-event-edit", event.id] }),
        queryClient.invalidateQueries({ queryKey: ["creative-event-livestream", event.id] }),
        queryClient.invalidateQueries({ queryKey: ["myEvents"] }),
      ]);
      toast.success(status === "PUBLISHED" ? "Event published." : "Event unpublished.");
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "Could not update event status."));
    },
  });

  const handleStatusAction = () => {
    if (!publishTarget) return;
    if (publishTarget === "PUBLISHED") {
      const deadline = event.endAt || event.startAt;
      if (deadline && new Date(deadline).getTime() <= Date.now()) {
        toast.error("Update the event end time to the future before publishing it again.");
        return;
      }
    }
    statusMutation.mutate(publishTarget);
  };

  const badgeLabel = rawStatusLabel[rawStatus] || statusLabel[event.status];
  const eventDetailsHref = `/${locale}/dashboard/creative/events/${event.id}`;
  const artwork = (
    <>
      {event.coverImage ? (
        <img
          src={event.coverImage}
          alt={event.title}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
        />
      ) : (
        <div className="h-full w-full bg-[radial-gradient(circle_at_30%_20%,rgba(152,103,246,0.25),transparent_55%),linear-gradient(135deg,#1a1622,#0d0d14)]" />
      )}
      <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
        <span className={`h-1.5 w-1.5 rounded-full ${statusDot[event.status]}`} />
        {badgeLabel}
      </span>
    </>
  );

  return (
    <>
      <article className="dashboard-card dashboard-card-hover group relative flex flex-col overflow-hidden">
        {event.isLivestream ? (
          <button
            type="button"
            onClick={() => onCredentials(event)}
            aria-label={`Go live for ${event.title}`}
            className="relative block aspect-[16/9] overflow-hidden bg-background-elevated text-left"
          >
            {artwork}
          </button>
        ) : (
          <Link href={eventDetailsHref} className="relative block aspect-[16/9] overflow-hidden bg-background-elevated">
            {artwork}
          </Link>
        )}

        {publishTarget && (
          <div ref={menuRef} className="absolute right-3 top-3 z-20">
            <button
              type="button"
              aria-label="Event options"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
              className="grid h-8 w-8 place-items-center rounded-full bg-black/55 text-white backdrop-blur-sm transition hover:bg-black/75"
            >
              <MoreVertical className="h-4 w-4" />
            </button>
            {menuOpen && (
              <div className="absolute right-0 top-full mt-1 w-44 rounded-xl border border-border bg-background-card p-1.5 shadow-xl">
                <button
                  type="button"
                  disabled={statusMutation.isPending}
                  onClick={handleStatusAction}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold text-text transition hover:bg-background-elevated disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {statusMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  ) : publishTarget === "PUBLISHED" ? (
                    <Send className="h-4 w-4 text-primary" />
                  ) : (
                    <EyeOff className="h-4 w-4 text-text-muted" />
                  )}
                  {publishTarget === "PUBLISHED" ? "Publish event" : "Unpublish event"}
                </button>
              </div>
            )}
          </div>
        )}

        <div className="flex flex-1 flex-col p-4">
          {event.isLivestream ? (
            <button
              type="button"
              onClick={() => onCredentials(event)}
              className="line-clamp-1 text-left text-base font-semibold text-text hover:text-primary"
            >
              {event.title}
            </button>
          ) : (
            <h2 className="line-clamp-1 text-base font-semibold text-text">
              {event.title}
            </h2>
          )}
          {event.description ? (
            <p className="mt-1.5 line-clamp-2 text-sm leading-5 text-text-muted">
              {event.description}
            </p>
          ) : null}
          <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-text-muted">
            <CalendarDays className="h-3.5 w-3.5 text-primary" />
            {formatEventDate(event.date, event.time)}
            {event.venue ? <span className="text-text-muted">· {event.venue}</span> : null}
          </p>

          <div className="mt-4 flex items-center gap-2 border-t border-border-subtle pt-3">
            {event.isLivestream ? (
              <button
                type="button"
                onClick={() => onCredentials(event)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-xs font-bold text-white transition hover:bg-primary/90"
              >
                Go Live
              </button>
            ) : (
              <Link
                href={eventDetailsHref}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-xs font-bold text-white transition hover:bg-primary/90"
              >
                Manage
              </Link>
            )}
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-background-elevated px-3 py-2 text-xs font-bold text-text-secondary transition hover:bg-border-subtle hover:text-text"
            >
              <Edit className="h-4 w-4" />
              Edit
            </button>
          </div>
        </div>
      </article>

      {editOpen && (
        <EventEditDrawer event={event} onClose={() => setEditOpen(false)} />
      )}
    </>
  );
}
