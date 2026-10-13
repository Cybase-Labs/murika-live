import { FormSection, SelectInput } from "@/components/dashboard";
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
  { label: "Public", value: "public" },
  { label: "Unlisted", value: "unlisted" },
  { label: "Private", value: "private" },
];

const statusOptions = [
  { label: "Draft", value: "draft" },
  { label: "Published", value: "published" },
];

export default function PublishingSettingsSection({
  form,
  updatePublishing,
}: PublishingSettingsSectionProps) {
  return (
    <FormSection
      title="Publishing Settings"
      description="Decide how this event appears on Murika."
    >
      <div className="space-y-5">
        <SelectInput
          label="Visibility"
          value={form.publishing.visibility}
          options={visibilityOptions}
          onChange={(event) =>
            updatePublishing({ visibility: event.target.value as EventVisibility })
          }
        />
        <SelectInput
          label="Event status"
          options={statusOptions}
          value={form.publishing.status}
          onChange={(event) =>
            updatePublishing({ status: event.target.value as PublishingStatus })
          }
        />
      </div>
    </FormSection>
  );
}
