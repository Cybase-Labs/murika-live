import { AmountInput, FormSection, RadioCardGroup, SelectInput, TextInput } from "@/components/dashboard";
import type { CreateEventErrors, CreateEventFormState } from "./create-event-types";

type TicketSetupSectionProps = {
  form: CreateEventFormState;
  errors: CreateEventErrors;
  updateTicketing: (patch: Partial<CreateEventFormState["ticketing"]>) => void;
};

const paymentOptions = [
  { label: "Free event", value: "free", description: "No payment required for access." },
  { label: "Paid event", value: "paid", description: "Charge for physical or stream access." },
];

const currencyOptions = [
  { label: "RWF", value: "RWF" },
  { label: "USD", value: "USD" },
  { label: "EUR", value: "EUR" },
];

export default function TicketSetupSection({ form, errors, updateTicketing }: TicketSetupSectionProps) {
  const showPhysical = form.format === "in_person" || form.format === "hybrid";
  const showStream = form.format === "virtual" || form.format === "hybrid";
  const physicalTicket = form.ticketing.physicalTicket;
  const streamAccess = form.ticketing.streamAccess;

  return (
    <FormSection
      title="Ticket Setup"
      description="Configure physical tickets and stream access separately so pricing stays clear."
    >
      <div className="space-y-5">
        <RadioCardGroup
          label="Payment model"
          value={form.ticketing.isPaid ? "paid" : "free"}
          options={paymentOptions}
          onChange={(value) => updateTicketing({ isPaid: value === "paid" })}
        />

        {form.ticketing.isPaid && (
          <SelectInput
            label="Default currency"
            value={form.ticketing.currency}
            onChange={(event) => updateTicketing({ currency: event.target.value })}
            options={currencyOptions}
          />
        )}

        {form.ticketing.isPaid && showPhysical && (
          <div className="rounded-3xl border border-white/10 bg-white/[0.035] p-4">
            <h3 className="mb-4 text-base font-bold text-white [letter-spacing:0!important] [text-transform:none!important]">
              Physical attendance
            </h3>
            <div className="grid gap-4 md:grid-cols-2">
              <AmountInput
                label="Physical attendance amount"
                amount={physicalTicket.amount}
                currency={form.ticketing.currency}
                onAmountChange={(amount) =>
                  updateTicketing({
                    physicalTicket: { ...physicalTicket, amount },
                  })
                }
                onCurrencyChange={(currency) => updateTicketing({ currency })}
                error={errors.physicalTicketAmount}
              />
              <TextInput
                label="Physical ticket name"
                value={physicalTicket.name}
                onChange={(event) =>
                  updateTicketing({
                    physicalTicket: { ...physicalTicket, name: event.target.value },
                  })
                }
              />
              <TextInput
                label="Quantity / seat limit"
                type="number"
                min="0"
                value={physicalTicket.quantity}
                onChange={(event) =>
                  updateTicketing({
                    physicalTicket: { ...physicalTicket, quantity: event.target.value },
                  })
                }
              />
              <TextInput
                label="Sales end date"
                type="date"
                value={physicalTicket.salesEndDate}
                onChange={(event) =>
                  updateTicketing({
                    physicalTicket: { ...physicalTicket, salesEndDate: event.target.value },
                  })
                }
              />
            </div>
          </div>
        )}

        {form.ticketing.isPaid && showStream && (
          <div className="rounded-3xl border border-white/10 bg-white/[0.035] p-4">
            <h3 className="mb-4 text-base font-bold text-white [letter-spacing:0!important] [text-transform:none!important]">
              Stream access
            </h3>
            <div className="grid gap-4 md:grid-cols-2">
              <AmountInput
                label="Stream access amount"
                amount={streamAccess.amount}
                currency={form.ticketing.currency}
                onAmountChange={(amount) =>
                  updateTicketing({
                    streamAccess: { ...streamAccess, amount },
                  })
                }
                onCurrencyChange={(currency) => updateTicketing({ currency })}
                error={errors.streamAccessAmount}
              />
              <TextInput
                label="Stream access limit"
                type="number"
                min="0"
                value={streamAccess.limit}
                onChange={(event) =>
                  updateTicketing({
                    streamAccess: { ...streamAccess, limit: event.target.value },
                  })
                }
              />
              <TextInput
                label="Sales end date"
                type="date"
                value={streamAccess.salesEndDate}
                onChange={(event) =>
                  updateTicketing({
                    streamAccess: { ...streamAccess, salesEndDate: event.target.value },
                  })
                }
              />
            </div>
          </div>
        )}
      </div>
    </FormSection>
  );
}
