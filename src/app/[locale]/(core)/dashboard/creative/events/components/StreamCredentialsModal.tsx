"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useLocale } from "next-intl";
import { AlertTriangle, Copy, ExternalLink, Loader2, Monitor, RefreshCw, Smartphone, X } from "lucide-react";
import toast from "react-hot-toast";
import { getLivestreamEventInfo, regenerateStreamKey, setupLivestream, syncStreamStatus } from "@/services/events";
import DeviceStreamBroadcaster from "./DeviceStreamBroadcaster";

type StreamSource = "device" | "app";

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
  initialSource?: StreamSource;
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
    <div className="rounded-2xl border border-border bg-background-elevated p-4">
      <div className="mb-2 flex items-center justify-between gap-3">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-text-muted">{label}</p>
        <button
          type="button"
          disabled={!value || loading}
          onClick={onCopy}
          className="inline-flex items-center gap-2 rounded-xl border border-border bg-background-card px-3 py-2 text-xs font-bold text-text transition hover:bg-border-subtle disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Copy className="h-3.5 w-3.5" />
          Copy
        </button>
      </div>
      <p className="break-all rounded-xl border border-border-subtle bg-background-card px-3 py-3 font-mono text-sm text-text">
        {loading ? "Loading…" : value || "Not provided by the backend"}
      </p>
    </div>
  );
}

export default function StreamCredentialsModal({
  event,
  initialSource = "device",
  onClose,
}: StreamCredentialsModalProps) {
  const locale = useLocale();
  const [source, setSource] = useState<StreamSource>(initialSource);
  const [credentials, setCredentials] = useState<StreamCredentials | null>(null);
  const [loading, setLoading] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState("");
  const [deviceLive, setDeviceLive] = useState(false);

  const loadCredentials = useCallback(async () => {
    if (!event) return;
    setLoading(true);
    setError("");
    try {
      let eventInfo = await getLivestreamEventInfo(event.id);
      let stream = eventInfo?.livestream || eventInfo?.liveStream;
      if (!stream) {
        const setupResult = await setupLivestream(event.id);
        const refreshedInfo = await getLivestreamEventInfo(event.id);
        eventInfo = refreshedInfo || eventInfo;
        stream =
          eventInfo?.livestream ||
          eventInfo?.liveStream ||
          setupResult?.data?.data?.livestream ||
          setupResult?.data?.livestream ||
          setupResult?.livestream ||
          setupResult?.data?.data ||
          setupResult?.data ||
          setupResult;
      }
      if (!stream) throw new Error("Could not prepare the livestream credentials.");
      setCredentials(readCredentials(stream));
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, [event]);

  useEffect(() => {
    setSource(initialSource);
  }, [event?.id, initialSource]);

  useEffect(() => {
    setCredentials(null);
    setError("");
    void loadCredentials();
  }, [loadCredentials]);

  if (!event || typeof document === "undefined") return null;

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

  return createPortal(
    <div className="fixed inset-0 z-[100] overflow-y-auto bg-black/75 backdrop-blur-md">
      <button
        type="button"
        aria-label="Close stream credentials"
        className="fixed inset-0 cursor-default"
        onClick={onClose}
      />
      <div className="relative flex min-h-full items-center justify-center px-4 py-6">
        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby="stream-credentials-title"
          className="relative my-auto w-full max-w-2xl rounded-[24px] border border-border bg-background-card p-5 shadow-[0_24px_70px_-24px_rgba(16,24,40,0.55)] md:p-6"
        >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
              Go live
            </p>
            <h2 id="stream-credentials-title" className="mt-2 text-2xl font-semibold text-text">
              {event.title}
            </h2>
            <p className="mt-2 text-sm text-text-muted">
              Choose whether to broadcast from this device or use a streaming app.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl border border-border bg-background-elevated text-text-secondary transition hover:bg-border-subtle hover:text-text"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-5 grid gap-3 sm:grid-cols-2" role="tablist" aria-label="Streaming method">
          <button
            type="button"
            role="tab"
            id="device-stream-tab"
            aria-selected={source === "device"}
            aria-controls="stream-source-panel"
            onClick={() => setSource("device")}
            className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition ${source === "device" ? "border-primary bg-primary/5" : "border-border bg-background-elevated hover:border-primary/40"}`}
          >
            <Monitor className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <span>
              <span className="block text-sm font-semibold text-text">Use this device</span>
              <span className="mt-1 block text-xs leading-5 text-text-muted">Broadcast with your camera and microphone right from this browser.</span>
            </span>
          </button>
          <button
            type="button"
            role="tab"
            id="app-stream-tab"
            aria-selected={source === "app"}
            aria-controls="stream-source-panel"
            onClick={() => setSource("app")}
            className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition ${source === "app" ? "border-primary bg-primary/5" : "border-border bg-background-elevated hover:border-primary/40"}`}
          >
            <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <span>
              <span className="block text-sm font-semibold text-text">Use another app</span>
              <span className="mt-1 block text-xs leading-5 text-text-muted">Connect an RTMP streaming app with your credentials.</span>
            </span>
          </button>
        </div>

        <div
          id="stream-source-panel"
          role="tabpanel"
          aria-labelledby={source === "device" ? "device-stream-tab" : "app-stream-tab"}
        >
          {source === "device" ? (
            loading && !credentials ? (
              <p className="flex items-center gap-2 rounded-2xl border border-border bg-background-elevated p-4 text-sm text-text-muted">
                <Loader2 className="h-4 w-4 animate-spin" />
                Preparing your stream…
              </p>
            ) : error ? (
              <p role="alert" className="rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-600 dark:text-red-300">
                {error}
              </p>
            ) : credentials?.streamId ? (
              <DeviceStreamBroadcaster
                streamId={credentials.streamId}
                onBroadcastingChange={setDeviceLive}
              />
            ) : (
              <p role="alert" className="rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-600 dark:text-red-300">
                This event does not have a stream key yet. Sync stream status or set up the livestream before broadcasting.
              </p>
            )
          ) : (
            <>
        {credentials && (
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                isLiveStatus
                  ? "bg-emerald-400/15 text-emerald-600 dark:text-emerald-300"
                  : "border border-border bg-background-elevated text-text-secondary"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isLiveStatus ? "animate-pulse bg-emerald-400" : "bg-text-muted"
                }`}
              />
              {isLiveStatus ? "Live" : String(credentials.appStatus || "scheduled").replace("_", " ")}
            </span>
            <button
              type="button"
              onClick={handleSyncStatus}
              disabled={syncing || loading}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background-elevated px-3 py-1 text-xs font-bold text-text-secondary transition hover:bg-border-subtle hover:text-text disabled:cursor-not-allowed disabled:opacity-50"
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
          <p className="mb-4 flex items-center gap-2 text-sm text-text-muted">
            <Loader2 className="h-4 w-4 animate-spin" />
            Fetching credentials securely…
          </p>
        )}
        {error && (
          <p role="alert" className="mb-4 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-600 dark:text-red-300">
            {error}
          </p>
        )}

        <div className="space-y-4">
          <div className="rounded-2xl border border-border bg-background-elevated p-4">
            <p className="text-sm font-semibold text-text">Apps you can use</p>
            <p className="mt-1 text-sm leading-6 text-text-muted">OBS Studio, Streamlabs, Wirecast, XSplit, or vMix.</p>
            <p className="mt-1 text-xs leading-5 text-text-muted">Choose RTMP/custom streaming in the app, then enter the server URL and stream key below.</p>
          </div>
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
          <p role="alert" className="mt-4 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-600 dark:text-red-300">
            The backend has not returned a complete ingest URL and key. Check the Mux stream configuration before broadcasting.
          </p>
        )}

        <div className="mt-5 rounded-2xl border border-yellow-400/20 bg-yellow-400/10 p-4">
          <div className="flex gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-yellow-600 dark:text-yellow-300" />
            <p className="text-sm leading-6 text-yellow-700 dark:text-yellow-200">
              Keep this key private. Regenerating it invalidates the current key and disconnects an active broadcast.
            </p>
          </div>
        </div>
            </>
          )}
        </div>

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-background-elevated px-4 py-2.5 text-sm font-semibold text-text transition hover:bg-border-subtle"
          >
            Close
          </button>
          {credentials?.streamId && !deviceLive && (
            <button
              type="button"
              onClick={handleRegenerate}
              disabled={regenerating || loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {regenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
              Regenerate stream key
            </button>
          )}
          {(source === "app" ? isLiveStatus : deviceLive) && (
            <Link
              href={`/${locale}/browse/streams/${credentials.streamId}/player?autoplay=1&eventId=${encodeURIComponent(event.id)}`}
              onClick={onClose}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-background-elevated px-4 py-2.5 text-sm font-semibold text-text transition hover:bg-border-subtle"
            >
              <ExternalLink className="h-4 w-4" />
              View live stream
            </Link>
          )}
        </div>
        </section>
      </div>
    </div>,
    document.body,
  );
}
