"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, Loader2, Monitor, Square, Wifi } from "lucide-react";
import toast from "react-hot-toast";
import { buildMuxWhipUrl } from "@/services/events";

type BroadcasterState = "idle" | "requesting" | "connecting" | "live" | "stopping" | "error";

type DeviceStreamBroadcasterProps = {
  streamKey: string;
  onBroadcastingChange?: (live: boolean) => void;
};

function describeMediaError(error: any) {
  const name = String(error?.name || "");
  if (name === "NotAllowedError" || name === "PermissionDeniedError") {
    return "Camera and microphone access was denied. Allow access in your browser settings and try again.";
  }
  if (name === "NotFoundError" || name === "DevicesNotFoundError") {
    return "No camera or microphone was found on this device.";
  }
  if (name === "NotReadableError" || name === "TrackStartError") {
    return "Your camera or microphone is already in use by another app. Close it and try again.";
  }
  if (name === "OverconstrainedError") {
    return "Your camera does not support the requested video settings.";
  }
  return error?.message || "Could not start the broadcast. Please try again.";
}

function waitForIceGathering(pc: RTCPeerConnection, timeoutMs = 4000) {
  return new Promise<void>((resolve) => {
    if (pc.iceGatheringState === "complete") {
      resolve();
      return;
    }

    const finish = () => {
      pc.removeEventListener("icegatheringstatechange", handleChange);
      window.clearTimeout(timer);
      resolve();
    };

    const handleChange = () => {
      if (pc.iceGatheringState === "complete") finish();
    };

    const timer = window.setTimeout(finish, timeoutMs);
    pc.addEventListener("icegatheringstatechange", handleChange);
  });
}

export default function DeviceStreamBroadcaster({
  streamKey,
  onBroadcastingChange,
}: DeviceStreamBroadcasterProps) {
  const [state, setState] = useState<BroadcasterState>("idle");
  const [error, setError] = useState("");
  const previewRef = useRef<HTMLVideoElement>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const resourceUrlRef = useRef("");
  const onBroadcastingChangeRef = useRef(onBroadcastingChange);

  useEffect(() => {
    onBroadcastingChangeRef.current = onBroadcastingChange;
  }, [onBroadcastingChange]);

  const releaseMedia = useCallback(async () => {
    mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
    mediaStreamRef.current = null;

    if (peerConnectionRef.current) {
      try {
        peerConnectionRef.current.close();
      } catch {
        // Ignore close errors.
      }
      peerConnectionRef.current = null;
    }

    if (previewRef.current) {
      previewRef.current.srcObject = null;
    }

    const resourceUrl = resourceUrlRef.current;
    resourceUrlRef.current = "";
    if (resourceUrl) {
      try {
        await fetch("/api/v1/events/whip-offer", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ resourceUrl }),
        });
      } catch {
        // Mux stops the stream once the WebRTC session closes.
      }
    }
  }, []);

  useEffect(() => {
    return () => {
      void releaseMedia();
      onBroadcastingChangeRef.current?.(false);
    };
  }, [releaseMedia]);

  const startBroadcast = async () => {
    if (!streamKey) {
      setError("This event does not have a stream key yet. Sync stream status or set up the livestream first.");
      setState("error");
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof RTCPeerConnection === "undefined") {
      setError("This browser cannot broadcast from a device. Use a recent version of Chrome, Edge, Safari, or Firefox over HTTPS.");
      setState("error");
      return;
    }

    setError("");
    setState("requesting");

    let mediaStream: MediaStream | null = null;
    let pc: RTCPeerConnection | null = null;

    try {
      mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 30 },
          facingMode: "user",
        },
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
        },
      });
      mediaStreamRef.current = mediaStream;

      if (previewRef.current) {
        previewRef.current.srcObject = mediaStream;
        await previewRef.current.play().catch(() => undefined);
      }

      setState("connecting");

      pc = new RTCPeerConnection({ iceServers: [] });
      peerConnectionRef.current = pc;
      mediaStream.getTracks().forEach((track) => pc!.addTrack(track, mediaStream!));

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await waitForIceGathering(pc);

      const sdp = pc.localDescription?.sdp || offer.sdp || "";
      const response = await fetch("/api/v1/events/whip-offer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ingestUrl: buildMuxWhipUrl(streamKey), sdp }),
      });

      if (!response.ok) {
        const raw = await response.text().catch(() => "");
        let message = "";
        try {
          message = JSON.parse(raw)?.message || "";
        } catch {
          message = raw;
        }
        throw new Error(message || `Broadcast failed to start (${response.status}).`);
      }

      const answerSdp = await response.text();
      if (!answerSdp.includes("v=0")) {
        throw new Error("The live-stream service returned an invalid session answer.");
      }

      await pc.setRemoteDescription({ type: "answer", sdp: answerSdp });
      resourceUrlRef.current = response.headers.get("x-whip-location") || "";

      pc.onconnectionstatechange = () => {
        const connectionState = pc?.connectionState;
        if (connectionState === "failed" || connectionState === "closed") {
          void releaseMedia().finally(() => {
            onBroadcastingChangeRef.current?.(false);
            setError("The broadcast connection was lost. Check your network and start again.");
            setState("error");
          });
        }
      };

      setState("live");
      onBroadcastingChangeRef.current?.(true);
      toast.success("You're live!");
    } catch (startError: any) {
      if (peerConnectionRef.current) {
        try {
          peerConnectionRef.current.close();
        } catch {
          // Ignore close errors.
        }
        peerConnectionRef.current = null;
      }
      mediaStreamRef.current = mediaStream;
      await releaseMedia();
      onBroadcastingChangeRef.current?.(false);
      setError(describeMediaError(startError));
      setState("error");
    }
  };

  const stopBroadcast = async () => {
    setState("stopping");
    await releaseMedia();
    onBroadcastingChangeRef.current?.(false);
    setState("idle");
    setError("");
    toast.success("Broadcast stopped.");
  };

  const busy = state === "requesting" || state === "connecting" || state === "stopping";
  const live = state === "live";
  const stopping = state === "stopping";
  const showStopButton = live || stopping;

  return (
    <section className="space-y-4 rounded-2xl border border-border bg-background-elevated p-4">
      <div className="flex items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary">
          <Monitor className="h-5 w-5" />
        </span>
        <div>
          <h3 className="font-semibold text-text">Broadcast from this device</h3>
          <p className="mt-1 text-sm leading-6 text-text-muted">
            Uses your camera and microphone to broadcast directly from this browser. No extra software needed.
          </p>
        </div>
      </div>

      <div className="relative aspect-video overflow-hidden rounded-2xl border border-border bg-black">
        <video
          ref={previewRef}
          muted
          autoPlay
          playsInline
          className={`h-full w-full object-cover ${live || state === "connecting" ? "opacity-100" : "opacity-0"}`}
        />
        {!live && state !== "connecting" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white/60">
            <Camera className="h-9 w-9" />
            <p className="text-sm font-semibold">
              {state === "requesting" ? "Waiting for camera permission…" : "Camera preview appears here"}
            </p>
          </div>
        )}
        {live && (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-red-600 px-3 py-1 text-xs font-bold text-white shadow-lg">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
            Live
          </span>
        )}
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-600 dark:text-red-300">
          {error}
        </p>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-5 text-text-muted">
          Allow camera and microphone access when prompted. Keep this tab open while broadcasting.
        </p>
        {showStopButton ? (
          <button
            type="button"
            onClick={() => void stopBroadcast()}
            disabled={stopping}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-2.5 text-sm font-bold text-red-600 transition hover:bg-red-400/20 disabled:cursor-not-allowed disabled:opacity-50 dark:text-red-300"
          >
            {stopping ? <Loader2 className="h-4 w-4 animate-spin" /> : <Square className="h-4 w-4" />}
            Stop broadcast
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void startBroadcast()}
            disabled={busy}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wifi className="h-4 w-4" />}
            {state === "requesting"
              ? "Requesting access…"
              : state === "connecting"
                ? "Connecting…"
                : "Start broadcasting"}
          </button>
        )}
      </div>
    </section>
  );
}
