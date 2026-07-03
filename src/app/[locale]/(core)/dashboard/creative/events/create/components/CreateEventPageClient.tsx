"use client";

import { useMemo, useState } from "react";
import { useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { CheckCircle2, Save, Send } from "lucide-react";
import { ActionButton, PageHeader, StatusBadge } from "@/components/dashboard";
import BasicInfoSection from "./BasicInfoSection";
import EventFormatSection from "./EventFormatSection";
import LivestreamOptionsSection from "./LivestreamOptionsSection";
import LocationSection from "./LocationSection";
import PublishingSettingsSection from "./PublishingSettingsSection";
import ReplaySettingsSection from "./ReplaySettingsSection";
import TicketSetupSection from "./TicketSetupSection";
import {
  type CreateEventErrors,
  type CreateEventFormState,
  createEventPayload,
  defaultCreateEventState,
} from "./create-event-types";

function validateEvent(form: CreateEventFormState): CreateEventErrors {
  const errors: CreateEventErrors = {};
  const hasPhysical = form.format === "in_person" || form.format === "hybrid";
  const hasStreamAccess = form.format === "virtual" || form.format === "hybrid";

  if (!form.title.trim()) errors.title = "Event title is required.";
  if (!form.date) errors.date = "Event date is required.";
  if (!form.startTime) errors.startTime = "Start time is required.";
  if (!form.endTime) errors.endTime = "End time is required.";
  if (!form.format) errors.format = "Choose an event format.";
  if (hasPhysical && !form.location.venueName.trim()) {
    errors.venueName = "Venue is required for in-person and hybrid events.";
  }
  if (form.ticketing.isPaid && hasPhysical && !form.ticketing.physicalTicket.amount) {
    errors.physicalTicketAmount = "Physical ticket amount is required.";
  }
  if (form.ticketing.isPaid && hasStreamAccess && !form.ticketing.streamAccess.amount) {
    errors.streamAccessAmount = "Stream access amount is required.";
  }
  if (
    form.livestream.enabled &&
    form.livestream.accessType === "paid_stream_access" &&
    !form.livestream.streamAmount
  ) {
    errors.livestreamAmount = "Stream amount is required.";
  }
  if (form.replay.enabled && form.replay.availability === "paid_replay_access" && !form.replay.amount) {
    errors.replayAmount = "Replay amount is required.";
  }

  return errors;
}

export default function CreateEventPageClient() {
  const locale = useLocale();
  const router = useRouter();
  const [form, setForm] = useState<CreateEventFormState>(defaultCreateEventState);
  const [errors, setErrors] = useState<CreateEventErrors>({});
  const [created, setCreated] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const statusTone = form.publishing.status === "published" ? "green" : "yellow";
  const statusLabel = form.publishing.status === "published" ? "Published" : "Draft";

  const update = (patch: Partial<CreateEventFormState>) => {
    setForm((current) => ({ ...current, ...patch }));
  };

  const updateLocation = (patch: Partial<CreateEventFormState["location"]>) => {
    setForm((current) => ({
      ...current,
      location: { ...current.location, ...patch },
    }));
  };

  const updateTicketing = (patch: Partial<CreateEventFormState["ticketing"]>) => {
    setForm((current) => ({
      ...current,
      ticketing: { ...current.ticketing, ...patch },
    }));
  };

  const updateLivestream = (patch: Partial<CreateEventFormState["livestream"]>) => {
    setForm((current) => ({
      ...current,
      livestream: { ...current.livestream, ...patch },
    }));
  };

  const updateReplay = (patch: Partial<CreateEventFormState["replay"]>) => {
    setForm((current) => ({
      ...current,
      replay: { ...current.replay, ...patch },
    }));
  };

  const updatePublishing = (patch: Partial<CreateEventFormState["publishing"]>) => {
    setForm((current) => ({
      ...current,
      publishing: { ...current.publishing, ...patch },
    }));
  };

  const payload = useMemo(() => createEventPayload(form), [form]);

  const submitEvent = (status: "draft" | "published") => {
    const nextForm = {
      ...form,
      publishing: {
        ...form.publishing,
        status,
      },
    };
    const nextErrors = validateEvent(nextForm);
    setForm(nextForm);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      toast.error("Please fix the highlighted fields.");
      return;
    }

    setSubmitting(true);
    const nextPayload = createEventPayload(nextForm);
    console.log("Murika event payload", nextPayload);
    toast.success(status === "draft" ? "Draft saved successfully." : "Event published successfully.");
    setCreated(true);

    window.setTimeout(() => {
      router.push(`/${locale}/dashboard/creative/events`);
    }, 900);
  };

  return (
    <section>
      <PageHeader
        eyebrow="Creative"
        title="Create Event"
        description="Set up your event, ticketing, livestream access, and replay options."
        action={
          <div className="flex flex-col gap-3 sm:flex-row">
            <ActionButton
              type="button"
              variant="secondary"
              disabled={submitting}
              onClick={() => submitEvent("draft")}
            >
              <Save className="h-4 w-4" />
              Save Draft
            </ActionButton>
            <ActionButton
              type="button"
              disabled={submitting}
              onClick={() => submitEvent("published")}
            >
              <Send className="h-4 w-4" />
              Publish Event
            </ActionButton>
          </div>
        }
      />

      {created && (
        <div className="mb-5 flex items-center gap-3 rounded-3xl border border-emerald-400/20 bg-emerald-400/10 p-4 text-emerald-100">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <p className="text-sm font-semibold">Event created successfully.</p>
        </div>
      )}

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <StatusBadge label={statusLabel} tone={statusTone} />
        <StatusBadge label={form.format ? form.format.replace("_", "-") : "No format"} tone="gray" />
      </div>

      <form
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          submitEvent(form.publishing.status);
        }}
      >
        <BasicInfoSection form={form} errors={errors} update={update} />
        <EventFormatSection form={form} errors={errors} update={update} />
        <LocationSection form={form} errors={errors} updateLocation={updateLocation} />
        <TicketSetupSection form={form} errors={errors} updateTicketing={updateTicketing} />
        <LivestreamOptionsSection
          form={form}
          errors={errors}
          updateLivestream={updateLivestream}
        />
        <ReplaySettingsSection form={form} errors={errors} updateReplay={updateReplay} />
        <PublishingSettingsSection form={form} updatePublishing={updatePublishing} />

        <div className="sticky bottom-4 z-10 rounded-[24px] border border-white/10 bg-[#12121b]/95 p-3 shadow-2xl shadow-black/30 backdrop-blur-xl">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-zinc-400">
              {payload.title || "Untitled event"} · {statusLabel}
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <ActionButton
                type="button"
                variant="secondary"
                disabled={submitting}
                onClick={() => submitEvent("draft")}
              >
                <Save className="h-4 w-4" />
                Save Draft
              </ActionButton>
              <ActionButton
                type="button"
                disabled={submitting}
                onClick={() => submitEvent("published")}
              >
                <Send className="h-4 w-4" />
                Publish Event
              </ActionButton>
            </div>
          </div>
        </div>
      </form>
    </section>
  );
}
