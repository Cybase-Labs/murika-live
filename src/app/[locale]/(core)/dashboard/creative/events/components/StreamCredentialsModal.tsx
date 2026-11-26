"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useLocale } from "next-intl";
import { AlertTriangle, Copy, ExternalLink, Loader2, RefreshCw, X } from "lucide-react";
import toast from "react-hot-toast";
import { getLivestreamEventInfo, regenerateStreamKey, syncStreamStatus } from "@/services/events";

type CredentialEvent = {
  id: string;
  title: string;
};

type StreamCredentials = {
  streamId: string;
  streamKey: string;
  rtmpUrl: string;
  appStatus: string;
};

type StreamCredentialsModalProps = {
  event: CredentialEvent | null;
  onClose: () => void;
};

function getErrorMessage(error: any) {
  return error?.response?.data?.message || error?.message || "Could not load stream credentials.";
}

function readCredentials(stream: any): StreamCredentials {
  return {
    streamId: stream?.id || "",
    streamKey: stream?.ingest?.rtmp?.streamKey || stream?.streamKey || "",
    rtmpUrl: stream?.ingest?.rtmp?.url || stream?.rtmpUrl || "",
    appStatus: stream?.appStatus || stream?.status || "scheduled",
  };
}

function CredentialRow({
  label,
  value,
  loading,
  onCopy,
}: {
  label: string;
  value: string;
  loading: boolean;
  onCopy: () => void;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
      <div className="mb-2 flex items-center justify-between gap-3">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-zinc-500">{label}</p>
        <button
          type="button"
          disabled={!value || loading}
          onClick={onCopy}
          className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-xs font-bold text-white transition hover:bg-white/[0.09] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Copy className="h-3.5 w-3.5" />
          Copy
        </button>
      </div>
      <p className="break-all rounded-xl bg-black/30 px-3 py-3 font-mono text-sm text-zinc-200">
        {loading ? "Loading…" : value || "Not provided by the backend"}
      </p>
    </div>
  );
}

export default function StreamCredentialsModal({ event, onClose }: StreamCredentialsModalProps) {
  const locale = useLocale();
  const [credentials, setCredentials] = useState<StreamCredentials | null>(null);
  const [loading, setLoading] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState("");

  const loadCredentials = useCallback(async () => {
    if (!event) return;
    setLoading(true);
    setError("");
    try {
      const eventInfo = await getLivestreamEventInfo(event.id);
      const stream = eventInfo?.livestream || eventInfo?.liveStream;
      if (!stream) throw new Error("No livestream is configured for this event.");
      setCredentials(readCredentials(stream));
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, [event]);

  useEffect(() => {
    setCredentials(null);
    void loadCredentials();
  }, [loadCredentials]);

  if (!event) return null;

  const copyValue = async (label: string, value: string) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} copied`);
    } catch {
      toast.error(`Could not copy ${label.toLowerCase()}.`);
    }
  };

  const isLiveStatus = ["live", "active"].includes(
    String(credentials?.appStatus || "").toLowerCase()
  );

  const handleSyncStatus = async () => {
    if (!credentials?.streamId || syncing) return;
    setSyncing(true);
    try {
      const result = await syncStreamStatus(credentials.streamId);
      await loadCredentials();
      const nextStatus = result?.appStatus || result?.status;
      if (nextStatus === "live" || nextStatus === "active") {
        toast.success("Stream status synced — you're live.");
      } else {
        toast.success(`Status synced: ${String(nextStatus || "updated").replace("_", " ")}.`);
      }
    } catch (syncError) {
      toast.error(getErrorMessage(syncError));
    } finally {
      setSyncing(false);
    }
  };

  const handleRegenerate = async () => {
    if (!credentials?.streamId || regenerating) return;
    if (!window.confirm("The current key will stop working and any active broadcast will disconnect. Continue?")) {
      return;
    }

    setRegenerating(true);
    try {
      const result = await regenerateStreamKey(credentials.streamId);
      const next = readCredentials(result);
      if (!next.streamKey) throw new Error("The backend did not return a new stream key.");
      setCredentials((current) =>
        current
          ? {
              ...current,
              streamId: next.streamId || current.streamId,
              streamKey: next.streamKey,
              rtmpUrl: next.rtmpUrl || current.rtmpUrl,
            }
          : next,
      );
      toast.success("Stream key regenerated. Update your encoder before broadcasting again.");
    } catch (rotateError) {
      toast.error(getErrorMessage(rotateError));
    } finally {
      setRegenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 px-4 py-6">
      <button
        type="button"
        aria-label="Close stream credentials"
        className="absolute inset-0 cursor-default"
        onClick={onClose}
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="stream-credentials-title"
        className="relative w-full max-w-2xl rounded-[28px] border border-white/10 bg-[#12121b] p-5 shadow-2xl shadow-black/40 md:p-6"
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
              Stream credentials
            </p>
            <h2 id="stream-credentials-title" className="mt-2 text-2xl font-bold text-white [letter-spacing:0!important] [text-transform:none!important]">
              {event.title}
            </h2>
            <p className="mt-2 text-sm text-zinc-400">
              Copy the server URL and backend-generated key into OBS or another RTMP encoder.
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

        {credentials && (
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                isLiveStatus
                  ? "bg-emerald-400/15 text-emerald-300"
                  : "bg-white/[0.06] text-zinc-300"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isLiveStatus ? "animate-pulse bg-emerald-400" : "bg-zinc-500"
                }`}
              />
              {isLiveStatus ? "Live" : String(credentials.appStatus || "scheduled").replace("_", " ")}
            </span>
            <button
              type="button"
              onClick={handleSyncStatus}
              disabled={syncing || loading}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-xs font-bold text-zinc-300 transition hover:bg-white/[0.09] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {syncing ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <RefreshCw className="h-3 w-3" />
              )}
              Sync status
            </button>
          </div>
        )}

        {loading && (
          <p className="mb-4 flex items-center gap-2 text-sm text-zinc-400">
            <Loader2 className="h-4 w-4 animate-spin" />
            Fetching credentials securely…
          </p>
        )}
        {error && (
          <p role="alert" className="mb-4 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-100">
            {error}
          </p>
        )}

        <div className="space-y-4">
          <CredentialRow
            label="RTMP server URL"
            value={credentials?.rtmpUrl ?? ""}
            loading={loading}
            onCopy={() => copyValue("RTMP server URL", credentials?.rtmpUrl ?? "")}
          />
          <CredentialRow
            label="Stream key"
            value={credentials?.streamKey ?? ""}
            loading={loading}
            onCopy={() => copyValue("Stream key", credentials?.streamKey ?? "")}
          />
        </div>
        {credentials && (!credentials.rtmpUrl || !credentials.streamKey) && (
          <p role="alert" className="mt-4 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-100">
            The backend has not returned a complete ingest URL and key. Check the Mux stream configuration before broadcasting.
          </p>
        )}

        <div className="mt-5 rounded-2xl border border-yellow-400/20 bg-yellow-400/10 p-4">
          <div className="flex gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-yellow-200" />
            <p className="text-sm leading-6 text-yellow-100">
              Keep this key private. Regenerating it invalidates the current key and disconnects an active broadcast.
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
          {credentials?.streamId && (
            <button
              type="button"
              onClick={handleRegenerate}
              disabled={regenerating || loading}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-3 text-sm font-bold text-white transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {regenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
              Regenerate stream key
            </button>
          )}
          {isLiveStatus && (
            <Link
              href={`/${locale}/browse/events/${event.id}/player?autoplay=1`}
              onClick={onClose}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm font-bold text-white transition hover:bg-white/[0.09]"
            >
              <ExternalLink className="h-4 w-4" />
              View live stream
            </Link>
          )}
        </div>
      </section>
    </div>
  );
}
