import Link from "next/link";
import { useLocale } from "next-intl";
import { Download, Mail, Users } from "lucide-react";
import { ActionButton, DataCard } from "@/components/dashboard";
import type { ManagedEvent } from "@/lib/dashboard/mock-managed-events";

export default function AttendeesSummarySection({ event }: { event: ManagedEvent }) {
  const locale = useLocale();

  return (
    <DataCard
      title="Stream Audience Summary"
      description="Summary only. Open the full audience list for viewer records."
      action={
        <Link href={`/${locale}/dashboard/creative/attendees/${event.id}`} className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white transition hover:bg-primary/90">
          <Users className="h-4 w-4" />View Audience
        </Link>
      }
    >
      <div className="grid gap-3 md:grid-cols-3">
        <Stat label="Stream viewers" value={event.attendees.stream} />
        <Stat label="Pending payment" value={event.attendees.pendingPayment} />
        <Stat label="Refunded" value={event.attendees.refunded} />
      </div>
      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <ActionButton type="button" variant="secondary"><Download className="h-4 w-4" />Export Audience CSV</ActionButton>
        <ActionButton type="button" variant="secondary"><Mail className="h-4 w-4" />Message Viewers</ActionButton>
      </div>
    </DataCard>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-border bg-background-elevated p-4">
      <p className="text-xs font-semibold text-text-muted">{label}</p>
      <p className="mt-2 text-xl font-semibold text-text">{value.toLocaleString()}</p>
    </div>
  );
}
