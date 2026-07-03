import { FormSection, TextInput } from "@/components/dashboard";
import type { CreateEventErrors, CreateEventFormState } from "./create-event-types";

type LocationSectionProps = {
  form: CreateEventFormState;
  errors: CreateEventErrors;
  updateLocation: (patch: Partial<CreateEventFormState["location"]>) => void;
};

export default function LocationSection({ form, errors, updateLocation }: LocationSectionProps) {
  if (form.format === "virtual") return null;

  return (
    <FormSection
      title="Location"
      description="Venue details are required for in-person and hybrid events."
    >
      <div className="grid gap-4 md:grid-cols-2">
        <TextInput
          label="Venue name"
          value={form.location.venueName}
          onChange={(event) => updateLocation({ venueName: event.target.value })}
          error={errors.venueName}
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
