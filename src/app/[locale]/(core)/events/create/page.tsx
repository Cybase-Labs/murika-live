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
  MapPin,
  Plus,
  Radio,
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
      String(type?.name || "").toLowerCase().includes(search)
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
        "Failed to create event."
      );
    },
  });

  const updateField = <K extends keyof typeof formData>(
    key: K,
    value: (typeof formData)[K]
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
        (_, itemIndex) => itemIndex !== index
      ),
    }));
  };

  const updateTicketOption = (
    index: number,
    field: keyof TicketOptionForm,
    value: string
  ) => {
    setFormData((prev) => ({
      ...prev,
      ticketOptions: prev.ticketOptions.map((ticket, itemIndex) =>
        itemIndex === index ? { ...ticket, [field]: value } : ticket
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
        fileId ? `${API_BASE_URL}/v1/files/stream/id/${fileId}` : fileUrl || ""
      );

      toast.success("Cover image uploaded.");
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message ||
        error?.message ||
        "Failed to upload cover image."
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileSelect = async (
    event: React.ChangeEvent<HTMLInputElement>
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

    // if (formData.typeIds.length === 0) {
    //   toast.error("Please select at least one event type.");
    //   return false;
    // }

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

  const buildPayload = (): CreateEventPayload & { playbackPolicy?: "signed"; livestreamPlaybackPolicy?: "signed"; playback_policy?: "signed" } => {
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
    <main className="min-h-screen bg-[#F9FAFB] text-[#3B424E]">
      <form
        onSubmit={handleSubmit}
        className="mx-auto grid max-w-7xl gap-6 px-4 py-8 md:px-8 lg:grid-cols-[1fr_380px]"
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
                    )
                  )}
                </div>
              </div>

              <div>
                <span className="text-sm font-black text-[#3B424E]">
                  Event types
                </span>

                <div className="mt-2 rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] p-3">
                  <div className="flex items-center gap-2 rounded-xl bg-white px-3 py-3">
                    <Search className="h-4 w-4 text-[#606060]" />
                    <input
                      value={eventTypeSearch}
                      onChange={(event) =>
                        setEventTypeSearch(event.target.value)
                      }
                      placeholder="Search event types"
                      className="w-full bg-transparent text-sm font-bold outline-none placeholder:text-[#9CA3AF]"
                    />
                  </div>

                  <div className="mt-3 flex max-h-44 flex-wrap gap-2 overflow-y-auto">
                    {isLoadingEventTypes ? (
                      <span className="text-sm font-bold text-[#606060]">
                        Loading event types...
                      </span>
                    ) : (
                      filteredEventTypes.map((type: any) => (
                        <button
                          key={type.id}
                          type="button"
                          onClick={() => toggleEventType(type.id)}
                          className={`rounded-full px-4 py-2 text-xs font-black transition ${formData.typeIds.includes(type.id)
                            ? "bg-[#f71849] text-white"
                            : "bg-white text-[#3B424E] hover:bg-[#EAECF0]"
                            }`}
                        >
                          {type.name}
                        </button>
                      ))
                    )}
                  </div>
                </div>

                {selectedEventTypes.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {selectedEventTypes.map((type: any) => (
                      <span
                        key={type.id}
                        className="inline-flex items-center gap-2 rounded-full bg-[#f71849]/10 px-3 py-1 text-xs font-black text-[#f71849]"
                      >
                        {type.name}
                        <button
                          type="button"
                          onClick={() => toggleEventType(type.id)}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-between gap-4">
                {formData.format !== "VIRTUAL" && (
                  <label>
                    <span className="text-sm font-black">Location</span>
                    <input
                      value={formData.location}
                      onChange={(event) =>
                        updateField("location", event.target.value)
                      }
                      placeholder="Kigali Convention Centre, KG 2 Roundabout"
                      className="mt-2 w-full rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] px-4 py-4 text-sm outline-none focus:border-[#f71849] focus:bg-white"
                    />
                  </label>
                )}
                <div className="flex flex-row gap-4">
                  {formData.format !== "IN_PERSON" && (
                    <label>
                      <span className="text-sm font-black">Online link</span>
                      <input
                        value={formData.onlineLink}
                        onChange={(event) =>
                          updateField("onlineLink", event.target.value)
                        }
                        placeholder="https://zoom.us/j/..."
                        className="mt-2 w-full rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] px-4 py-4 text-sm outline-none focus:border-[#f71849] focus:bg-white"
                      />
                    </label>
                  )}

                  <label>
                    <span className="text-sm font-black">
                      External registration link
                    </span>
                    <input
                      value={formData.externalRegistrationLink}
                      onChange={(event) =>
                        updateField("externalRegistrationLink", event.target.value)
                      }
                      placeholder="https://eventbrite.com/e/..."
                      className="mt-2 w-full rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] px-4 py-4 text-sm outline-none focus:border-[#f71849] focus:bg-white"
                    />
                  </label>
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-[2rem] border border-[#EAECF0] bg-white p-6 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.24em] text-[#f71849]">
                  Livestream
                </p>
                <h2 className="mt-2 text-2xl font-black uppercase">
                  Stream watch payment
                </h2>
                <p className="mt-1 text-sm text-[#606060]">
                  This amount controls only access to the livestream player.
                  Playback policy is always signed.
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  setFormData((prev) => ({
                    ...prev,
                    isLivestream: !prev.isLivestream,
                    streamPrice: !prev.isLivestream ? prev.streamPrice : "",
                    needsTechnicalSupport: !prev.isLivestream
                      ? prev.needsTechnicalSupport
                      : false,
                  }))
                }
                className={`rounded-full px-5 py-3 text-xs font-black uppercase tracking-[0.18em] transition ${formData.isLivestream
                  ? "bg-[#f71849] text-white"
                  : "bg-[#F9FAFB] text-[#3B424E]"
                  }`}
              >
                {formData.isLivestream ? "Enabled" : "Enable"}
              </button>
            </div>

            {formData.isLivestream && (
              <div className="mt-6 flex gap-4 md:flex-between">
                <label>
                  <span className="text-sm font-black">
                    Stream price, RWF
                  </span>
                  <div className="mt-2 flex items-center gap-3 rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] px-4 py-4">
                    <DollarSign className="h-4 w-4 text-[#606060]" />
                    <input
                      value={formData.streamPrice}
                      onChange={(event) =>
                        updateField("streamPrice", event.target.value)
                      }
                      placeholder="0"
                      inputMode="numeric"
                      className="w-full bg-transparent text-sm font-bold outline-none"
                    />
                  </div>
                </label>

                <button
                  type="button"
                  onClick={() =>
                    updateField(
                      "needsTechnicalSupport",
                      !formData.needsTechnicalSupport
                    )
                  }
                  className={`mt-7 rounded-2xl flex items-center cursor-pointer gap-2 justify-center border px-4 py-4 text-left text-sm font-black ${formData.needsTechnicalSupport
                    ? "border-[#f71849] bg-[#f71849]/10 text-[#f71849]"
                    : "border-[#EAECF0] bg-[#F9FAFB] text-[#3B424E]"
                    }`}
                >
                  <CheckCheck className="h-5 w-5" />
                  Need videographer technical support?
                </button>
              </div>
            )}
          </section>

          <section className="rounded-[2rem] border border-[#EAECF0] bg-white p-6 shadow-sm">
            <p className="text-xs font-black uppercase tracking-[0.24em] text-[#f71849]">
              Tickets
            </p>

            <h2 className="mt-2 text-2xl font-black uppercase">
              Registration tickets
            </h2>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {(["FREE", "PAID"] as EventTicketMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() =>
                    setFormData((prev) => ({
                      ...prev,
                      ticketMode: mode,
                      ticketOptions:
                        mode === "PAID" && prev.ticketOptions.length === 0
                          ? [{ ...DEFAULT_TICKET }]
                          : mode === "FREE"
                            ? []
                            : prev.ticketOptions,
                    }))
                  }
                  className={`rounded-2xl border px-4 py-4 text-sm font-black transition ${formData.ticketMode === mode
                    ? "border-[#f71849] bg-[#f71849] text-white"
                    : "border-[#EAECF0] bg-[#F9FAFB] text-[#3B424E]"
                    }`}
                >
                  {mode}
                </button>
              ))}
            </div>

            {formData.ticketMode === "PAID" && (
              <div className="mt-5 space-y-4">
                {formData.ticketOptions.map((ticket, index) => (
                  <div
                    key={index}
                    className="rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] p-4"
                  >
                    <div className="mb-4 flex items-center justify-between">
                      <p className="text-sm font-black">Ticket {index + 1}</p>
                      <button
                        type="button"
                        onClick={() => removeTicketOption(index)}
                        className="rounded-full bg-white p-2 text-[#f71849]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="grid gap-3 md:grid-cols-2">
                      <input
                        value={ticket.name}
                        onChange={(event) =>
                          updateTicketOption(index, "name", event.target.value)
                        }
                        placeholder="General admission"
                        className="rounded-xl border border-[#EAECF0] bg-white px-4 py-3 text-sm font-bold outline-none"
                      />

                      <input
                        value={ticket.price}
                        onChange={(event) =>
                          updateTicketOption(index, "price", event.target.value)
                        }
                        placeholder="5000"
                        inputMode="numeric"
                        className="rounded-xl border border-[#EAECF0] bg-white px-4 py-3 text-sm font-bold outline-none"
                      />

                      <input
                        value={ticket.currency}
                        onChange={(event) =>
                          updateTicketOption(
                            index,
                            "currency",
                            event.target.value
                          )
                        }
                        placeholder="RWF"
                        className="rounded-xl border border-[#EAECF0] bg-white px-4 py-3 text-sm font-bold outline-none"
                      />

                      <input
                        value={ticket.seatsLimit}
                        onChange={(event) =>
                          updateTicketOption(
                            index,
                            "seatsLimit",
                            event.target.value
                          )
                        }
                        placeholder="Seats limit"
                        inputMode="numeric"
                        className="rounded-xl border border-[#EAECF0] bg-white px-4 py-3 text-sm font-bold outline-none"
                      />
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={addTicketOption}
                  className="inline-flex items-center gap-2 rounded-full border border-[#EAECF0] bg-white px-5 py-3 text-sm font-black"
                >
                  <Plus className="h-4 w-4" />
                  Add ticket
                </button>
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-6">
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
              className="mt-4 w-full rounded-full border border-[#EAECF0] bg-[#F9FAFB] px-5 py-3 text-sm font-black"
            >
              {isUploading ? "Uploading..." : "Choose image"}
            </button>
          </section>

          <section className="rounded-[2rem] border border-[#EAECF0] bg-white p-6 shadow-sm">
            <label>
              <span className="text-sm font-black">Capacity</span>
              <input
                value={formData.capacity}
                onChange={(event) =>
                  updateField("capacity", event.target.value)
                }
                inputMode="numeric"
                className="mt-2 w-full rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] px-4 py-4 text-sm outline-none"
              />
            </label>

            <label className="mt-4 block">
              <span className="text-sm font-black">Visibility</span>
              <select
                value={formData.visibility}
                onChange={(event) =>
                  updateField("visibility", event.target.value as EventVisibility)
                }
                className="mt-2 w-full rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] px-4 py-4 text-sm outline-none"
              >
                <option value="PUBLIC">Public</option>
                <option value="PRIVATE">Private</option>
              </select>
            </label>

            <button
              type="submit"
              disabled={createMutation.isPending}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#f71849] px-5 py-4 text-sm font-black text-white shadow-lg shadow-[#f71849]/20 disabled:opacity-60"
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