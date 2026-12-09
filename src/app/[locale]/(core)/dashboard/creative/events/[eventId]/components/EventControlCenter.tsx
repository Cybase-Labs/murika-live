import Link from "next/link";
import { useLocale } from "next-intl";
import { Eye, KeyRound, Pencil } from "lucide-react";
import { ActionButton, DataCard, StatusBadge } from "@/components/dashboard";
import {
  formatManagedStreamStatus,
  type ManagedEvent,
} from "@/lib/dashboard/mock-managed-events";
import { formatPayoutStatus } from "@/lib/dashboard/mock-events";

type EventControlCenterProps = {
  event: ManagedEvent;
  onCredentials: () => void;
};

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-[64px] items-center justify-between gap-3 rounded-2xl border border-border bg-background-elevated p-4">
      <span className="min-w-0 text-sm text-text-muted">{label}</span>
      <span className="shrink-0 text-right text-sm font-semibold text-text">{children}</span>
    </div>
  );
}

export default function EventControlCenter({ event, onCredentials }: EventControlCenterProps) {
  const locale = useLocale();

  return (
    <DataCard title="Livestream Control Center" description="Operational status and quick actions for this livestream.">
      <div className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <Row label="Visibility">{event.visibility}</Row>
          <Row label="Stream access sales"><StatusBadge label="Open" tone="green" /></Row>
          <Row label="Livestream"><StatusBadge label={formatManagedStreamStatus(event.livestream.status)} tone="blue" /></Row>
          <Row label="Payout"><StatusBadge label={formatPayoutStatus(event.payout.status)} tone="purple" /></Row>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <ActionButton type="button" variant="secondary"><Pencil className="h-4 w-4" />Edit livestream details</ActionButton>
          <ActionButton type="button" variant="secondary" onClick={onCredentials}><KeyRound className="h-4 w-4" />Open credentials</ActionButton>
          <Link href={`/${locale}${event.publicUrl}`} className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-background-elevated px-4 py-2.5 text-sm font-semibold text-text transition hover:bg-border-subtle sm:col-span-2">
            <Eye className="h-4 w-4" />View public page
          </Link>
        </div>
      </div>
    </DataCard>
  );
}
