"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, Search, X } from "lucide-react";
import { AmountInput, FormSection, RadioCardGroup, SelectInput, TextArea, TextInput } from "@/components/dashboard";
import { getAllEventTypes, type EventType } from "@/services/events";
import type { CreateEventErrors, CreateEventFormState, StreamAccessType, StreamSource } from "./create-event-types";

type BasicInfoSectionProps = {
  form: CreateEventFormState;
  errors: CreateEventErrors;
  update: (patch: Partial<CreateEventFormState>) => void;
  updateLivestream: (patch: Partial<CreateEventFormState["livestream"]>) => void;
};

const categoryOptions = [
  { label: "Select category", value: "" },
  { label: "Music", value: "music" },
  { label: "Comedy", value: "comedy" },
  { label: "Theatre", value: "theatre" },
  { label: "Dance", value: "dance" },
  { label: "Workshop", value: "workshop" },
  { label: "Culture", value: "culture" },
];

const accessOptions = [
  { label: "Free for everyone", value: "free_for_everyone", description: "Anyone can watch the stream." },
  { label: "Paid stream access", value: "paid_stream_access", description: "Sell separate online access." },
];

const streamSourceOptions = [
  { label: "Use this device", value: "device", description: "Broadcast with your camera and microphone right from this browser." },
  { label: "Use another app", value: "app", description: "Use a streaming app such as OBS Studio, Streamlabs, Wirecast, XSplit, or vMix." },
];

function SearchableEventTypeSelect({
  options,
  values,
  loading,
  loadError,
  onChange,
}: {
  options: EventType[];
  values: string[];
  loading: boolean;
  loadError: boolean;
  onChange: (values: string[]) => void;
}) {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const selected = options.filter((option) => values.includes(option.id));
  const filteredOptions = useMemo(() => {
    const query = search.trim().toLowerCase();
    return options.filter((option) => option.name.toLowerCase().includes(query));
  }, [options, search]);

  useEffect(() => {
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, []);

  return (
    <div ref={rootRef} className="relative min-w-0 md:col-span-2">
      <label htmlFor="event-type-search" className="mb-2 block text-sm font-semibold text-text-secondary">
        Event type
      </label>
      {selected.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-2">
          {selected.map((option) => (
            <span key={option.id} className="inline-flex items-center gap-2 rounded-full bg-primary px-3 py-1.5 text-sm font-semibold text-white">
              {option.name}
              <button
                type="button"
                onClick={() => onChange(values.filter((id) => id !== option.id))}
                className="rounded-full p-0.5 transition hover:bg-white/15"
                aria-label={`Remove ${option.name}`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
        <input
          id="event-type-search"
          role="combobox"
          aria-expanded={open}
          aria-controls="event-type-options"
          aria-autocomplete="list"
          autoComplete="off"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(event) => {
            if (event.key === "Escape") setOpen(false);
            if (event.key === "Enter" && open) {
              event.preventDefault();
              const firstAvailable = filteredOptions.find((option) => !values.includes(option.id));
              if (firstAvailable) {
                onChange([...values, firstAvailable.id]);
                setSearch("");
                setOpen(true);
              }
            }
          }}
          placeholder="Search event types..."
          className="w-full rounded-2xl border border-border bg-background-elevated py-3 pl-11 pr-4 text-sm text-text outline-none transition placeholder:text-text-muted focus:border-primary/60"
        />
      </div>
      {open && (
        <div
          id="event-type-options"
          role="listbox"
          aria-label="Event types"
          className="absolute left-0 top-full z-30 mt-2 max-h-64 w-full overflow-y-auto rounded-2xl border border-border bg-background-card p-1.5 shadow-xl"
        >
          {loading ? (
            <p className="px-3 py-4 text-sm text-text-muted">Loading event types…</p>
          ) : loadError ? (
            <p className="px-3 py-4 text-sm text-text-muted">Could not load event types. Try again shortly.</p>
          ) : filteredOptions.length ? (
            filteredOptions.map((option) => (
              <button
                key={option.id}
                type="button"
                role="option"
                aria-selected={values.includes(option.id)}
                disabled={values.includes(option.id)}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  onChange([...values, option.id]);
                  setSearch("");
                  setOpen(true);
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm text-text transition hover:bg-border-subtle disabled:cursor-default disabled:text-text-muted"
              >
                {option.name}
                {values.includes(option.id) && <Check className="h-4 w-4 text-primary" />}
              </button>
            ))
          ) : (
            <p className="px-3 py-4 text-sm text-text-muted">No matching event types.</p>
          )}
        </div>
      )}
    </div>
  );
}

export default function BasicInfoSection({
  form,
  errors,
  update,
  updateLivestream,
}: BasicInfoSectionProps) {
  const { data: eventTypes = [], isPending: typesPending, error: typesError } = useQuery({
    queryKey: ["event-types"],
    queryFn: getAllEventTypes,
    staleTime: 10 * 60_000,
    retry: false,
  });

  return (
    <FormSection
      title="Basic Information"
      description="Give your livestream a clear identity before configuring access and publishing."
    >
      <div className="grid gap-4 md:grid-cols-2">
        <TextInput
          label="Event title"
          value={form.title}
          onChange={(event) => update({ title: event.target.value })}
          error={errors.title}
          placeholder="Kigali Jazz Night Live"
        />
        <SelectInput
          label="Category"
          value={form.category}
          onChange={(event) => update({ category: event.target.value })}
          options={categoryOptions}
        />
        <SearchableEventTypeSelect
          options={eventTypes}
          values={form.eventTypeIds}
          loading={typesPending}
          loadError={Boolean(typesError)}
          onChange={(eventTypeIds) => update({ eventTypeIds })}
        />
        <TextInput
          label="Livestream date"
          type="date"
          value={form.date}
          onChange={(event) => {
            const date = event.target.value;
            update({
              date,
              ...(!form.endDate || form.endDate === form.date ? { endDate: date } : {}),
            });
          }}
          error={errors.date}
        />
        <TextInput
          label="Start time"
          type="time"
          value={form.startTime}
          onChange={(event) => update({ startTime: event.target.value })}
          error={errors.startTime}
        />
        <TextInput
          label="End date"
          type="date"
          value={form.endDate}
          min={form.date || undefined}
          onChange={(event) => update({ endDate: event.target.value })}
          error={errors.endDate}
        />
        <TextInput
          label="End time"
          type="time"
          value={form.endTime}
          onChange={(event) => update({ endTime: event.target.value })}
          error={errors.endTime}
        />
        <TextArea
          label="Full description"
          className="md:col-span-2"
          value={form.description}
          onChange={(event) => update({ description: event.target.value })}
          placeholder="Tell attendees what to expect."
          autoResize
        />
        <div className="space-y-5 rounded-2xl border border-border bg-background-elevated p-4 md:col-span-2">
          <div>
            <h3 className="text-lg font-semibold text-text">
              Livestream Options
            </h3>
            <p className="mt-2 text-sm leading-6 text-text-muted">
              Configure RTMP livestreaming and decide how viewers can access the broadcast.
            </p>
          </div>
          <RadioCardGroup
            label="Stream access type"
            value={form.livestream.accessType}
            options={accessOptions}
            onChange={(value) => updateLivestream({ accessType: value as StreamAccessType })}
            columns={2}
          />
          <RadioCardGroup
            label="How will you stream?"
            value={form.livestream.source}
            options={streamSourceOptions}
            onChange={(value) => updateLivestream({ source: value as StreamSource })}
            columns={2}
          />
          {form.livestream.accessType === "paid_stream_access" && (
            <div className="w-full md:w-[45%]">
              <AmountInput
                label="Stream amount"
                amount={form.livestream.streamAmount}
                currency={form.livestream.currency}
                onAmountChange={(streamAmount) => updateLivestream({ streamAmount })}
                onCurrencyChange={(currency) => updateLivestream({ currency })}
                error={errors.livestreamAmount}
              />
            </div>
          )}
        </div>
      </div>
    </FormSection>
  );
}
