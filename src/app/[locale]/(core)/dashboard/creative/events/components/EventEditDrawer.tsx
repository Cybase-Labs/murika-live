"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  CalendarClock,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  Image as ImageIcon,
  Info,
  Loader2,
  MapPin,
  Save,
  Tag,
  X,
} from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  getAllEventTypes,
  getEventById,
  updateEvent,
  type CreateEventPayload,
  type EventFormat,
  type EventTicketMode,
  type EventVisibility,
} from "@/services/events";
import type { DashboardEvent } from "@/lib/dashboard/mock-events";

type EventEditDrawerProps = {
  event: DashboardEvent | null;
  onClose: () => void;
};

type SectionId = "overview" | "schedule" | "location" | "access" | "media";

type EventFormState = {
  title: string;
  description: string;
  status: string;
  typeId: string;
  startAt: string;
  endAt: string;
  format: EventFormat;
  location: string;
  onlineLink: string;
  externalRegistrationLink: string;
  ticketMode: EventTicketMode;
  streamPrice: string;
  capacity: string;
  visibility: EventVisibility;
  isLivestream: boolean;
  livestreamPlaybackPolicy: "public" | "signed";
  needsTechnicalSupport: boolean;
  replayEnabled: boolean;
  coverImageUrl: string;
  disciplines: string;
};

const SECTIONS: Array<{ id: SectionId; label: string; hint: string; icon: typeof Info }> = [
  { id: "overview", label: "Overview", hint: "Title, type, description", icon: Info },
  { id: "schedule", label: "Schedule", hint: "Start and end time", icon: CalendarClock },
  { id: "location", label: "Location", hint: "Format, venue, links", icon: MapPin },
  { id: "access", label: "Access & pricing", hint: "Tickets, visibility, stream", icon: CircleDollarSign },
  { id: "media", label: "Media", hint: "Cover image and replay", icon: ImageIcon },
];

const STEPS: Array<{ label: string; icon: typeof Info; sections: SectionId[] }> = [
  { label: "Overview", icon: Info, sections: ["overview"] },
  { label: "Schedule & location", icon: CalendarClock, sections: ["schedule", "location"] },
  { label: "Access & pricing", icon: CircleDollarSign, sections: ["access"] },
  { label: "Media", icon: ImageIcon, sections: ["media"] },
];

const inputClass =
  "w-full rounded-xl border border-border bg-background-card px-4 py-2.5 text-sm text-text outline-none transition placeholder:text-text-muted hover:border-text-muted/50 focus:border-primary/60 focus:ring-2 focus:ring-primary/20";
const areaClass =
  "w-full rounded-xl border border-border bg-background-card px-4 py-3 text-sm text-text outline-none transition placeholder:text-text-muted hover:border-text-muted/50 focus:border-primary/60 focus:ring-2 focus:ring-primary/20 resize-none overflow-hidden";
const labelClass =
  "mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-text-secondary";
const secondaryBtnClass =
  "inline-flex items-center justify-center gap-1.5 rounded-full border border-border bg-background-card px-4 py-2.5 text-sm font-semibold text-text transition hover:bg-background-elevated disabled:cursor-not-allowed disabled:opacity-40";
const primaryBtnClass =
  "inline-flex items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-white shadow-[0_10px_24px_-12px_rgba(247,24,73,0.65)] transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50";

function toDateTimeLocal(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function toIso(value: string) {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

function resolveTypeId(event: any): string {
  if (Array.isArray(event?.eventTypes) && event.eventTypes.length > 0) {
    const primary = event.eventTypes.find((item: any) => item?.isPrimary);
    const first = primary ?? event.eventTypes[0];
    return first?.type?.id || first?.typeId || "";
  }
  if (Array.isArray(event?.typeIds) && event.typeIds.length > 0) {
    return event.typeIds[0];
  }
  return event?.typeId || "";
}

function emptyForm(event: DashboardEvent): EventFormState {
  return {
    title: event.title || "",
    description: event.description || "",
    status: event.status === "draft" ? "DRAFT" : "PUBLISHED",
    typeId: "",
    startAt: event.date ? `${event.date}T${event.time || "00:00"}` : "",
    endAt: "",
    format: event.type === "in_person" ? "IN_PERSON" : event.type === "hybrid" ? "HYBRID" : "VIRTUAL",
    location: "",
    onlineLink: "",
    externalRegistrationLink: "",
    ticketMode: "FREE",
    streamPrice: "",
    capacity: "",
    visibility: "PUBLIC",
    isLivestream: Boolean(event.isLivestream),
    livestreamPlaybackPolicy: "public",
    needsTechnicalSupport: false,
    replayEnabled: Boolean(event.replayEnabled),
    coverImageUrl: event.coverImage || "",
    disciplines: "",
  };
}

function toForm(event: any): EventFormState {
  return {
    title: event?.title || "",
    description: event?.description || "",
    status: event?.status === "DRAFT" ? "DRAFT" : "PUBLISHED",
    typeId: resolveTypeId(event),
    startAt: toDateTimeLocal(event?.startAt),
    endAt: toDateTimeLocal(event?.endAt),
    format: (event?.format as EventFormat) || "VIRTUAL",
    location: event?.location || event?.address || "",
    onlineLink: event?.onlineLink || "",
    externalRegistrationLink: event?.externalRegistrationLink || "",
    ticketMode: (event?.ticketMode as EventTicketMode) || "FREE",
    streamPrice:
      event?.streamPrice === null || event?.streamPrice === undefined
        ? ""
        : String(event.streamPrice),
    capacity: event?.capacity === null || event?.capacity === undefined ? "" : String(event.capacity),
    visibility: (event?.visibility as EventVisibility) || "PUBLIC",
    isLivestream: Boolean(event?.isLivestream),
    livestreamPlaybackPolicy: event?.livestreamPlaybackPolicy === "signed" ? "signed" : "public",
    needsTechnicalSupport: Boolean(event?.needsTechnicalSupport),
    replayEnabled: Boolean(event?.replayEnabled),
    coverImageUrl: event?.coverImageUrl || "",
    disciplines: Array.isArray(event?.disciplines)
      ? event.disciplines
          .map((item: any) => (typeof item === "string" ? item : item?.name))
          .filter(Boolean)
          .join(", ")
      : "",
  };
}

export default function EventEditDrawer({ event, onClose }: EventEditDrawerProps) {
  const queryClient = useQueryClient();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<EventFormState | null>(() => (event ? emptyForm(event) : null));
  const [initial, setInitial] = useState<string>("");
  const descriptionRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (step !== 0) return;
    const textarea = descriptionRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 480)}px`;
    textarea.style.overflowY = textarea.scrollHeight > 480 ? "auto" : "hidden";
  }, [form?.description, step]);

  const { data: eventDetail, isLoading, isError, refetch } = useQuery({
    queryKey: ["creative-event-edit", event?.id],
    queryFn: () => getEventById(event!.id),
    enabled: Boolean(event?.id),
    retry: false,
    staleTime: 15_000,
  });

  const { data: eventTypes = [], isLoading: typesLoading } = useQuery({
    queryKey: ["event-types"],
    queryFn: getAllEventTypes,
    staleTime: 10 * 60_000,
    retry: false,
  });

  useEffect(() => {
    if (!eventDetail) return;
    const next = toForm(eventDetail);
    setForm(next);
    setInitial(JSON.stringify(next));
  }, [eventDetail]);

  useEffect(() => {
    if (!form || initial) return;
    setInitial(JSON.stringify(form));
  }, [form, initial]);

  const isDirty = useMemo(() => Boolean(form) && JSON.stringify(form) !== initial, [form, initial]);

  const updateMutation = useMutation({
    mutationFn: async (data: Partial<CreateEventPayload>) => {
      if (!event?.id) throw new Error("No event ID");
      return updateEvent(event.id, data);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["creative-event-list"] });
      await queryClient.invalidateQueries({ queryKey: ["creative-events"] });
      await queryClient.invalidateQueries({ queryKey: ["creative-event-livestream", event?.id] });
      await queryClient.invalidateQueries({ queryKey: ["creative-event-edit", event?.id] });
      toast.success("Event updated successfully");
      onClose();
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || error?.message || "Could not update event");
    },
  });

  if (!event || typeof document === "undefined") return null;

  const set = <K extends keyof EventFormState>(key: K, value: EventFormState[K]) => {
    setForm((current) => (current ? { ...current, [key]: value } : current));
  };

  const handleClose = () => {
    if (isDirty && !window.confirm("Discard your unsaved changes?")) return;
    onClose();
  };

  const handleSave = () => {
    if (!form) return;
    if (!form.title.trim()) {
      setStep(0);
      toast.error("Event title is required.");
      return;
    }
    const startAt = toIso(form.startAt);
    const endAt = toIso(form.endAt);
    if (startAt && endAt && new Date(endAt) < new Date(startAt)) {
      setStep(1);
      toast.error("End time must be after the start time.");
      return;
    }

    const payload: Partial<CreateEventPayload> = {
      title: form.title.trim(),
      description: form.description.trim(),
      status: form.status as CreateEventPayload["status"],
      typeIds: form.typeId ? [form.typeId] : [],
      startAt,
      endAt,
      format: form.format,
      location: form.location.trim() || undefined,
      onlineLink: form.onlineLink.trim() || undefined,
      externalRegistrationLink: form.externalRegistrationLink.trim() || undefined,
      ticketMode: form.ticketMode,
      streamPrice:
        form.ticketMode === "PAID" && form.streamPrice !== ""
          ? Number(form.streamPrice) || 0
          : undefined,
      capacity: form.capacity === "" ? 0 : Number(form.capacity) || 0,
      visibility: form.visibility,
      isLivestream: form.isLivestream,
      livestreamPlaybackPolicy: form.isLivestream ? form.livestreamPlaybackPolicy : undefined,
      needsTechnicalSupport: form.needsTechnicalSupport,
      replayEnabled: form.replayEnabled,
      coverImageUrl: form.coverImageUrl.trim() || undefined,
      disciplines: form.disciplines
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
    };

    updateMutation.mutate(payload);
  };

  const isLastStep = step === STEPS.length - 1;

  return createPortal(
    <div className="fixed inset-0 z-[90] flex justify-end bg-black/60">
      <button type="button" className="absolute inset-0 cursor-default" aria-label="Close drawer" onClick={handleClose} />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Edit event"
        className="drawer-panel-enter relative flex h-full w-full flex-col border-l border-border bg-background-card shadow-2xl sm:max-w-[720px] lg:max-w-[880px] xl:max-w-[960px]"
      >
        <header className="flex shrink-0 items-start justify-between gap-4 px-5 pb-4 pt-5 md:px-6">
          <div className="min-w-0">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.2em] text-primary">Edit event</p>
            <h2 className="mt-1.5 truncate text-xl font-semibold tracking-tight text-text">
              {form?.title || event.title}
            </h2>
            <p className="mt-1 text-xs text-text-muted">
              {isDirty ? "Unsaved changes" : "All fields are editable"}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-border bg-background-elevated text-text-muted transition hover:bg-background-card hover:text-text"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        {/* Wizard steps */}
        <nav
          aria-label="Event editor steps"
          className="flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-border-subtle px-3 py-2.5 sm:px-5"
        >
          {STEPS.map((item, index) => {
            const Icon = item.icon;
            const isActive = index === step;
            const isDone = index < step;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => setStep(index)}
                aria-current={isActive ? "step" : undefined}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-[12.5px] font-semibold transition ${
                  isActive
                    ? "border-primary/35 bg-primary/10 text-primary shadow-[0_4px_12px_-8px_rgba(247,24,73,0.6)]"
                    : "border-transparent text-text-secondary hover:bg-background-elevated hover:text-text"
                }`}
              >
                <span
                  className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10px] font-black ${
                    isActive
                      ? "bg-primary text-white"
                      : isDone
                        ? "bg-primary/15 text-primary"
                        : "bg-background-elevated text-text-muted"
                  }`}
                >
                  {isDone ? <Check className="h-3 w-3" /> : index + 1}
                </span>
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="min-h-0 flex-1 overflow-y-auto bg-dashboard-surface px-4 py-5 sm:px-6">
          {isLoading && !form ? (
            <div className="flex h-40 items-center justify-center text-sm text-text-muted">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading event details...
            </div>
          ) : isError && !form ? (
            <div className="rounded-2xl border border-border bg-background-card p-5 text-sm text-text-secondary">
              <p className="font-semibold text-text">Could not load this event.</p>
              <p className="mt-1">You can still edit the basic fields, or retry loading the full details.</p>
              <button
                type="button"
                onClick={() => void refetch()}
                className="mt-3 inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-xs font-semibold text-text transition hover:bg-background-elevated"
              >
                Retry
              </button>
            </div>
          ) : form ? (
            <div className="mx-auto max-w-3xl space-y-4">
              {step === 0 && (
              <SectionCard meta={SECTIONS[0]}>
                <Field label="Event title">
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => set("title", e.target.value)}
                    className={inputClass}
                    placeholder="Enter event title"
                  />
                </Field>
                <Field label="Description">
                  <textarea
                    ref={descriptionRef}
                    value={form.description}
                    onChange={(e) => {
                      set("description", e.target.value);
                      e.currentTarget.style.height = "auto";
                      e.currentTarget.style.height = `${Math.min(e.currentTarget.scrollHeight, 480)}px`;
                      e.currentTarget.style.overflowY =
                        e.currentTarget.scrollHeight > 480 ? "auto" : "hidden";
                    }}
                    rows={5}
                    className={areaClass}
                    placeholder="Describe what attendees can expect"
                  />
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Status">
                    <select
                      value={form.status}
                      onChange={(e) => set("status", e.target.value)}
                      className={inputClass}
                    >
                      <option value="DRAFT">Draft</option>
                      <option value="PUBLISHED">Published</option>
                    </select>
                  </Field>
                  <Field label="Event type">
                    <div className="relative">
                      <Tag className="pointer-events-none absolute left-4 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-muted" />
                      <select
                        value={form.typeId}
                        onChange={(e) => set("typeId", e.target.value)}
                        className={`${inputClass} pl-10`}
                      >
                        <option value="">{typesLoading ? "Loading types..." : "Select type"}</option>
                        {eventTypes.map((type) => (
                          <option key={type.id} value={type.id}>
                            {type.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </Field>
                </div>
                <Field label="Categories" hint="Comma separated — e.g. Music, Dance">
                  <input
                    type="text"
                    value={form.disciplines}
                    onChange={(e) => set("disciplines", e.target.value)}
                    className={inputClass}
                    placeholder="Music, Dance"
                  />
                </Field>
              </SectionCard>
              )}

              {step === 1 && (
              <>
              <SectionCard meta={SECTIONS[1]}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Starts">
                    <input
                      type="datetime-local"
                      value={form.startAt}
                      onChange={(e) => set("startAt", e.target.value)}
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Ends">
                    <input
                      type="datetime-local"
                      value={form.endAt}
                      onChange={(e) => set("endAt", e.target.value)}
                      className={inputClass}
                    />
                  </Field>
                </div>
                <p className="rounded-2xl border border-border-subtle bg-background-elevated px-4 py-3 text-xs leading-5 text-text-muted">
                  Times are shown in your local timezone and saved in UTC. Reminders are sent to
                  attendees before the start time.
                </p>
              </SectionCard>

              <SectionCard meta={SECTIONS[2]}>
                <Field label="Format">
                  <div className="grid gap-2 sm:grid-cols-3">
                    {(
                      [
                        ["IN_PERSON", "In person"],
                        ["VIRTUAL", "Virtual"],
                        ["HYBRID", "Hybrid"],
                      ] as Array<[EventFormat, string]>
                    ).map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => set("format", value)}
                        className={`rounded-full border px-4 py-2.5 text-sm font-semibold transition ${
                          form.format === value
                            ? "border-primary/50 bg-primary/10 text-primary"
                            : "border-border bg-background-card text-text-secondary hover:border-text-muted/50 hover:text-text"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </Field>
                {form.format !== "VIRTUAL" && (
                  <Field label="Venue / address">
                    <input
                      type="text"
                      value={form.location}
                      onChange={(e) => set("location", e.target.value)}
                      className={inputClass}
                      placeholder="e.g. Kigali Convention Centre, KG 123 St"
                    />
                  </Field>
                )}
                {form.format !== "IN_PERSON" && (
                  <Field label="Online link">
                    <input
                      type="url"
                      value={form.onlineLink}
                      onChange={(e) => set("onlineLink", e.target.value)}
                      className={inputClass}
                      placeholder="https://zoom.us/j/..."
                    />
                  </Field>
                )}
                <Field label="External registration link" hint="Optional — e.g. Eventbrite">
                  <input
                    type="url"
                    value={form.externalRegistrationLink}
                    onChange={(e) => set("externalRegistrationLink", e.target.value)}
                    className={inputClass}
                    placeholder="https://"
                  />
                </Field>
              </SectionCard>
              </>
              )}

              {step === 2 && (
              <SectionCard meta={SECTIONS[3]}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Ticket mode">
                    <select
                      value={form.ticketMode}
                      onChange={(e) => set("ticketMode", e.target.value as EventTicketMode)}
                      className={inputClass}
                    >
                      <option value="FREE">Free</option>
                      <option value="PAID">Paid</option>
                      <option value="INVITE_ONLY">Invite only</option>
                    </select>
                  </Field>
                  <Field label="Capacity">
                    <input
                      type="number"
                      min={0}
                      value={form.capacity}
                      onChange={(e) => set("capacity", e.target.value)}
                      className={inputClass}
                      placeholder="Unlimited"
                    />
                  </Field>
                </div>
                <Field label="Visibility">
                  <select
                    value={form.visibility}
                    onChange={(e) => set("visibility", e.target.value as EventVisibility)}
                    className={inputClass}
                  >
                    <option value="PUBLIC">Public</option>
                    <option value="MEMBERS_ONLY">Members only</option>
                    <option value="PRIVATE_LINK">Private link</option>
                  </select>
                </Field>
                <div className="space-y-3 rounded-2xl border border-border-subtle bg-background-elevated p-4">
                  <ToggleRow
                    title="Livestream"
                    description="Stream this event live through Murika."
                    checked={form.isLivestream}
                    onChange={(value) => set("isLivestream", value)}
                  />
                  {form.isLivestream && (
                    <>
                      <Field label="Playback policy">
                        <select
                          value={form.livestreamPlaybackPolicy}
                          onChange={(e) =>
                            set("livestreamPlaybackPolicy", e.target.value as "public" | "signed")
                          }
                          className={inputClass}
                        >
                          <option value="public">Public</option>
                          <option value="signed">Signed (paid access)</option>
                        </select>
                      </Field>
                      <div className="w-full md:w-[45%]">
                        <Field label="Livestream price (RWF)" hint="Used for paid watch access">
                          <input
                            type="number"
                            min={0}
                            value={form.streamPrice}
                            onChange={(e) => set("streamPrice", e.target.value)}
                            className={inputClass}
                            placeholder="0"
                          />
                        </Field>
                      </div>
                    </>
                  )}
                  <ToggleRow
                    title="Technical support"
                    description="Request help from the Murika team for this event."
                    checked={form.needsTechnicalSupport}
                    onChange={(value) => set("needsTechnicalSupport", value)}
                  />
                </div>
              </SectionCard>
              )}

              {step === 3 && (
              <SectionCard meta={SECTIONS[4]}>
                <Field label="Cover image URL">
                  <input
                    type="url"
                    value={form.coverImageUrl}
                    onChange={(e) => set("coverImageUrl", e.target.value)}
                    className={inputClass}
                    placeholder="https://"
                  />
                </Field>
                <div className="overflow-hidden rounded-2xl border border-border bg-background-card">
                  {form.coverImageUrl ? (
                    <img
                      src={form.coverImageUrl}
                      alt="Event cover preview"
                      className="aspect-[16/9] w-full object-cover"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                  ) : (
                    <div className="grid aspect-[16/9] place-items-center text-xs text-text-muted">
                      No cover image set
                    </div>
                  )}
                </div>
                <ToggleRow
                  title="Save replay"
                  description="Keep the recorded livestream available after it ends."
                  checked={form.replayEnabled}
                  onChange={(value) => set("replayEnabled", value)}
                />
              </SectionCard>
              )}
            </div>
          ) : null}
        </div>

        <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border-subtle bg-background-card px-4 py-3.5 sm:px-6">
          <button type="button" onClick={handleClose} className={secondaryBtnClass}>
            Cancel
          </button>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <span className="mr-1 hidden text-xs font-semibold text-text-muted sm:inline">
              Step {step + 1} of {STEPS.length}
            </span>
            <button
              type="button"
              onClick={() => setStep((current) => Math.max(0, current - 1))}
              disabled={step === 0}
              className={secondaryBtnClass}
            >
              <ChevronLeft className="h-4 w-4" />
              Back
            </button>
            {!isLastStep ? (
              <button
                type="button"
                onClick={() => setStep((current) => Math.min(STEPS.length - 1, current + 1))}
                className={secondaryBtnClass}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background-elevated px-4 py-2.5 text-sm font-semibold text-text-secondary">
                <Check className="h-4 w-4 text-emerald-500" />
                Ready
              </span>
            )}
            <button
              type="button"
              onClick={handleSave}
              disabled={updateMutation.isPending || !isDirty}
              className={primaryBtnClass}
            >
              {updateMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Save changes
                </>
              )}
            </button>
          </div>
        </footer>
      </aside>
    </div>,
    document.body,
  );
}

function SectionCard({
  meta,
  children,
}: {
  meta: { label: string; hint: string; icon: typeof Info };
  children: React.ReactNode;
}) {
  const Icon = meta.icon;
  return (
    <div
      role="group"
      aria-label={meta.label}
      className="rounded-2xl border border-border-subtle bg-background-card p-4 shadow-[0_10px_30px_-26px_rgba(16,24,40,0.45)] sm:p-5"
    >
      <div className="mb-4 flex items-center gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
          <Icon className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          {/* Plain text elements: the global heading rule uppercases h3/h4 outside the dashboard shell */}
          <p className="text-sm font-semibold tracking-tight text-text">{meta.label}</p>
          <p className="text-xs text-text-muted">{meta.hint}</p>
        </div>
      </div>
      <div className="space-y-4">{children}</div>
    </div>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className={labelClass}>{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-text-muted">{hint}</span>}
    </label>
  );
}

function ToggleRow({
  title,
  description,
  checked,
  onChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-text">{title}</p>
        <p className="mt-0.5 text-xs text-text-muted">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full border transition ${
          checked ? "border-primary bg-primary" : "border-border bg-border-subtle"
        }`}
      >
        <span
          className={`absolute top-0.5 h-4.5 w-4.5 rounded-full bg-white shadow transition-all ${
            checked ? "left-[22px]" : "left-0.5"
          }`}
        />
      </button>
    </div>
  );
}
