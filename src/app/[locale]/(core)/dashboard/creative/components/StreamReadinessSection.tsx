import { KeyRound } from "lucide-react";
import { ActionButton, DataCard, StatusBadge } from "@/components/dashboard";
import type { DashboardEvent } from "@/lib/dashboard/mock-events";
import type { StreamReadiness } from "@/lib/dashboard/mock-creative-overview";

type StreamReadinessSectionProps = {
  readiness: StreamReadiness[];
  events: DashboardEvent[];
  onCredentials: (event: DashboardEvent) => void;
};

export default function StreamReadinessSection({ readiness, events, onCredentials }: StreamReadinessSectionProps) {
  const eventById = new Map(events.map((event) => [event.id, event]));

  return (
    <DataCard title="RTMP Readiness" description="Streams that need encoder or credential attention.">
      <div className="space-y-3">
        {readiness.map((item) => {
          const event = eventById.get(item.eventId);
          return (
            <div key={item.eventId} className="grid gap-4 rounded-2xl border border-white/10 bg-white/[0.035] p-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
              <div>
                <div className="flex flex-wrap gap-2">
                  <StatusBadge label={item.streamStatus.replace("_", " ")} tone={item.streamStatus === "ready" || item.streamStatus === "live" ? "green" : "yellow"} />
                  <StatusBadge label={item.credentialsGenerated ? "Credentials generated" : "Needs credentials"} tone={item.credentialsGenerated ? "blue" : "red"} />
                </div>
                <h3 className="mt-3 text-base font-bold text-white [letter-spacing:0!important] [text-transform:none!important]">{item.eventTitle}</h3>
                <p className="mt-1 text-sm leading-6 text-zinc-400">{item.obsNote}</p>
                <p className="mt-1 text-xs text-zinc-500">
                  Last signal: {item.lastSignalReceivedAt ? new Date(item.lastSignalReceivedAt).toLocaleString() : "No signal received"}
                </p>
              </div>
              <ActionButton type="button" variant="secondary" disabled={!event} onClick={() => event && onCredentials(event)}>
                <KeyRound className="h-4 w-4" />Open Credentials
              </ActionButton>
            </div>
          );
        })}
      </div>
    </DataCard>
  );
}
