import { Building2, MonitorPlay, SplitSquareHorizontal } from "lucide-react";
import { FormSection, RadioCardGroup } from "@/components/dashboard";
import type { CreateEventErrors, CreateEventFormState, EventFormat } from "./create-event-types";

type EventFormatSectionProps = {
  form: CreateEventFormState;
  errors: CreateEventErrors;
  update: (patch: Partial<CreateEventFormState>) => void;
};

const formatOptions = [
  {
    label: "In-person",
    value: "in_person",
    description: "Venue attendance with physical ticketing.",
    icon: Building2,
  },
  {
    label: "Virtual",
    value: "virtual",
    description: "Online-only event with stream access.",
    icon: MonitorPlay,
  },
  {
    label: "Hybrid",
    value: "hybrid",
    description: "Venue attendance plus livestream access.",
    icon: SplitSquareHorizontal,
  },
];

export default function EventFormatSection({ form, errors, update }: EventFormatSectionProps) {
  return (
    <FormSection title="Event Format" description="Choose how audiences will attend this event.">
      <RadioCardGroup
        label="Event format"
        value={form.format}
        options={formatOptions}
        onChange={(value) => {
          const format = value as EventFormat;
          update({
            format,
            livestream: {
              ...form.livestream,
              enabled: format !== "in_person" ? true : form.livestream.enabled,
            },
            ticketing: {
              ...form.ticketing,
              physicalTicket: {
                ...form.ticketing.physicalTicket,
                enabled: format === "in_person" || format === "hybrid",
              },
              streamAccess: {
                ...form.ticketing.streamAccess,
                enabled: format === "virtual" || format === "hybrid",
              },
            },
          });
        }}
        error={errors.format}
      />
    </FormSection>
  );
}
