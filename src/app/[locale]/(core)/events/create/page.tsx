"use client";

import { FormEvent, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCheck,
  CheckCircle2,
  DollarSign,
  Loader2,
  Plus,
  Search,
  Ticket,
  Trash2,
  UploadCloud,
  Video,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { withAuth } from "@/hoc/withAuth";
import {
  API_BASE_URL,
  createEvent,
  getAllEventTypes,
  type CreateEventPayload,
  type EventFormat,
  type EventTicketMode,
  type EventVisibility,
  type TicketOption,
} from "@/services/events";
import { uploadFile } from "@/services/resource-categories";

type TicketOptionForm = {
  name: string;
  price: string;
  currency: string;
  seatsLimit: string;
  earlyBirdEndAt: string;
};

type EventTypeOption = {
  id: string;
  name?: string;
  slug?: string;
};

const DEFAULT_TICKET: TicketOptionForm = {
  name: "",
  price: "",
  currency: "RWF",
  seatsLimit: "",
  earlyBirdEndAt: "",
};

function cleanText(value: string) {
  return value.trim();
}

function toIsoDateTime(value: string) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toISOString();
}

function normalizeEventTypesResponse(response: any) {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.data)) return response.data.data;
  if (Array.isArray(response?.items)) return response.items;
  return [];
}

function EventTypesPicker({
  eventTypeSearch,
  setEventTypeSearch,
  filteredEventTypes,
  selectedEventTypes,
  selectedTypeIds,
  isLoadingEventTypes,
  toggleEventType,
}: {
  eventTypeSearch: string;
  setEventTypeSearch: (value: string) => void;
  filteredEventTypes: EventTypeOption[];
  selectedEventTypes: EventTypeOption[];
  selectedTypeIds: string[];
  isLoadingEventTypes: boolean;
  toggleEventType: (typeId: string) => void;
}) {
  return (
    <section className="rounded-[2rem] border border-[#EAECF0] bg-white p-6 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.24em] text-[#f71849]">
            Event types
          </p>
          <p className="mt-2 text-sm font-semibold leading-6 text-[#606060]">
            Search and select the type tags that best describe this event.
          </p>
        </div>

        {selectedTypeIds.length > 0 ? (
          <span className="shrink-0 rounded-full bg-[#f71849]/10 px-3 py-1 text-xs font-black text-[#f71849]">
            {selectedTypeIds.length}
          </span>
        ) : null}
      </div>

      <div className="mt-5 rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] p-3">
        <div className="flex items-center gap-2 rounded-xl bg-white px-3 py-3 ring-1 ring-transparent transition focus-within:ring-[#f71849]/25">
          <Search className="h-4 w-4 shrink-0 text-[#606060]" />
          <input
            value={eventTypeSearch}
            onChange={(event) => setEventTypeSearch(event.target.value)}
            placeholder="Search event types"
            className="w-full bg-transparent text-sm font-bold text-[#3B424E] outline-none placeholder:text-[#9CA3AF]"
          />
        </div>

        <div className="mt-3 flex max-h-52 flex-wrap gap-2 overflow-y-auto pr-1">
          {isLoadingEventTypes ? (
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-black text-[#606060]">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Loading event types...
            </span>
          ) : filteredEventTypes.length > 0 ? (
            filteredEventTypes.map((type) => {
              const isSelected = selectedTypeIds.includes(type.id);

              return (
                <button
                  key={type.id}
                  type="button"
                  onClick={() => toggleEventType(type.id)}
                  className={`rounded-full px-4 py-2 text-xs font-black transition ${isSelected
                    ? "bg-[#f71849] text-white shadow-lg shadow-[#f71849]/20"
                    : "bg-white text-[#3B424E] hover:bg-[#EAECF0]"
                    }`}
                >
                  {type.name || type.slug || "Untitled"}
                </button>
              );
            })
          ) : (
            <span className="rounded-full bg-white px-4 py-2 text-xs font-black text-[#606060]">
              No event types found
            </span>
          )}
        </div>
      </div>

      {selectedEventTypes.length > 0 ? (
        <div className="mt-4">
          <p className="mb-2 text-xs font-black uppercase tracking-[0.16em] text-[#606060]">
            Selected
          </p>

          <div className="flex flex-wrap gap-2">
            {selectedEventTypes.map((type) => (
              <span
                key={type.id}
                className="inline-flex items-center gap-2 rounded-full bg-[#f71849]/10 px-3 py-1.5 text-xs font-black text-[#f71849]"
              >
                {type.name || type.slug || "Untitled"}
                <button
                  type="button"
                  onClick={() => toggleEventType(type.id)}
                  className="rounded-full p-0.5 transition hover:bg-[#f71849]/10"
                  aria-label={`Remove ${type.name || "event type"}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}

function CreateEventPage() {
  const router = useRouter();
  const locale = useLocale();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [eventTypeSearch, setEventTypeSearch] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedImageUrl, setUploadedImageUrl] = useState("");
  const [successEventId, setSuccessEventId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    startAt: "",
    endAt: "",
    format: "IN_PERSON" as EventFormat,
    typeIds: [] as string[],
    location: "",
    onlineLink: "",
    externalRegistrationLink: "",
    coverImageFileId: "",
    coverImageUrl: "",
    capacity: "50",
    ticketMode: "FREE" as EventTicketMode,
    ticketOptions: [] as TicketOptionForm[],
    visibility: "PUBLIC" as EventVisibility,
    disciplinesInput: "",
    isLivestream: false,
    needsTechnicalSupport: false,
    streamPrice: "",
  });

  const { data: eventTypesResponse = [], isLoading: isLoadingEventTypes } = useQuery({
    queryKey: ["eventTypes"],
    queryFn: getAllEventTypes,
  });

  const eventTypes = useMemo(
    () => normalizeEventTypesResponse(eventTypesResponse),
    [eventTypesResponse],
  );

  const filteredEventTypes = useMemo(() => {
    const list = Array.isArray(eventTypes) ? eventTypes : [];
    const search = eventTypeSearch.trim().toLowerCase();

    if (!search) return list;

    return list.filter((type: any) =>
      String(type?.name || type?.slug || "").toLowerCase().includes(search),
    );
  }, [eventTypes, eventTypeSearch]);

  const selectedEventTypes = useMemo(() => {
    const list = Array.isArray(eventTypes) ? eventTypes : [];

    return list.filter((type: any) => formData.typeIds.includes(type.id));
  }, [eventTypes, formData.typeIds]);

  const createMutation = useMutation({
    mutationFn: createEvent,
    onSuccess: (event: any) => {
      queryClient.invalidateQueries({ queryKey: ["events"] });
      queryClient.invalidateQueries({ queryKey: ["livestreams"] });

      toast.success("Event created successfully.");
      setSuccessEventId(event?.id || event?.data?.id || null);
    },
    onError: (error: any) => {
      toast.error(
        error?.response?.data?.message ||
        error?.message ||
        "Failed to create event.",
      );
    },
  });

  const updateField = <K extends keyof typeof formData>(
    key: K,
    value: (typeof formData)[K],
  ) => {
    setFormData((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const toggleEventType = (typeId: string) => {
    setFormData((prev) => ({
      ...prev,
      typeIds: prev.typeIds.includes(typeId)
        ? prev.typeIds.filter((id) => id !== typeId)
        : [...prev.typeIds, typeId],
    }));
  };

  const addTicketOption = () => {
    setFormData((prev) => ({
      ...prev,
      ticketOptions: [...prev.ticketOptions, { ...DEFAULT_TICKET }],
    }));
  };

  const removeTicketOption = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      ticketOptions: prev.ticketOptions.filter(
        (_, itemIndex) => itemIndex !== index,
      ),
    }));
  };

  const updateTicketOption = (
    index: number,
    field: keyof TicketOptionForm,
    value: string,
  ) => {
    setFormData((prev) => ({
      ...prev,
      ticketOptions: prev.ticketOptions.map((ticket, itemIndex) =>
        itemIndex === index ? { ...ticket, [field]: value } : ticket,
      ),
    }));
  };

  const uploadCoverImage = async (file: File) => {
    if (!file) return;

    setIsUploading(true);

    try {
      const response = await uploadFile(file);

      const fileId = response?.id;
      const fileUrl = response?.url;

      setFormData((prev) => ({
        ...prev,
        coverImageFileId: fileId,
        coverImageUrl: fileUrl,
      }));

      setUploadedImageUrl(
        fileId ? `${API_BASE_URL}/v1/files/stream/id/${fileId}` : fileUrl || "",
      );

      toast.success("Cover image uploaded.");
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message ||
        error?.message ||
        "Failed to upload cover image.",
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileSelect = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];

    if (!file) return;

    await uploadCoverImage(file);
  };

  const validateForm = () => {
    if (!formData.title.trim()) {
      toast.error("Please add an event title.");
      return false;
    }

    if (!formData.description.trim()) {
      toast.error("Please add an event description.");
      return false;
    }

    if (!formData.startAt || !formData.endAt) {
      toast.error("Please add start and end date.");
      return false;
    }

    if (new Date(formData.endAt) <= new Date(formData.startAt)) {
      toast.error("End time must be after start time.");
      return false;
    }

    if (formData.format !== "IN_PERSON" && !formData.onlineLink.trim()) {
      toast.error("Please add the online link for virtual/hybrid events.");
      return false;
    }

    if (formData.isLivestream) {
      const streamPrice = Number(formData.streamPrice || 0);

      if (Number.isNaN(streamPrice) || streamPrice < 0) {
        toast.error("Livestream watch amount must be 0 or more.");
        return false;
      }
    }

    if (formData.ticketMode === "PAID") {
      if (formData.ticketOptions.length === 0) {
        toast.error("Please add at least one ticket option.");
        return false;
      }

      for (const ticket of formData.ticketOptions) {
        if (!ticket.name.trim()) {
          toast.error("Every ticket option needs a name.");
          return false;
        }

        if (Number(ticket.price || 0) <= 0) {
          toast.error("Paid ticket price must be above 0.");
          return false;
        }
      }
    }

    return true;
  };

  const buildPayload = (): CreateEventPayload & {
    playbackPolicy?: "signed";
    livestreamPlaybackPolicy?: "signed";
    playback_policy?: "signed";
  } => {
    const streamPrice = Number(formData.streamPrice || 0);
    const selectedEventTypeDisciplines = selectedEventTypes
      .map((type: any) => String(type?.name || "").trim())
      .filter(Boolean);
    const typedDisciplines = formData.disciplinesInput
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    const disciplines = Array.from(
      new Set([...selectedEventTypeDisciplines, ...typedDisciplines]),
    );

    const regularTicketOptions: TicketOption[] =
      formData.ticketMode === "PAID"
        ? formData.ticketOptions.map((ticket) => ({
          name: cleanText(ticket.name),
          price: String(Number(ticket.price || 0)),
          currency: ticket.currency || "RWF",
          seatsLimit: Number(ticket.seatsLimit || 0),
          earlyBirdEndAt: ticket.earlyBirdEndAt
            ? toIsoDateTime(ticket.earlyBirdEndAt)
            : undefined,
        }))
        : [];

    return {
      title: cleanText(formData.title),
      description: cleanText(formData.description),
      startAt: toIsoDateTime(formData.startAt),
      endAt: toIsoDateTime(formData.endAt),
      format: formData.format,
      typeIds: formData.typeIds,
      location:
        formData.format !== "VIRTUAL" ? cleanText(formData.location) : "",
      onlineLink:
        formData.format !== "IN_PERSON" ? cleanText(formData.onlineLink) : "",
      externalRegistrationLink: cleanText(formData.externalRegistrationLink),
      isLivestream: formData.isLivestream,
      playbackPolicy: formData.isLivestream ? "signed" : undefined,
      livestreamPlaybackPolicy: formData.isLivestream ? "signed" : undefined,
      playback_policy: formData.isLivestream ? "signed" : undefined,
      needsTechnicalSupport: formData.isLivestream
        ? formData.needsTechnicalSupport
        : false,
      coverImageFileId: formData.coverImageFileId || undefined,
      coverImageUrl: formData.coverImageUrl || undefined,
      capacity: Number(formData.capacity || 0),
      ticketMode: formData.ticketMode,
      ticketOptions: regularTicketOptions,
      visibility: formData.visibility,
      disciplines,
      speakers: [],
      agenda: [],
      streamPrice: formData.isLivestream ? streamPrice : undefined,
    };
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!validateForm()) return;

    createMutation.mutate(buildPayload());
  };

  if (successEventId) {
    return (
      <main className="min-h-screen bg-[#F9FAFB] px-4 py-10 text-[#3B424E]">
        <section className="mx-auto flex min-h-[70vh] max-w-3xl items-center justify-center">
          <div className="w-full rounded-[2rem] border border-[#EAECF0] bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#aee50b]/20 text-[#3B424E]">
              <CheckCircle2 className="h-10 w-10 text-[#3B424E]" />
            </div>

            <p className="mt-6 text-sm font-black uppercase tracking-[0.25em] text-[#f71849]">
              Event created
            </p>

            <h1 className="mt-3 text-4xl font-black uppercase tracking-tight text-[#3B424E]">
              Your event draft is ready
            </h1>

            <p className="mx-auto mt-4 max-w-xl text-base font-semibold leading-7 text-[#606060]">
              You can now review the event, publish it, or manage the livestream
              settings from your profile.
            </p>

            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => router.push(`/${locale}/profile`)}
                className="rounded-full bg-[#f71849] px-6 py-3 text-sm font-black text-white shadow-lg shadow-[#f71849]/20 transition hover:bg-[#de1642]"
              >
                Go to profile
              </button>

              <button
                type="button"
                onClick={() => router.push(`/${locale}/browse`)}
                className="rounded-full border border-[#EAECF0] bg-white px-6 py-3 text-sm font-black text-[#3B424E] transition hover:bg-[#F9FAFB]"
              >
                View browse page
              </button>
            </div>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F9FAFB] text-[#3B424E] px-4 py-8 md:px-8">
      <form
        onSubmit={handleSubmit}
        className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-[1fr_380px]"
      >
        <div className="space-y-6">
          <section className="rounded-[2rem] border border-[#EAECF0] bg-white p-6 shadow-sm">
            <p className="text-xs font-black uppercase tracking-[0.24em] text-[#f71849]">
              Basic information
            </p>

            <h1 className="mt-2 text-4xl uppercase tracking-tight text-[#3B424E]">
              Create new event
            </h1>

            <div className="mt-6 grid gap-4">
              <label className="block">
                <span className="text-sm font-black text-[#3B424E]">
                  Event title
                </span>
                <input
                  value={formData.title}
                  onChange={(event) => updateField("title", event.target.value)}
                  placeholder="Design Thinking Workshop"
                  className="mt-2 w-full rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] px-4 py-4 text-sm outline-none transition focus:border-[#f71849] focus:bg-white"
                />
              </label>

              <label className="block">
                <span className="text-sm font-black text-[#3B424E]">
                  Description
                </span>
                <textarea
                  value={formData.description}
                  onChange={(event) =>
                    updateField("description", event.target.value)
                  }
                  placeholder="Tell people what this event is about..."
                  rows={5}
                  className="mt-2 w-full rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] px-4 py-4 text-sm outline-none transition focus:border-[#f71849] focus:bg-white"
                />
              </label>

              <div className="grid gap-4 md:grid-cols-2">
                <label className="block">
                  <span className="text-sm font-black text-[#3B424E]">
                    Start date
                  </span>
                  <input
                    type="datetime-local"
                    value={formData.startAt}
                    onChange={(event) =>
                      updateField("startAt", event.target.value)
                    }
                    className="mt-2 w-full rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] px-4 py-4 text-sm outline-none transition focus:border-[#f71849] focus:bg-white"
                  />
                </label>

                <label className="block">
                  <span className="text-sm font-black text-[#3B424E]">
                    End date
                  </span>
                  <input
                    type="datetime-local"
                    value={formData.endAt}
                    onChange={(event) =>
                      updateField("endAt", event.target.value)
                    }
                    className="mt-2 w-full rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] px-4 py-4 text-sm outline-none transition focus:border-[#f71849] focus:bg-white"
                  />
                </label>
              </div>
            </div>
          </section>

          <section className="rounded-[2rem] border border-[#EAECF0] bg-white p-6 shadow-sm">
            <p className="text-xs font-black uppercase tracking-[0.24em] text-[#f71849]">
              Type and location
            </p>

            <h2 className="mt-2 text-2xl font-black uppercase">Event setup</h2>

            <div className="mt-6 grid gap-4">
              <div>
                <span className="text-sm font-black text-[#3B424E]">
                  Event format
                </span>

                <div className="mt-2 grid gap-3 sm:grid-cols-3">
                  {(["IN_PERSON", "VIRTUAL", "HYBRID"] as EventFormat[]).map(
                    (format) => (
                      <button
                        key={format}
                        type="button"
                        onClick={() => updateField("format", format)}
                        className={`rounded-2xl border px-4 py-4 text-sm font-black transition ${formData.format === format
                          ? "border-[#f71849] bg-[#f71849] text-white shadow-lg shadow-[#f71849]/20"
                          : "border-[#EAECF0] bg-[#F9FAFB] text-[#3B424E] hover:bg-white"
                          }`}
                      >
                        {format.replace("_", " ")}
                      </button>
                    ),
                  )}
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {formData.format !== "VIRTUAL" ? (
                  <label className="block">
                    <span className="text-sm font-black text-[#3B424E]">
                      Location
                    </span>
                    <input
                      value={formData.location}
                      onChange={(event) =>
                        updateField("location", event.target.value)
                      }
                      placeholder="Kigali Convention Centre, KG 2 Roundabout"
                      className="mt-2 w-full rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] px-4 py-4 text-sm outline-none transition focus:border-[#f71849] focus:bg-white"
                    />
                  </label>
                ) : null}

                {formData.format !== "IN_PERSON" ? (
                  <label className="block">
                    <span className="text-sm font-black text-[#3B424E]">
                      Online link
                    </span>
                    <input
                      value={formData.onlineLink}
                      onChange={(event) =>
                        updateField("onlineLink", event.target.value)
                      }
                      placeholder="https://zoom.us/j/..."
                      className="mt-2 w-full rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] px-4 py-4 text-sm outline-none transition focus:border-[#f71849] focus:bg-white"
                    />
                  </label>
                ) : null}

                <label className="block md:col-span-2">
                  <span className="text-sm font-black text-[#3B424E]">
                    External registration link
                  </span>
                  <input
                    value={formData.externalRegistrationLink}
                    onChange={(event) =>
                      updateField("externalRegistrationLink", event.target.value)
                    }
                    placeholder="https://eventbrite.com/e/..."
                    className="mt-2 w-full rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] px-4 py-4 text-sm outline-none transition focus:border-[#f71849] focus:bg-white"
                  />
                </label>
              </div>
            </div>
          </section>

          <section className="rounded-[2rem] border border-[#EAECF0] bg-white p-6 shadow-sm">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#f71849]/10 text-[#f71849]">
                <Video className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-black uppercase tracking-[0.24em] text-[#f71849]">
                  Livestream
                </p>
                <h2 className="mt-2 text-2xl font-black uppercase">
                  Streaming options
                </h2>
                <p className="mt-2 text-sm font-semibold leading-6 text-[#606060]">
                  Turn this on if people should be able to watch the event live
                  on Murika.
                </p>
              </div>
            </div>

            <div className="mt-6 grid gap-4">
              <button
                type="button"
                onClick={() => updateField("isLivestream", !formData.isLivestream)}
                className={`flex items-center justify-between rounded-2xl border p-4 text-left transition ${formData.isLivestream
                  ? "border-[#f71849] bg-[#f71849]/10"
                  : "border-[#EAECF0] bg-[#F9FAFB] hover:bg-white"
                  }`}
              >
                <span>
                  <span className="block text-sm font-black text-[#3B424E]">
                    Enable livestream
                  </span>
                  <span className="mt-1 block text-xs font-semibold text-[#606060]">
                    Creates stream access for this event.
                  </span>
                </span>
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full border ${formData.isLivestream
                    ? "border-[#f71849] bg-[#f71849] text-white"
                    : "border-[#EAECF0] bg-white text-transparent"
                    }`}
                >
                  <CheckCheck className="h-4 w-4" />
                </span>
              </button>

              {formData.isLivestream ? (
                <div className="grid gap-4 md:grid-cols-2 items-end">
                  <label className="block">
                    <span className="text-sm font-black text-[#3B424E]">
                      Watch amount
                    </span>
                    <div className="mt-2 flex items-center gap-2 rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] px-4 py-4 focus-within:border-[#f71849] focus-within:bg-white">
                      <DollarSign className="h-4 w-4 text-[#606060]" />
                      <input
                        value={formData.streamPrice}
                        onChange={(event) =>
                          updateField("streamPrice", event.target.value)
                        }
                        inputMode="decimal"
                        placeholder="0"
                        className="w-full bg-transparent text-sm outline-none"
                      />
                      <span className="text-xs font-black text-[#606060]">
                        RWF
                      </span>
                    </div>
                  </label>
                  <div>
                    <label
                      className={`flex cursor-pointer items-center justify-between gap-4 rounded-2xl border px-4 py-4 text-left text-sm font-black transition ${formData.needsTechnicalSupport
                        ? "border-[#f71849] bg-[#f71849]/10 text-[#3B424E]"
                        : "border-[#EAECF0] bg-[#F9FAFB] text-[#3B424E] hover:bg-white"
                        }`}
                    >
                      <span>Need technical support</span>
                      <span className="relative flex h-6 w-6 shrink-0 items-center justify-center">
                        <input
                          type="checkbox"
                          checked={formData.needsTechnicalSupport}
                          onChange={(event) =>
                            updateField("needsTechnicalSupport", event.target.checked)
                          }
                          className="peer h-6 w-6 cursor-pointer appearance-none rounded-md border-2 border-[#D0D5DD] bg-white transition checked:border-[#f71849] checked:bg-[#f71849] focus:outline-none focus:ring-4 focus:ring-[#f71849]/15"
                        />
                        <CheckCheck className="pointer-events-none absolute h-4 w-4 text-white opacity-0 transition peer-checked:opacity-100" />
                      </span>
                    </label>
                  </div>
                </div>
              ) : null}
            </div>
          </section>

          <section className="rounded-[2rem] border border-[#EAECF0] bg-white p-6 shadow-sm">
            <p className="text-xs font-black uppercase tracking-[0.24em] text-[#f71849]">
              Tickets
            </p>
            <h2 className="mt-2 text-2xl font-black uppercase">
              Ticket setup
            </h2>

            <div className="mt-6 grid gap-4">
              <div className="grid gap-3 sm:grid-cols-2">
                {(["FREE", "PAID"] as EventTicketMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => updateField("ticketMode", mode)}
                    className={`rounded-2xl border px-4 py-4 text-sm font-black transition ${formData.ticketMode === mode
                      ? "border-[#f71849] bg-[#f71849] text-white shadow-lg shadow-[#f71849]/20"
                      : "border-[#EAECF0] bg-[#F9FAFB] text-[#3B424E] hover:bg-white"
                      }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>

              {formData.ticketMode === "PAID" ? (
                <div className="grid gap-4">
                  {formData.ticketOptions.map((ticket, index) => (
                    <div
                      key={index}
                      className="rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] p-4"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-sm font-black text-[#3B424E]">
                          Ticket option {index + 1}
                        </p>
                        <button
                          type="button"
                          onClick={() => removeTicketOption(index)}
                          className="rounded-full bg-white p-2 text-[#f71849] transition hover:bg-[#f71849]/10"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-4 grid gap-4 md:grid-cols-2">
                        <input
                          value={ticket.name}
                          onChange={(event) =>
                            updateTicketOption(index, "name", event.target.value)
                          }
                          placeholder="General admission"
                          className="rounded-2xl border border-[#EAECF0] bg-white px-4 py-4 text-sm outline-none focus:border-[#f71849]"
                        />
                        <input
                          value={ticket.price}
                          onChange={(event) =>
                            updateTicketOption(index, "price", event.target.value)
                          }
                          placeholder="Price"
                          inputMode="decimal"
                          className="rounded-2xl border border-[#EAECF0] bg-white px-4 py-4 text-sm outline-none focus:border-[#f71849]"
                        />
                        <input
                          value={ticket.seatsLimit}
                          onChange={(event) =>
                            updateTicketOption(
                              index,
                              "seatsLimit",
                              event.target.value,
                            )
                          }
                          placeholder="Seats limit"
                          inputMode="numeric"
                          className="rounded-2xl border border-[#EAECF0] bg-white px-4 py-4 text-sm outline-none focus:border-[#f71849]"
                        />
                        <input
                          type="datetime-local"
                          value={ticket.earlyBirdEndAt}
                          onChange={(event) =>
                            updateTicketOption(
                              index,
                              "earlyBirdEndAt",
                              event.target.value,
                            )
                          }
                          className="rounded-2xl border border-[#EAECF0] bg-white px-4 py-4 text-sm outline-none focus:border-[#f71849]"
                        />
                      </div>
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={addTicketOption}
                    className="inline-flex w-fit items-center gap-2 rounded-full border border-[#EAECF0] bg-[#F9FAFB] px-5 py-3 text-sm font-black text-[#3B424E] transition hover:bg-white"
                  >
                    <Plus className="h-4 w-4" />
                    Add ticket option
                  </button>
                </div>
              ) : null}
            </div>
          </section>
        </div>

        <aside className="space-y-6 lg:sticky lg:top-6 lg:self-start">
          <section className="rounded-[2rem] border border-[#EAECF0] bg-white p-6 shadow-sm">
            <p className="text-xs font-black uppercase tracking-[0.24em] text-[#f71849]">
              Cover image
            </p>

            <div className="mt-5 overflow-hidden rounded-2xl border border-[#EAECF0] bg-[#F9FAFB]">
              {uploadedImageUrl ? (
                <img
                  src={uploadedImageUrl}
                  alt=""
                  className="h-56 w-full object-cover"
                />
              ) : (
                <div className="flex h-56 flex-col items-center justify-center gap-3 text-[#606060]">
                  <UploadCloud className="h-8 w-8" />
                  <p className="text-sm font-black">Upload cover image</p>
                </div>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileSelect}
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="mt-4 w-full rounded-full border border-[#EAECF0] bg-[#F9FAFB] px-5 py-3 text-sm font-black transition hover:bg-white disabled:opacity-60"
            >
              {isUploading ? "Uploading..." : "Choose image"}
            </button>
          </section>

          <EventTypesPicker
            eventTypeSearch={eventTypeSearch}
            setEventTypeSearch={setEventTypeSearch}
            filteredEventTypes={filteredEventTypes}
            selectedEventTypes={selectedEventTypes}
            selectedTypeIds={formData.typeIds}
            isLoadingEventTypes={isLoadingEventTypes}
            toggleEventType={toggleEventType}
          />

          <section className="rounded-[2rem] border border-[#EAECF0] bg-white p-6 shadow-sm">
            <label>
              <span className="text-sm font-black text-[#3B424E]">Capacity</span>
              <input
                value={formData.capacity}
                onChange={(event) => updateField("capacity", event.target.value)}
                inputMode="numeric"
                className="mt-2 w-full rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] px-4 py-4 text-sm outline-none transition focus:border-[#f71849] focus:bg-white"
              />
            </label>

            <label className="mt-4 block">
              <span className="text-sm font-black text-[#3B424E]">
                Visibility
              </span>
              <select
                value={formData.visibility}
                onChange={(event) =>
                  updateField("visibility", event.target.value as EventVisibility)
                }
                className="mt-2 w-full rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] px-4 py-4 text-sm outline-none transition focus:border-[#f71849] focus:bg-white"
              >
                <option value="PUBLIC">Public</option>
                <option value="PRIVATE">Private</option>
              </select>
            </label>

            <button
              type="submit"
              disabled={createMutation.isPending}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#f71849] px-5 py-4 text-sm font-black text-white shadow-lg shadow-[#f71849]/20 transition hover:bg-[#de1642] disabled:opacity-60"
            >
              {createMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Ticket className="h-4 w-4" />
              )}
              {createMutation.isPending ? "Creating..." : "Create event"}
            </button>
          </section>
        </aside>
      </form>
    </main>
  );
}

export default withAuth(CreateEventPage);
