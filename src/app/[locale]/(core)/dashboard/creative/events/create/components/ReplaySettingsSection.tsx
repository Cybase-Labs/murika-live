import { AmountInput, FormSection, RadioCardGroup, SelectInput, TextInput, Toggle } from "@/components/dashboard";
import type {
  CreateEventErrors,
  CreateEventFormState,
  ReplayAvailability,
  ReplayExpiry,
} from "./create-event-types";

type ReplaySettingsSectionProps = {
  form: CreateEventFormState;
  errors: CreateEventErrors;
  updateReplay: (patch: Partial<CreateEventFormState["replay"]>) => void;
};

const availabilityOptions = [
  { label: "Public", value: "public", description: "Replay is visible to everyone." },
  { label: "Ticket holders only", value: "ticket_holders_only", description: "Replay requires event ticket access." },
  { label: "Paid replay access", value: "paid_replay_access", description: "Sell replay access after the event." },
  { label: "Private", value: "private", description: "Replay is hidden from public discovery." },
];

const expiryOptions = [
  { label: "No expiry", value: "none" },
  { label: "7 days", value: "7_days" },
  { label: "14 days", value: "14_days" },
  { label: "30 days", value: "30_days" },
  { label: "Custom date", value: "custom" },
];

export default function ReplaySettingsSection({ form, errors, updateReplay }: ReplaySettingsSectionProps) {
  return (
    <FormSection
      title="Replay Settings"
      description="Control whether the recording remains available after the event."
    >
      <div className="space-y-5">
        <Toggle
          label="Enable replay after event"
          checked={form.replay.enabled}
          onChange={(enabled) => updateReplay({ enabled })}
        />

        {form.replay.enabled && (
          <>
            <RadioCardGroup
              label="Replay availability"
              value={form.replay.availability}
              options={availabilityOptions}
              onChange={(value) => updateReplay({ availability: value as ReplayAvailability })}
            />
            {form.replay.availability === "paid_replay_access" && (
              <AmountInput
                label="Replay amount"
                amount={form.replay.amount}
                currency={form.replay.currency}
                onAmountChange={(amount) => updateReplay({ amount })}
                onCurrencyChange={(currency) => updateReplay({ currency })}
                error={errors.replayAmount}
              />
            )}
            <div className="grid gap-4 md:grid-cols-2">
              <SelectInput
                label="Replay expiry"
                value={form.replay.expiry}
                onChange={(event) => updateReplay({ expiry: event.target.value as ReplayExpiry })}
                options={expiryOptions}
              />
              {form.replay.expiry === "custom" && (
                <TextInput
                  label="Custom expiry date"
                  type="date"
                  value={form.replay.customExpiryDate}
                  onChange={(event) => updateReplay({ customExpiryDate: event.target.value })}
                />
              )}
            </div>
          </>
        )}
      </div>
    </FormSection>
  );
}
