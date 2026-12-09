"use client";

import { useQuery } from "@tanstack/react-query";
import { AmountInput, FormSection, RadioCardGroup, SelectInput, TextArea, TextInput } from "@/components/dashboard";
import { getAllEventTypes } from "@/services/events";
import type { CreateEventErrors, CreateEventFormState, StreamAccessType } from "./create-event-types";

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

export default function BasicInfoSection({
  form,
  errors,
  update,
  updateLivestream,
}: BasicInfoSectionProps) {
  const { data: eventTypes = [], isPending: typesPending } = useQuery({
    queryKey: ["event-types"],
    queryFn: getAllEventTypes,
    staleTime: 10 * 60_000,
    retry: false,
  });

  const eventTypeOptions = [
    { label: typesPending ? "Loading event types..." : "Select event type", value: "" },
    ...eventTypes.map((type) => ({ label: type.name, value: type.id })),
  ];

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
        <SelectInput
          label="Event type"
          value={form.eventTypeId}
          onChange={(event) => update({ eventTypeId: event.target.value })}
          options={eventTypeOptions}
        />
        <TextInput
          label="Livestream date"
          type="date"
          value={form.date}
          onChange={(event) => update({ date: event.target.value })}
          error={errors.date}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput
            label="Start time"
            type="time"
            value={form.startTime}
            onChange={(event) => update({ startTime: event.target.value })}
            error={errors.startTime}
          />
          <TextInput
            label="End time"
            type="time"
            value={form.endTime}
            onChange={(event) => update({ endTime: event.target.value })}
            error={errors.endTime}
          />
        </div>
        <TextArea
          label="Full description"
          className="md:col-span-2"
          value={form.description}
          onChange={(event) => update({ description: event.target.value })}
          placeholder="Tell attendees what to expect."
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
          />
          {form.livestream.accessType === "paid_stream_access" && (
            <AmountInput
              label="Stream amount"
              amount={form.livestream.streamAmount}
              currency={form.livestream.currency}
              onAmountChange={(streamAmount) => updateLivestream({ streamAmount })}
              onCurrencyChange={(currency) => updateLivestream({ currency })}
              error={errors.livestreamAmount}
            />
          )}
        </div>
      </div>
    </FormSection>
  );
}
