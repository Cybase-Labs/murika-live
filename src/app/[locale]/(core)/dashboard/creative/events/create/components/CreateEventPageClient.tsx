"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Save, Send } from "lucide-react";
import { ActionButton, PageHeader, StatusBadge } from "@/components/dashboard";
import { createEvent, type CreateEventPayload } from "@/services/events";
import { getCurrentUserProfile } from "@/services/profile";
import Loading from "@/components/Loading";
import { API_BASE_URL } from "@/config/api";
import { getApiErrorMessage, isMissingProfileError } from "@/lib/api-error";
import BasicInfoSection from "./BasicInfoSection";
import EventMediaSection from "./EventMediaSection";
import StreamCredentialsModal from "../../components/StreamCredentialsModal";
import {
  type CreateEventErrors,
  type CreateEventFormState,
  type StreamSource,
  createEventPayload,
  defaultCreateEventState,
} from "./create-event-types";

const EVENT_CREATE_DRAFT_KEY = "murika:event-create-draft";
const APPLY_JOB_REDIRECT_KEY = "applyJobRedirect";
const DEFAULT_EVENT_DURATION_MS = 2 * 60 * 60 * 1000;

function readStoredEventDraft(): CreateEventFormState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(EVENT_CREATE_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") {
      return {
        ...defaultCreateEventState,
        ...parsed,
        eventTypeIds: Array.isArray(parsed.eventTypeIds)
          ? parsed.eventTypeIds
          : parsed.eventTypeId
            ? [parsed.eventTypeId]
            : [],
        livestream: {
          ...defaultCreateEventState.livestream,
          ...parsed.livestream,
        },
      };
    }
  } catch {
    // ignore malformed drafts
  }
  return null;
}

function extractCoverFileId(coverImage?: string) {
  if (!coverImage) return "";
  const match = coverImage.match(/\/api\/files\/stream\/id\/([^/?#]+)/);
  return match?.[1] ?? "";
}

function validateEvent(form: CreateEventFormState): CreateEventErrors {
  const errors: CreateEventErrors = {};

  if (!form.title.trim()) errors.title = "Event title is required.";
  if (!form.date) errors.date = "Event date is required.";
  if (!form.startTime) errors.startTime = "Start time is required.";
  if (!form.format) errors.format = "Choose an event format.";
  if (
    form.livestream.accessType === "paid_stream_access" &&
    !form.livestream.streamAmount
  ) {
    errors.livestreamAmount = "Stream amount is required.";
  }
  if (form.date && form.startTime) {
    const start = new Date(`${form.date}T${form.startTime}`);
    if (Number.isNaN(start.getTime())) errors.startTime = "Enter a valid start time.";
  }
  return errors;
}

export default function CreateEventPageClient() {
  const locale = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<CreateEventFormState>(
    () => readStoredEventDraft() ?? defaultCreateEventState
  );
  const [errors, setErrors] = useState<CreateEventErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [credentialsEvent, setCredentialsEvent] = useState<{
    id: string;
    title: string;
    source: StreamSource;
  } | null>(null);
  const [profileChecked, setProfileChecked] = useState(false);
  const formRef = useRef(form);
  formRef.current = form;

  const stashDraftAndRedirect = (draft: CreateEventFormState) => {
    try {
      sessionStorage.setItem(EVENT_CREATE_DRAFT_KEY, JSON.stringify(draft));
      localStorage.setItem(
        APPLY_JOB_REDIRECT_KEY,
        `${window.location.pathname}${window.location.search}`
      );
    } catch {
      // storage may be unavailable; still redirect
    }
    router.push(`/${locale}/complete-profile`);
  };

  useEffect(() => {
    let cancelled = false;

    const checkProfile = async () => {
      try {
        await getCurrentUserProfile();
      } catch (error) {
        if (cancelled) return;
        if (isMissingProfileError(error)) {
          stashDraftAndRedirect(formRef.current);
          return;
        }
      } finally {
        if (!cancelled) setProfileChecked(true);
      }
    };

    void checkProfile();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale, router]);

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

  const updatePublishing = (patch: Partial<CreateEventFormState["publishing"]>) => {
    setForm((current) => ({
      ...current,
      publishing: { ...current.publishing, ...patch },
    }));
  };

  const payload = useMemo(() => createEventPayload(form), [form]);

  const submitEvent = async (status: "draft" | "published") => {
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
    try {
      const nextPayload = createEventPayload(nextForm);
      const startAt = new Date(`${nextPayload.date}T${nextPayload.startTime}`);
      const endAt = new Date(startAt.getTime() + DEFAULT_EVENT_DURATION_MS);
      const ticketOptions = [
        ...(nextForm.ticketing.isPaid && nextForm.ticketing.physicalTicket.enabled
          ? [{
              name: nextForm.ticketing.physicalTicket.name,
              price: nextForm.ticketing.physicalTicket.amount || "0",
              currency: nextForm.ticketing.currency,
              seatsLimit: Number(nextForm.ticketing.physicalTicket.quantity) || 0,
            }]
          : []),
        ...(nextForm.ticketing.isPaid &&
        nextForm.ticketing.streamAccess.enabled &&
        nextForm.livestream.accessType === "paid_stream_access"
          ? [{
              name: "Livestream Access",
              price: nextForm.ticketing.streamAccess.amount || nextForm.livestream.streamAmount || "0",
              currency: nextForm.ticketing.currency,
              seatsLimit: Number(nextForm.ticketing.streamAccess.limit) || 0,
            }]
          : []),
      ];
      const apiPayload: CreateEventPayload = {
        title: nextPayload.title,
        description: [nextPayload.shortDescription, nextPayload.description]
          .filter(Boolean)
          .join("\n\n"),
        startAt: startAt.toISOString(),
        endAt: endAt.toISOString(),
        format:
          nextPayload.format === "in_person"
            ? "IN_PERSON"
            : nextPayload.format === "hybrid"
              ? "HYBRID"
              : "VIRTUAL",
        typeIds: nextPayload.typeIds ?? [],
        location:
          nextPayload.format === "virtual"
            ? undefined
            : [
                nextPayload.location.venueName,
                nextPayload.location.address,
                nextPayload.location.city,
              ]
                .filter(Boolean)
                .join(", "),
        isLivestream: nextForm.livestream.enabled,
        livestreamPlaybackPolicy: ticketOptions.some((option) => option.name === "Livestream Access")
          ? "signed"
          : "public",
        coverImageFileId: extractCoverFileId(nextPayload.coverImage) || undefined,
        coverImageUrl: nextPayload.coverImage
          ? `${API_BASE_URL}/v1/files/stream/id/${extractCoverFileId(nextPayload.coverImage)}`
          : undefined,
        capacity:
          Number(nextForm.location.capacity) ||
          Number(nextForm.ticketing.streamAccess.limit) ||
          0,
        ticketMode: ticketOptions.length > 0 ? "PAID" : "FREE",
        ticketOptions,
        streamPrice: ticketOptions.some((option) => option.name === "Livestream Access")
          ? Number(ticketOptions.find((option) => option.name === "Livestream Access")?.price) || 0
          : undefined,
        visibility:
          nextForm.publishing.visibility === "public"
            ? "PUBLIC"
            : nextForm.publishing.visibility === "unlisted"
              ? "PRIVATE_LINK"
              : "MEMBERS_ONLY",
        disciplines: nextPayload.category ? [nextPayload.category] : [],
        status: status === "published" ? "PUBLISHED" : "DRAFT",
      };

      const createdEvent = await createEvent(apiPayload);
      if (!createdEvent.id) throw new Error("The event was created without an event ID.");
      sessionStorage.removeItem(EVENT_CREATE_DRAFT_KEY);
      await queryClient.invalidateQueries({ queryKey: ["creative-events"] });
      toast.success(status === "draft" ? "Draft saved successfully." : "Event published successfully.");
      if (apiPayload.isLivestream) {
        setCredentialsEvent({
          id: createdEvent.id,
          title: createdEvent.title,
          source: nextForm.livestream.source,
        });
      } else {
        router.push(`/${locale}/dashboard/creative/events`);
      }
    } catch (error) {
      if (isMissingProfileError(error)) {
        stashDraftAndRedirect(nextForm);
        return;
      }
      toast.error(getApiErrorMessage(error, "Could not create the event. Please try again."));
    } finally {
      setSubmitting(false);
    }
  };

  if (!profileChecked) {
    return <Loading message="Checking your profile..." />;
  }

  return (
    <section>
      <PageHeader
        eyebrow="Creative"
        title="Create Livestream"
        description="Set up your livestream details, access, cover image, and publishing options."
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
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px] 2xl:grid-cols-[minmax(0,1fr)_420px]">
          <BasicInfoSection
            form={form}
            errors={errors}
            update={update}
            updateLivestream={updateLivestream}
          />
          <EventMediaSection
            form={form}
            update={update}
            updatePublishing={updatePublishing}
          />
        </div>

        <div className="dashboard-card sticky bottom-4 z-10 p-3 backdrop-blur-xl">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-text-muted">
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
      <StreamCredentialsModal
        event={credentialsEvent}
        initialSource={credentialsEvent?.source ?? "app"}
        onClose={() => {
          setCredentialsEvent(null);
          router.push(`/${locale}/dashboard/creative/events`);
        }}
      />
    </section>
  );
}
