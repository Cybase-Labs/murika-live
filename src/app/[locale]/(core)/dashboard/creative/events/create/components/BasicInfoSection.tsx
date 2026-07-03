import { FormSection, ImageUpload, SelectInput, TextArea, TextInput } from "@/components/dashboard";
import type { CreateEventErrors, CreateEventFormState } from "./create-event-types";

type BasicInfoSectionProps = {
  form: CreateEventFormState;
  errors: CreateEventErrors;
  update: (patch: Partial<CreateEventFormState>) => void;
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

export default function BasicInfoSection({ form, errors, update }: BasicInfoSectionProps) {
  return (
    <FormSection
      title="Basic Information"
      description="Give your event a clear identity before configuring ticketing and stream access."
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
        <TextInput
          label="Event date"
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
          label="Short description"
          value={form.shortDescription}
          onChange={(event) => update({ shortDescription: event.target.value })}
          placeholder="A one-line summary for cards and sharing."
        />
        <TextArea
          label="Full description"
          value={form.description}
          onChange={(event) => update({ description: event.target.value })}
          placeholder="Tell attendees what to expect."
        />
        <ImageUpload
          label="Cover image upload"
          files={form.coverImage}
          onChange={(coverImage) => update({ coverImage })}
        />
        <ImageUpload
          label="Gallery images upload"
          multiple
          files={form.galleryImages}
          onChange={(galleryImages) => update({ galleryImages })}
        />
      </div>
    </FormSection>
  );
}
