import { FormSection, ImageUpload } from "@/components/dashboard";
import type { CreateEventFormState } from "./create-event-types";
import PublishingSettingsSection from "./PublishingSettingsSection";

type EventMediaSectionProps = {
  form: CreateEventFormState;
  update: (patch: Partial<CreateEventFormState>) => void;
  updatePublishing: (patch: Partial<CreateEventFormState["publishing"]>) => void;
};

export default function EventMediaSection({
  form,
  update,
  updatePublishing,
}: EventMediaSectionProps) {
  return (
    <aside className="space-y-5 lg:sticky lg:top-6 lg:self-start">
      <FormSection
        title="Cover Image"
        description="This image appears on the event page and listing cards."
      >
        <ImageUpload
          label="Upload cover image"
          variant="dropzone"
          files={form.coverImage}
          onChange={(coverImage) => update({ coverImage })}
        />
      </FormSection>

      <PublishingSettingsSection form={form} updatePublishing={updatePublishing} />
    </aside>
  );
}
