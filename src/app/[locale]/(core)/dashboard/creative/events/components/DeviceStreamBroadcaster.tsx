"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, Loader2, Monitor, Square, Wifi } from "lucide-react";
import { io, type Socket } from "socket.io-client";
import toast from "react-hot-toast";
import { getAuthToken } from "@/services/auth";
import { getDeviceBroadcastSocketUrl } from "@/services/device-broadcast-socket";

type BroadcasterState = "idle" | "requesting" | "connecting" | "live" | "stopping" | "error";

type DeviceStreamBroadcasterProps = {
  streamId: string;
  onBroadcastingChange?: (live: boolean) => void;
};

const MIME_CANDIDATES = [
  "video/webm;codecs=vp8,opus",
  "video/webm;codecs=vp9,opus",
  "video/webm;codecs=h264,opus",
  "video/webm",
  "video/mp4",
];

function pickMimeType() {
  if (typeof MediaRecorder === "undefined") return "";
  return MIME_CANDIDATES.find((type) => MediaRecorder.isTypeSupported(type)) || "";
}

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

function waitForSocketConnect(socket: Socket) {
  return new Promise<void>((resolve, reject) => {
    if (socket.connected) {
      resolve();
      return;
    }

    const finish = (error?: Error) => {
      window.clearTimeout(timer);
      socket.off("connect", handleConnect);
      socket.off("connect_error", handleError);
      error ? reject(error) : resolve();
    };
    const handleConnect = () => finish();
    const handleError = () =>
      finish(new Error("Could not reach the Murika streaming relay. Check your connection and try again."));
    const timer = window.setTimeout(
      () => finish(new Error("Connecting to the streaming relay timed out. Please try again.")),
      15000,
    );

    socket.once("connect", handleConnect);
    socket.once("connect_error", handleError);
  });
}

function waitForBroadcastStart(socket: Socket, streamId: string) {
  return new Promise<void>((resolve, reject) => {
    const finish = (error?: Error) => {
      window.clearTimeout(timer);
      socket.off("device-broadcast:started", handleStarted);
      socket.off("device-broadcast:error", handleError);
      socket.off("disconnect", handleDisconnect);
      error ? reject(error) : resolve();
    };
    const handleStarted = (payload?: { streamId?: string }) => {
      if (payload?.streamId && payload.streamId !== streamId) return;
      finish();
    };
    const handleError = (payload?: { message?: string }) =>
      finish(new Error(payload?.message || "The streaming relay could not start."));
    const handleDisconnect = () =>
      finish(new Error("The streaming relay disconnected before the broadcast started."));
    const timer = window.setTimeout(
      () => finish(new Error("The streaming relay did not respond. Please try again.")),
      20000,
    );

    socket.on("device-broadcast:started", handleStarted);
    socket.on("device-broadcast:error", handleError);
    socket.on("disconnect", handleDisconnect);
    socket.emit("device-broadcast:start", { streamId });
  });
}

export default function DeviceStreamBroadcaster({
  streamId,
  onBroadcastingChange,
}: DeviceStreamBroadcasterProps) {
  const [state, setState] = useState<BroadcasterState>("idle");
  const [error, setError] = useState("");
  const previewRef = useRef<HTMLVideoElement>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const chunkQueueRef = useRef<Promise<void>>(Promise.resolve());
  const failureHandledRef = useRef(false);
  const stoppingRef = useRef(false);
  const onBroadcastingChangeRef = useRef(onBroadcastingChange);

  useEffect(() => {
    onBroadcastingChangeRef.current = onBroadcastingChange;
  }, [onBroadcastingChange]);

  const releaseMedia = useCallback(() => {
    mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
    mediaStreamRef.current = null;

    if (previewRef.current) {
      previewRef.current.srcObject = null;
    }
  }, []);

  const stopRecorder = useCallback(async () => {
    const recorder = recorderRef.current;
    recorderRef.current = null;
    if (!recorder || recorder.state === "inactive") return;

    await new Promise<void>((resolve) => {
      const finish = () => resolve();
      recorder.addEventListener("stop", finish, { once: true });
      window.setTimeout(finish, 2000);
      try {
        recorder.stop();
      } catch {
        finish();
      }
    });

    await chunkQueueRef.current.catch(() => undefined);
  }, []);

  const disconnectSocket = useCallback(() => {
    const socket = socketRef.current;
    socketRef.current = null;
    if (!socket) return;
    socket.removeAllListeners();
    socket.disconnect();
  }, []);

  const handleFatalError = useCallback(
    async (message: string) => {
      if (failureHandledRef.current) return;
      failureHandledRef.current = true;
      stoppingRef.current = true;
      await stopRecorder();
      disconnectSocket();
      releaseMedia();
      onBroadcastingChangeRef.current?.(false);
      setError(message);
      setState("error");
      stoppingRef.current = false;
    },
    [disconnectSocket, releaseMedia, stopRecorder],
  );

  useEffect(() => {
    return () => {
      stoppingRef.current = true;
      const socket = socketRef.current;
      socketRef.current = null;
      if (socket) {
        socket.emit("device-broadcast:stop");
        socket.removeAllListeners();
        socket.disconnect();
      }
      const recorder = recorderRef.current;
      recorderRef.current = null;
      if (recorder && recorder.state !== "inactive") {
        try {
          recorder.stop();
        } catch {
          // Ignore stop errors during unmount.
        }
      }
      releaseMedia();
      onBroadcastingChangeRef.current?.(false);
    };
  }, [releaseMedia]);

  const startBroadcast = async () => {
    if (!streamId) {
      setError("This event does not have a livestream yet. Sync stream status or set up the livestream first.");
      setState("error");
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError(
        "This browser cannot capture camera and microphone media. Use a recent version of Chrome, Edge, Firefox, or Safari over HTTPS or localhost.",
      );
      setState("error");
      return;
    }

    const token = getAuthToken();
    if (!token) {
      setError("Your session expired. Sign in again before broadcasting.");
      setState("error");
      return;
    }

    const mimeType = pickMimeType();
    if (!mimeType) {
      setError("This browser cannot encode a livestream format. Update your browser and try again.");
      setState("error");
      return;
    }

    setError("");
    failureHandledRef.current = false;
    stoppingRef.current = false;
    chunkQueueRef.current = Promise.resolve();
    setState("requesting");

    let mediaStream: MediaStream | null = null;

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

      const socket = io(getDeviceBroadcastSocketUrl(), {
        transports: ["websocket"],
        auth: { token },
        reconnection: false,
        timeout: 15000,
      });
      socketRef.current = socket;

      await waitForSocketConnect(socket);
      await waitForBroadcastStart(socket, streamId);

      const recorder = new MediaRecorder(mediaStream, {
        mimeType,
        videoBitsPerSecond: 2_500_000,
        audioBitsPerSecond: 128_000,
      });
      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (!event.data?.size) return;
        chunkQueueRef.current = chunkQueueRef.current
          .then(async () => {
            const activeSocket = socketRef.current;
            if (!activeSocket?.connected) return;
            activeSocket.emit("device-broadcast:chunk", await event.data.arrayBuffer());
          })
          .catch(() => undefined);
      };

      recorder.onerror = () => {
        void handleFatalError("The browser stopped recording. Check your camera and start again.");
      };

      socket.on("device-broadcast:error", (payload?: { message?: string }) => {
        if (stoppingRef.current) return;
        void handleFatalError(payload?.message || "The streaming relay reported an error.");
      });

      socket.on("disconnect", (reason) => {
        if (stoppingRef.current) return;
        void handleFatalError(
          reason === "io server disconnect"
            ? "The streaming relay closed your session. Sign in and start again."
            : "The connection to the streaming relay was lost. Check your network and start again.",
        );
      });

      recorder.start(1000);
      setState("live");
      onBroadcastingChangeRef.current?.(true);
      toast.success("You're live!");
    } catch (startError) {
      await handleFatalError(describeMediaError(startError));
    }
  };

  const stopBroadcast = async () => {
    setState("stopping");
    stoppingRef.current = true;
    await stopRecorder();
    const socket = socketRef.current;
    if (socket?.connected) {
      socket.emit("device-broadcast:stop");
      await new Promise((resolve) => window.setTimeout(resolve, 250));
    }
    disconnectSocket();
    releaseMedia();
    onBroadcastingChangeRef.current?.(false);
    setState("idle");
    setError("");
    toast.success("Broadcast stopped.");
    stoppingRef.current = false;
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
            Uses your camera and microphone and sends the stream securely through Murika&apos;s relay to the live
            channel. No extra software needed.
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
        <p
          role="alert"
          className="rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-600 dark:text-red-300"
        >
          {error}
        </p>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-5 text-text-muted">
          Allow camera and microphone access when prompted. Keep this tab open on a stable connection while
          broadcasting.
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
