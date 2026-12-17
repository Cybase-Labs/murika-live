import { FormSection, SelectInput } from "@/components/dashboard";
import type { CreateEventFormState, EventVisibility } from "./create-event-types";

type PublishingSettingsSectionProps = {
  form: CreateEventFormState;
  updatePublishing: (patch: Partial<CreateEventFormState["publishing"]>) => void;
};

const visibilityOptions = [
  { label: "Public", value: "public" },
  { label: "Unlisted", value: "unlisted" },
  { label: "Private", value: "private" },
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
      </div>
    </FormSection>
  );
}
