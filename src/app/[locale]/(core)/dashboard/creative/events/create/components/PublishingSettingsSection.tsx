import { FormSection, RadioCardGroup, TextInput, Toggle } from "@/components/dashboard";
import type {
  CreateEventFormState,
  EventVisibility,
  PublishingStatus,
} from "./create-event-types";

type PublishingSettingsSectionProps = {
  form: CreateEventFormState;
  updatePublishing: (patch: Partial<CreateEventFormState["publishing"]>) => void;
};

const visibilityOptions = [
  { label: "Public", value: "public", description: "Visible in Murika discovery and public links." },
  { label: "Unlisted", value: "unlisted", description: "Accessible by link, hidden from discovery." },
  { label: "Private", value: "private", description: "Only visible to your team." },
];

const statusOptions = [
  { label: "Draft", value: "draft", description: "Keep editing before launch." },
  { label: "Published", value: "published", description: "Make the event available now." },
];

export default function PublishingSettingsSection({
  form,
  updatePublishing,
}: PublishingSettingsSectionProps) {
  return (
    <FormSection
      title="Publishing Settings"
      description="Decide how this event appears and whether registration happens outside Murika."
    >
      <div className="space-y-5">
        <RadioCardGroup
          label="Visibility"
          value={form.publishing.visibility}
          options={visibilityOptions}
          onChange={(value) => updatePublishing({ visibility: value as EventVisibility })}
        />
        <RadioCardGroup
          label="Event status"
          value={form.publishing.status}
          options={statusOptions}
          onChange={(value) => updatePublishing({ status: value as PublishingStatus })}
        />
        <Toggle
          label="Allow external registration link"
          description="Send attendees to another registration or ticketing page."
          checked={form.publishing.externalRegistrationEnabled}
          onChange={(externalRegistrationEnabled) =>
            updatePublishing({ externalRegistrationEnabled })
          }
        />
        {form.publishing.externalRegistrationEnabled && (
          <TextInput
            label="External registration URL"
            type="url"
            value={form.publishing.externalRegistrationUrl}
            onChange={(event) => updatePublishing({ externalRegistrationUrl: event.target.value })}
            placeholder="https://..."
          />
        )}
      </div>
    </FormSection>
  );
}
