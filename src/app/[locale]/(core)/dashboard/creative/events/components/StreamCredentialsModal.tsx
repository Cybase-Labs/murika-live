"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Copy, RefreshCw, X } from "lucide-react";
import type { DashboardEvent } from "@/lib/dashboard/mock-events";

type StreamCredentialsModalProps = {
  event: DashboardEvent | null;
  onClose: () => void;
};

function CredentialRow({
  label,
  value,
  onCopy,
  copied,
}: {
  label: string;
  value: string;
  onCopy: () => void;
  copied: boolean;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
      <div className="mb-2 flex items-center justify-between gap-3">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-zinc-500">{label}</p>
        <button
          type="button"
          onClick={onCopy}
          className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-xs font-bold text-white transition hover:bg-white/[0.09]"
        >
          <Copy className="h-3.5 w-3.5" />
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <p className="break-all rounded-xl bg-black/30 px-3 py-3 font-mono text-sm text-zinc-200">
        {value}
      </p>
    </div>
  );
}

export default function StreamCredentialsModal({ event, onClose }: StreamCredentialsModalProps) {
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [streamKey, setStreamKey] = useState("");

  useEffect(() => {
    setStreamKey(event?.stream.streamKey ?? "");
    setCopiedField(null);
  }, [event]);

  if (!event) return null;

  const copyValue = async (field: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 1600);
    } catch {
      setCopiedField(null);
    }
  };

  const regenerateStreamKey = () => {
    const randomSegment = Math.random().toString(36).slice(2, 8).toUpperCase();
    setStreamKey(`murika_${event.id}_${randomSegment}`);
    setCopiedField(null);
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 px-4 py-6 backdrop-blur-sm">
      <button
        type="button"
        aria-label="Close stream credentials"
        className="absolute inset-0 cursor-default"
        onClick={onClose}
      />
      <section className="relative w-full max-w-2xl rounded-[28px] border border-white/10 bg-[#12121b] p-5 shadow-2xl shadow-black/40 md:p-6">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
              Stream credentials
            </p>
            <h2 className="mt-2 text-2xl font-bold text-white [letter-spacing:0!important] [text-transform:none!important]">
              {event.title}
            </h2>
            <p className="mt-2 text-sm text-zinc-400">
              Use these values in OBS or another RTMP encoder.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl border border-white/10 bg-white/[0.05] text-zinc-300 transition hover:text-white"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4">
          <CredentialRow
            label="RTMP Server URL"
            value={event.stream.rtmpUrl}
            copied={copiedField === "rtmpUrl"}
            onCopy={() => copyValue("rtmpUrl", event.stream.rtmpUrl)}
          />
          <CredentialRow
            label="Stream Key"
            value={streamKey}
            copied={copiedField === "streamKey"}
            onCopy={() => copyValue("streamKey", streamKey)}
          />
        </div>

        <div className="mt-5 rounded-2xl border border-yellow-400/20 bg-yellow-400/10 p-4">
          <div className="flex gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-yellow-200" />
            <p className="text-sm leading-6 text-yellow-100">
              Do not share your stream key. Anyone with this key can broadcast to this event.
              Regenerate it immediately if you suspect it has been exposed.
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl border border-white/10 px-4 py-3 text-sm font-bold text-zinc-200 transition hover:bg-white/[0.05] hover:text-white"
          >
            Close
          </button>
          <button
            type="button"
            onClick={regenerateStreamKey}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-3 text-sm font-bold text-white transition hover:bg-primary/90"
          >
            <RefreshCw className="h-4 w-4" />
            Regenerate Stream Key
          </button>
        </div>
      </section>
    </div>
  );
}
