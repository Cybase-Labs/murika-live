"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, Loader2, Monitor, Square, Wifi } from "lucide-react";
import { io, type Socket } from "socket.io-client";
import toast from "react-hot-toast";
import { getAuthToken } from "@/services/auth";
import { getDeviceBroadcastSocketUrl } from "@/services/device-broadcast-socket";

type BroadcasterState =
  | "idle"
  | "requesting"
  | "connecting"
  | "live"
  | "reconnecting"
  | "stopping"
  | "error";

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

function createFatalRelayError(message: string) {
  return Object.assign(new Error(message), { fatal: true });
}

function createRetryableRelayError(message: string) {
  return Object.assign(new Error(message), { retryable: true });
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
      socket.off("device-broadcast:error", handleError);
      error ? reject(error) : resolve();
    };
    const handleConnect = () => finish();
    const handleError = (payload?: { message?: string }) =>
      finish(
        createFatalRelayError(payload?.message || "The streaming relay could not start."),
      );
    const timer = window.setTimeout(
      () =>
        finish(
          new Error(
            "Could not reach the Murika streaming relay. Check your connection and try again.",
          ),
        ),
      30000,
    );

    socket.once("connect", handleConnect);
    socket.once("device-broadcast:error", handleError);
  });
}

function waitForBroadcastStart(socket: Socket, streamId: string, mimeType: string) {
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
      finish(
        createFatalRelayError(payload?.message || "The streaming relay could not start."),
      );
    const handleDisconnect = () =>
      finish(
        createRetryableRelayError(
          "The streaming relay disconnected before the broadcast started.",
        ),
      );
    const timer = window.setTimeout(
      () =>
        finish(
          createRetryableRelayError("The streaming relay did not respond. Retrying…"),
        ),
      20000,
    );

    socket.on("device-broadcast:started", handleStarted);
    socket.on("device-broadcast:error", handleError);
    socket.on("disconnect", handleDisconnect);
    socket.emit("device-broadcast:start", { streamId, mimeType });
  });
}

export default function DeviceStreamBroadcaster({
  streamId,
  onBroadcastingChange,
}: DeviceStreamBroadcasterProps) {
  const [state, setState] = useState<BroadcasterState>("requesting");
  const [error, setError] = useState("");
  const previewRef = useRef<HTMLVideoElement>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const chunkQueueRef = useRef<Promise<void>>(Promise.resolve());
  const failureHandledRef = useRef(false);
  const stoppingRef = useRef(false);
  const broadcastActiveRef = useRef(false);
  const hasStartedRef = useRef(false);
  const recorderGenerationRef = useRef(0);
  const reconnectTimerRef = useRef<number | null>(null);
  const onBroadcastingChangeRef = useRef(onBroadcastingChange);

  useEffect(() => {
    onBroadcastingChangeRef.current = onBroadcastingChange;
  }, [onBroadcastingChange]);

  const clearReconnectTimer = useCallback(() => {
    if (reconnectTimerRef.current === null) return;
    window.clearTimeout(reconnectTimerRef.current);
    reconnectTimerRef.current = null;
  }, []);

  const releaseMedia = useCallback(() => {
    mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
    mediaStreamRef.current = null;

    if (previewRef.current) {
      previewRef.current.srcObject = null;
    }
  }, []);

  const prepareMediaStream = useCallback(async () => {
    const mediaStream = await navigator.mediaDevices.getUserMedia({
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

    return mediaStream;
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

  const pauseRecorder = useCallback(() => {
    recorderGenerationRef.current += 1;
    const recorder = recorderRef.current;
    recorderRef.current = null;
    if (recorder && recorder.state !== "inactive") {
      try {
        recorder.stop();
      } catch {
        // Ignore stop errors during reconnect.
      }
    }
    chunkQueueRef.current = Promise.resolve();
  }, []);

  const disconnectSocket = useCallback(() => {
    const socket = socketRef.current;
    socketRef.current = null;
    if (!socket) return;
    socket.removeAllListeners();
    socket.io.removeAllListeners();
    socket.disconnect();
  }, []);

  const handleFatalError = useCallback(
    async (message: string) => {
      if (failureHandledRef.current) return;
      failureHandledRef.current = true;
      stoppingRef.current = true;
      broadcastActiveRef.current = false;
      hasStartedRef.current = false;
      clearReconnectTimer();
      await stopRecorder();
      disconnectSocket();
      releaseMedia();
      onBroadcastingChangeRef.current?.(false);
      setError(message);
      setState("error");
      stoppingRef.current = false;
    },
    [clearReconnectTimer, disconnectSocket, releaseMedia, stopRecorder],
  );

  useEffect(() => {
    let cancelled = false;

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setState("idle");
      return;
    }

    setError("");
    setState("requesting");

    prepareMediaStream()
      .then((stream) => {
        if (cancelled) {
          if (mediaStreamRef.current === stream) {
            mediaStreamRef.current = null;
            if (previewRef.current) previewRef.current.srcObject = null;
          }
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        setState("idle");
      })
      .catch((permissionError) => {
        if (cancelled) return;
        setError(describeMediaError(permissionError));
        setState("error");
      });

    return () => {
      cancelled = true;
    };
  }, [prepareMediaStream]);

  useEffect(() => {
    return () => {
      stoppingRef.current = true;
      broadcastActiveRef.current = false;
      hasStartedRef.current = false;
      clearReconnectTimer();
      const socket = socketRef.current;
      socketRef.current = null;
      if (socket) {
        if (socket.connected) socket.emit("device-broadcast:stop");
        socket.removeAllListeners();
        socket.io.removeAllListeners();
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
  }, [clearReconnectTimer, releaseMedia]);

  const startBroadcast = async () => {
    if (!streamId) {
      setError(
        "This event does not have a livestream yet. Sync stream status or set up the livestream first.",
      );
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
    broadcastActiveRef.current = true;
    hasStartedRef.current = false;
    clearReconnectTimer();
    chunkQueueRef.current = Promise.resolve();

    const existingMedia = mediaStreamRef.current;
    const hasLiveMedia = Boolean(
      existingMedia?.getTracks().some((track) => track.readyState === "live"),
    );

    if (!hasLiveMedia) {
      setState("requesting");
      try {
        await prepareMediaStream();
      } catch (mediaError) {
        await handleFatalError(describeMediaError(mediaError));
        return;
      }
    }

    setState("connecting");

    const socket = io(getDeviceBroadcastSocketUrl(), {
      transports: ["websocket", "polling"],
      auth: { token },
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 8000,
      randomizationFactor: 0.5,
      timeout: 20000,
    });
    socketRef.current = socket;

    let sessionStarting = false;

    const haltRecorder = () => {
      pauseRecorder();
    };

    const startFreshRecorder = (activeSocket: Socket) => {
      const activeMedia = mediaStreamRef.current;
      if (!activeMedia) {
        throw new Error("The camera stream is no longer available.");
      }

      haltRecorder();
      recorderGenerationRef.current += 1;
      const generation = recorderGenerationRef.current;

      const recorder = new MediaRecorder(activeMedia, {
        mimeType,
        videoBitsPerSecond: 2_500_000,
        audioBitsPerSecond: 128_000,
      });
      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (!event.data?.size) return;
        const blob = event.data;
        chunkQueueRef.current = chunkQueueRef.current
          .then(async () => {
            if (generation !== recorderGenerationRef.current) return;
            const active = socketRef.current;
            if (!active?.connected) return;
            active.volatile.emit("device-broadcast:chunk", await blob.arrayBuffer());
          })
          .catch(() => undefined);
      };

      recorder.onerror = () => {
        void handleFatalError(
          "The browser stopped recording. Check your camera and start again.",
        );
      };

      recorder.start(1000);
    };

    const scheduleRetry = (activeSocket: Socket) => {
      if (reconnectTimerRef.current !== null) return;
      reconnectTimerRef.current = window.setTimeout(() => {
        reconnectTimerRef.current = null;
        if (stoppingRef.current || !broadcastActiveRef.current) return;
        if (socketRef.current !== activeSocket || !activeSocket.connected) return;
        void establishSession(activeSocket, hasStartedRef.current);
      }, 1500);
    };

    const establishSession = async (activeSocket: Socket, isReconnect: boolean) => {
      if (
        stoppingRef.current ||
        !broadcastActiveRef.current ||
        sessionStarting ||
        socketRef.current !== activeSocket
      ) {
        return;
      }

      sessionStarting = true;
      clearReconnectTimer();

      try {
        await waitForBroadcastStart(activeSocket, streamId, mimeType);
        if (
          stoppingRef.current ||
          !broadcastActiveRef.current ||
          socketRef.current !== activeSocket
        ) {
          return;
        }

        startFreshRecorder(activeSocket);
        hasStartedRef.current = true;
        setState("live");
        onBroadcastingChangeRef.current?.(true);
        toast.success(isReconnect ? "Reconnected — you're back live." : "You're live!");
      } catch (startError: any) {
        if (
          stoppingRef.current ||
          !broadcastActiveRef.current ||
          socketRef.current !== activeSocket
        ) {
          return;
        }

        if (!startError?.retryable) {
          await handleFatalError(
            startError?.message || "The streaming relay could not start.",
          );
          return;
        }

        setState("reconnecting");
        if (activeSocket.connected) {
          scheduleRetry(activeSocket);
        }
      } finally {
        sessionStarting = false;
      }
    };

    socket.on("device-broadcast:error", (payload?: { message?: string }) => {
      if (stoppingRef.current || !broadcastActiveRef.current) return;
      clearReconnectTimer();
      void handleFatalError(payload?.message || "The streaming relay reported an error.");
    });

    socket.on("disconnect", (reason) => {
      if (stoppingRef.current || !broadcastActiveRef.current) return;
      clearReconnectTimer();

      if (reason === "io server disconnect") {
        void handleFatalError(
          "The streaming relay closed your session. Sign in and start again.",
        );
        return;
      }

      pauseRecorder();
      setState("reconnecting");
    });

    socket.on("connect", () => {
      if (stoppingRef.current || !broadcastActiveRef.current) return;
      if (hasStartedRef.current) {
        setState("reconnecting");
      }
      void establishSession(socket, hasStartedRef.current);
    });

    try {
      await waitForSocketConnect(socket);
      await establishSession(socket, false);
    } catch (connectError) {
      await handleFatalError(describeMediaError(connectError));
    }
  };

  const stopBroadcast = async () => {
    setState("stopping");
    stoppingRef.current = true;
    broadcastActiveRef.current = false;
    hasStartedRef.current = false;
    clearReconnectTimer();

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
  const reconnecting = state === "reconnecting";
  const stopping = state === "stopping";
  const showStopButton = live || stopping || reconnecting;
  const showPreview =
    live || reconnecting || state === "connecting" || state === "idle";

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
          className={`h-full w-full object-cover ${showPreview ? "opacity-100" : "opacity-0"}`}
        />
        {!showPreview && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white/60">
            <Camera className="h-9 w-9" />
            <p className="text-sm font-semibold">
              {state === "requesting"
                ? "Waiting for camera permission…"
                : "Camera preview appears here"}
            </p>
          </div>
        )}
        {live && (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-red-600 px-3 py-1 text-xs font-bold text-white shadow-lg">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
            Live
          </span>
        )}
        {reconnecting && (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-amber-500 px-3 py-1 text-xs font-bold text-white shadow-lg">
            <Loader2 className="h-3 w-3 animate-spin" />
            Reconnecting…
          </span>
        )}
      </div>

      {reconnecting && (
        <p
          role="status"
          className="flex items-center gap-2 rounded-xl border border-amber-400/25 bg-amber-400/10 p-3 text-sm text-amber-700 dark:text-amber-300"
        >
          <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
          Connection interrupted. Reconnecting automatically — keep this page open.
        </p>
      )}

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
          Camera and microphone access is requested automatically when you open this panel. Keep this tab open while
          broadcasting — Murika will reconnect automatically if your network drops.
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
