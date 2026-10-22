import { Building2, CreditCard, Landmark, Smartphone } from "lucide-react";
import { ActionButton, DataCard, EmptyState, StatusBadge } from "@/components/dashboard";
import type { AudiencePaymentMethodRecord } from "@/lib/dashboard/mock-payments";
import { formatPaymentDate } from "./payment-utils";

const methodIcons = {
  momo: Smartphone,
  airtel_money: Smartphone,
  card: CreditCard,
  bank: Landmark,
};

export default function PaymentMethodsSection({ methods }: { methods: AudiencePaymentMethodRecord[] }) {
  return (
    <DataCard title="Payment Methods" description="Saved and recently used payment options.">
      {methods.length === 0 ? (
        <EmptyState title="No payment methods" description="Payment methods will appear after your first successful purchase." />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {methods.map((method) => (
            <PaymentMethodCard key={method.id} method={method} />
          ))}
        </div>
      )}
    </DataCard>
  );
}

function PaymentMethodCard({ method }: { method: AudiencePaymentMethodRecord }) {
  const Icon = methodIcons[method.type] ?? Building2;

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-4">
      <div className="flex items-start justify-between gap-3">
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-primary/15 text-primary">
          <Icon className="h-5 w-5" />
        </span>
        {method.isDefault && <StatusBadge label="Default" tone="green" />}
      </div>
      <h3 className="mt-4 text-base font-bold text-white [letter-spacing:0!important] [text-transform:none!important]">
        {method.label}
      </h3>
      <p className="mt-1 text-sm text-zinc-400">{method.maskedIdentifier}</p>
      <p className="mt-3 text-xs text-zinc-500">Last used {formatPaymentDate(method.lastUsedAt)}</p>
      <ActionButton type="button" variant="secondary" className="mt-4 w-full">
        {method.isDefault ? "Manage" : "Use"}
      </ActionButton>
    </div>
  );
}
