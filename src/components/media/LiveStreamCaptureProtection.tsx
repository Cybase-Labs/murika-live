"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";

type LiveStreamCaptureProtectionProps = {
  children: ReactNode;
  className?: string;
};

const CAPTURE_SHORTCUT_NOTICE_MS = 1600;

function isCaptureShortcut(event: KeyboardEvent) {
  const key = event.key.toLowerCase();

  if (event.key === "PrintScreen") {
    return true;
  }

  if (event.metaKey && event.shiftKey && ["3", "4", "5", "s"].includes(key)) {
    return true;
  }

  if ((event.ctrlKey || event.metaKey) && event.shiftKey && ["s", "p"].includes(key)) {
    return true;
  }

  return false;
}

function hardenMediaElement(media: HTMLMediaElement) {
  media.setAttribute("controlsList", "nodownload noplaybackrate noremoteplayback");
  media.setAttribute("disablePictureInPicture", "");
  media.setAttribute("disableRemotePlayback", "");
  media.draggable = false;

  try {
    (media as HTMLVideoElement).disablePictureInPicture = true;
  } catch {}

  try {
    (media as HTMLVideoElement & { disableRemotePlayback?: boolean }).disableRemotePlayback = true;
  } catch {}
}

export default function LiveStreamCaptureProtection({
  children,
  className = "",
}: LiveStreamCaptureProtectionProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isObscured, setIsObscured] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const hardenMedia = () => {
      root.querySelectorAll("video, audio").forEach((element) => {
        hardenMediaElement(element as HTMLMediaElement);
      });
    };

    hardenMedia();

    const observer = new MutationObserver(hardenMedia);
    observer.observe(root, {
      childList: true,
      subtree: true,
    });

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const showNotice = (message: string) => {
      setNotice(message);
      setIsObscured(true);

      if (noticeTimerRef.current) {
        clearTimeout(noticeTimerRef.current);
      }

      noticeTimerRef.current = setTimeout(() => {
        setNotice("");
        setIsObscured(document.visibilityState !== "visible" || !document.hasFocus());
      }, CAPTURE_SHORTCUT_NOTICE_MS);
    };

    const handleContextMenu = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) return;

      event.preventDefault();
      showNotice("Screen capture and saving are disabled for this live stream.");
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isCaptureShortcut(event)) return;

      event.preventDefault();
      event.stopPropagation();
      showNotice("Screen capture and screen recording are disabled for this live stream.");
    };

    const handleVisibility = () => {
      setIsObscured(document.visibilityState !== "visible" || !document.hasFocus());
    };

    const handleDragStart = (event: DragEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) return;

      event.preventDefault();
    };

    document.addEventListener("contextmenu", handleContextMenu, true);
    document.addEventListener("keydown", handleKeyDown, true);
    document.addEventListener("visibilitychange", handleVisibility);
    document.addEventListener("dragstart", handleDragStart, true);
    window.addEventListener("blur", handleVisibility);
    window.addEventListener("focus", handleVisibility);

    return () => {
      document.removeEventListener("contextmenu", handleContextMenu, true);
      document.removeEventListener("keydown", handleKeyDown, true);
      document.removeEventListener("visibilitychange", handleVisibility);
      document.removeEventListener("dragstart", handleDragStart, true);
      window.removeEventListener("blur", handleVisibility);
      window.removeEventListener("focus", handleVisibility);

      if (noticeTimerRef.current) {
        clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  return (
    <div
      ref={rootRef}
      data-live-stream-capture-protection
      className={`relative ${className}`}
    >
      {children}

      {isObscured && (
        <div className="absolute inset-0 z-[80] flex items-center justify-center bg-black/95 px-6 text-center text-sm font-black uppercase tracking-[0.18em] text-white">
          {notice || "Playback is hidden while this stream is not in focus."}
        </div>
      )}
    </div>
  );
}
