import { AmountInput, FormSection, RadioCardGroup, Toggle } from "@/components/dashboard";
import type { CreateEventErrors, CreateEventFormState, StreamAccessType } from "./create-event-types";

type LivestreamOptionsSectionProps = {
  form: CreateEventFormState;
  errors: CreateEventErrors;
  updateLivestream: (patch: Partial<CreateEventFormState["livestream"]>) => void;
};

const accessOptions = [
  { label: "Free for everyone", value: "free_for_everyone", description: "Anyone can watch the stream." },
  { label: "Free for ticket holders", value: "free_for_ticket_holders", description: "Included with a valid ticket." },
  { label: "Paid stream access", value: "paid_stream_access", description: "Sell separate online access." },
  { label: "Private / invite only", value: "private_invite_only", description: "Only invited viewers can access." },
];

export default function LivestreamOptionsSection({
  form,
  errors,
  updateLivestream,
}: LivestreamOptionsSectionProps) {
  return (
    <FormSection
      title="Livestream Options"
      description="Enable RTMP livestreaming and decide how viewers can access the broadcast."
    >
      <div className="space-y-5">
        <Toggle
          label="Enable livestream"
          description={form.format === "in_person" ? "Optional for in-person events." : "Required for virtual and hybrid events."}
          checked={form.livestream.enabled}
          onChange={(enabled) => updateLivestream({ enabled })}
        />

        {form.livestream.enabled && (
          <>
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
          </>
        )}
      </div>
    </FormSection>
  );
}
