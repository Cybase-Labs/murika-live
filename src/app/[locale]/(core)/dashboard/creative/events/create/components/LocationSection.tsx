import { FormSection, TextInput } from "@/components/dashboard";
import type { CreateEventFormState } from "./create-event-types";

type LocationSectionProps = {
  form: CreateEventFormState;
  updateLocation: (patch: Partial<CreateEventFormState["location"]>) => void;
};

export default function LocationSection({ form, updateLocation }: LocationSectionProps) {
  if (form.format === "virtual") return null;

  return (
    <FormSection
      title="Location"
      description="Add venue details when you are ready. You can save the event without them."
      collapsible
      defaultCollapsed
    >
      <div className="grid gap-4 md:grid-cols-2">
        <TextInput
          label="Venue name"
          value={form.location.venueName}
          onChange={(event) => updateLocation({ venueName: event.target.value })}
          placeholder="Kigali Conference Hall"
        />
        <TextInput
          label="City"
          value={form.location.city}
          onChange={(event) => updateLocation({ city: event.target.value })}
        />
        <TextInput
          label="Address"
          value={form.location.address}
          onChange={(event) => updateLocation({ address: event.target.value })}
        />
        <TextInput
          label="Map link or coordinates"
          value={form.location.mapLink}
          onChange={(event) => updateLocation({ mapLink: event.target.value })}
          placeholder="https://maps.google.com/..."
        />
        <TextInput
          label="Capacity"
          type="number"
          min="0"
          value={form.location.capacity}
          onChange={(event) => updateLocation({ capacity: event.target.value })}
        />
      </div>
    </FormSection>
  );
}
