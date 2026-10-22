"use client";

import { useState } from "react";
import { AlertTriangle, Copy, RefreshCw } from "lucide-react";
import { ActionButton, DataCard, StatusBadge } from "@/components/dashboard";
import {
  formatManagedStreamStatus,
  type ManagedEvent,
} from "@/lib/dashboard/mock-managed-events";

export default function StreamCredentialsCard({ event }: { event: ManagedEvent }) {
  const [copied, setCopied] = useState<string | null>(null);
  const [streamKey, setStreamKey] = useState(event.livestream.streamKey);

  const copyValue = async (key: string, value: string) => {
    await navigator.clipboard.writeText(value);
    setCopied(key);
    setTimeout(() => setCopied(null), 1400);
  };

  return (
    <DataCard
      title="Stream Credentials"
      description="Use OBS or another RTMP encoder. No live player is built into this dashboard."
      action={<StatusBadge label={formatManagedStreamStatus(event.livestream.status)} tone="blue" />}
    >
      <div className="space-y-4">
        {[
          ["RTMP Server URL", event.livestream.rtmpUrl, "rtmp"],
          ["Stream Key", streamKey, "key"],
        ].map(([label, value, key]) => (
          <div key={key} className="rounded-2xl border border-white/10 bg-white/[0.035] p-4">
            <div className="mb-2 flex items-center justify-between gap-3">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-zinc-500">{label}</p>
              <button
                type="button"
                onClick={() => copyValue(key, value)}
                className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-xs font-bold text-white"
              >
                <Copy className="h-3.5 w-3.5" />{copied === key ? "Copied" : "Copy"}
              </button>
            </div>
            <p className="break-all rounded-xl bg-black/30 px-3 py-3 font-mono text-sm text-zinc-200">{value}</p>
          </div>
        ))}

        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-2xl bg-white/[0.035] p-4">
            <p className="text-sm text-zinc-500">Last signal received</p>
            <p className="mt-2 text-sm font-bold text-white">
              {new Date(event.livestream.lastSignalReceivedAt).toLocaleString()}
            </p>
          </div>
          <div className="rounded-2xl bg-white/[0.035] p-4">
            <p className="text-sm text-zinc-500">OBS setup note</p>
            <p className="mt-2 text-sm font-bold text-white">Use Custom RTMP Server and paste these values.</p>
          </div>
        </div>

        <div className="rounded-2xl border border-yellow-400/20 bg-yellow-400/10 p-4 text-sm leading-6 text-yellow-100">
          <div className="flex gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
            <span>Do not share your stream key. Regenerate it immediately if exposed.</span>
          </div>
        </div>

        <ActionButton
          type="button"
          onClick={() => setStreamKey(`murika_${event.id}_${Math.random().toString(36).slice(2, 8).toUpperCase()}`)}
        >
          <RefreshCw className="h-4 w-4" />Regenerate Stream Key
        </ActionButton>
      </div>
    </DataCard>
  );
}
