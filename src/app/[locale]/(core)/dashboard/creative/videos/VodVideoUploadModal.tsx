"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { Film, Loader2, UploadCloud, X } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import ActionButton from "@/components/dashboard/ActionButton";
import { updateVodVideo, type VodCurrency, type VodVideo } from "@/services/vod";
import {
  isVodUploadActive,
  startVodUpload,
  useVodUploadJob,
} from "@/lib/vod-upload-manager";
import { extractErrorMessage } from "./vod-helpers";

type Props = {
  open: boolean;
  video: VodVideo | null;
  onClose: () => void;
  onSaved: () => void;
};

type FormState = {
  title: string;
  description: string;
  tags: string;
  amount: string;
  currency: VodCurrency;
  isPaidContent: boolean;
};

const emptyForm: FormState = {
  title: "",
  description: "",
  tags: "",
  amount: "0",
  currency: "RWF",
  isPaidContent: false,
};

function splitTags(value: string) {
  return value
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
}

const labelClass = "text-[13px] font-medium text-text-secondary";
const inputClass =
  "mt-2 h-11 w-full rounded-xl border border-border bg-background-elevated px-4 text-sm text-text outline-none transition placeholder:text-text-muted focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:cursor-not-allowed disabled:opacity-60";
const textareaClass =
  "mt-2 min-h-[110px] w-full resize-y rounded-xl border border-border bg-background-elevated px-4 py-3 text-sm leading-6 text-text outline-none transition placeholder:text-text-muted focus:border-primary focus:ring-4 focus:ring-primary/10";

export default function VodVideoUploadModal({ open, video, onClose, onSaved }: Props) {
  const queryClient = useQueryClient();
  const isEditing = Boolean(video);
  const [mounted, setMounted] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const activeJob = useVodUploadJob(activeJobId);
  const isUploading = Boolean(activeJob && isVodUploadActive(activeJob));

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) {
      setActiveJobId(null);
      return;
    }
    setErrorMessage("");
    setActiveJobId(null);
    if (video) {
      setForm({
        title: video.title || "",
        description: video.description || "",
        tags: video.tags?.join(", ") || "",
        amount: String(video.amount || 0),
        currency: (video.currency || "RWF") as VodCurrency,
        isPaidContent: Boolean(video.isPaidContent),
      });
      setSelectedFile(null);
    } else {
      setForm(emptyForm);
      setSelectedFile(null);
    }
  }, [open, video]);

  useEffect(() => {
    if (!open || !activeJob) return;
    if (activeJob.phase === "completed") {
      onSaved();
    }
  }, [open, activeJob, onSaved]);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  const updateMutation = useMutation({
    mutationFn: (payload: Parameters<typeof updateVodVideo>[1]) =>
      updateVodVideo(video!.id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vod-videos"] });
      queryClient.invalidateQueries({ queryKey: ["vod-video", video!.id] });
      onSaved();
    },
    onError: (error) => {
      setErrorMessage(extractErrorMessage(error, "Failed to save video changes."));
    },
  });

  const handleCreate = () => {
    if (!selectedFile) {
      setErrorMessage("Please choose a video file to upload.");
      return;
    }
    if (!form.title.trim()) {
      setErrorMessage("Video title is required.");
      return;
    }
    if (!form.description.trim()) {
      setErrorMessage("Video description is required.");
      return;
    }
    if (form.isPaidContent && Number(form.amount) <= 0) {
      setErrorMessage("Set an amount greater than 0 for paid content.");
      return;
    }

    setErrorMessage("");
    const job = startVodUpload({
      file: selectedFile,
      title: form.title.trim(),
      description: form.description.trim(),
      visibility: "public",
      tags: splitTags(form.tags),
      amount: form.isPaidContent ? Number(form.amount || 0) : 0,
      currency: form.currency,
      isPaidContent: form.isPaidContent,
      queryClient,
    });
    setActiveJobId(job.id);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isUploading || updateMutation.isPending) return;
    setErrorMessage("");

    if (!form.title.trim()) {
      setErrorMessage("Video title is required.");
      return;
    }
    if (!form.description.trim()) {
      setErrorMessage("Video description is required.");
      return;
    }

    if (isEditing && video) {
      if (form.isPaidContent && Number(form.amount) <= 0) {
        setErrorMessage("Set an amount greater than 0 for paid content.");
        return;
      }
      updateMutation.mutate({
        title: form.title.trim(),
        description: form.description.trim(),
        tags: splitTags(form.tags),
        amount: form.isPaidContent ? Number(form.amount || 0) : 0,
        currency: form.currency,
        isPaidContent: form.isPaidContent,
      });
      return;
    }

    handleCreate();
  };

  if (!open || !mounted) return null;

  const isBusy = isUploading || updateMutation.isPending;

  return createPortal(
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="vod-upload-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[calc(100dvh-32px)] w-full max-w-2xl flex-col overflow-hidden rounded-[24px] border border-border bg-background-card shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-border-subtle px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
              <Film className="h-3.5 w-3.5" />
              Video on Demand
            </div>
            <h3 id="vod-upload-title" className="mt-3 text-lg font-semibold text-text">
              {isEditing ? "Edit video details" : "Add a video on demand"}
            </h3>
            <p className="mt-1 text-[13px] leading-5 text-text-secondary">
              {isEditing
                ? "Update the title, description and pricing for this video."
                : "Upload a video file, set its pricing, and publish it to your on-demand library."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close video form"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-border bg-background-elevated text-text-secondary transition hover:bg-border-subtle hover:text-text"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
            <div className="space-y-4">
              {!isEditing && (
                <div>
                  <span className={labelClass}>Video file</span>
                  <div className="mt-2 overflow-hidden rounded-2xl border border-dashed border-border bg-background-elevated transition hover:border-primary/50">
                    {selectedFile ? (
                      <div className="flex items-center justify-between gap-3 px-4 py-3">
                        <div className="min-w-0">
                          <p className="line-clamp-1 text-sm font-medium text-text">
                            {selectedFile.name}
                          </p>
                          <p className="mt-0.5 text-xs text-text-muted">
                            {(selectedFile.size / (1024 * 1024)).toFixed(1)} MB
                          </p>
                        </div>
                        {!isUploading && (
                          <button
                            type="button"
                            onClick={() => setSelectedFile(null)}
                            className="shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-500/10"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    ) : (
                      <label
                        htmlFor="dashboard-vod-file"
                        className="flex cursor-pointer flex-col items-center justify-center px-5 py-7 text-center"
                      >
                        <span className="grid h-12 w-12 place-items-center rounded-2xl border border-border bg-background-card text-primary">
                          <UploadCloud className="h-6 w-6" />
                        </span>
                        <span className="mt-3 text-sm font-semibold text-text">
                          Select a video file
                        </span>
                        <span className="mt-1 text-xs text-text-muted">
                          MP4, MOV or another supported video format.
                        </span>
                        <input
                          id="dashboard-vod-file"
                          type="file"
                          accept="video/*"
                          className="hidden"
                          disabled={isUploading}
                          onChange={(event) =>
                            setSelectedFile(event.target.files?.[0] || null)
                          }
                        />
                      </label>
                    )}
                  </div>

                  {isUploading && activeJob && (
                    <div className="mt-3 rounded-2xl border border-border bg-background-elevated p-3">
                      <div className="flex items-center justify-between gap-3 text-xs font-medium text-text-secondary">
                        <span className="truncate">
                          {activeJob.progress >= 100
                            ? activeJob.statusText || "Processing video"
                            : `${activeJob.statusText || "Uploading"} ${activeJob.fileName}`}
                        </span>
                        <span className="shrink-0 font-semibold text-text">
                          {activeJob.progress}%
                        </span>
                      </div>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-border-subtle">
                        <div
                          className={`h-full rounded-full bg-primary transition-all ${
                            activeJob.progress >= 100 ? "animate-pulse" : ""
                          }`}
                          style={{ width: `${activeJob.progress}%` }}
                        />
                      </div>
                      <p className="mt-2 text-xs text-text-muted">
                        {activeJob.progress < 100 && activeJob.loadedBytes && activeJob.totalBytes
                          ? `${(activeJob.loadedBytes / (1024 * 1024)).toFixed(1)} MB of ${(
                              activeJob.totalBytes /
                              (1024 * 1024)
                            ).toFixed(1)} MB uploaded`
                          : activeJob.progress >= 100
                            ? "Upload complete — finishing processing on Mux."
                            : "Starting upload…"}
                      </p>
                      <p className="mt-1 text-[11px] text-text-muted">
                        You can close this window — the upload keeps running and its
                        progress stays visible on the page.
                      </p>
                    </div>
                  )}
                </div>
              )}

              <label className="block">
                <span className={labelClass}>Title</span>
                <input
                  value={form.title}
                  disabled={isBusy}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, title: event.target.value }))
                  }
                  placeholder="Mastering photography"
                  className={inputClass}
                />
              </label>

              <label className="block">
                <span className={labelClass}>Description</span>
                <textarea
                  value={form.description}
                  disabled={isBusy}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, description: event.target.value }))
                  }
                  placeholder="Describe what viewers will learn or watch."
                  className={textareaClass}
                />
              </label>

              <label className="block">
                <span className={labelClass}>Tags</span>
                <input
                  value={form.tags}
                  disabled={isBusy}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, tags: event.target.value }))
                  }
                  placeholder="photography, masterclass"
                  className={inputClass}
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-border bg-background-elevated p-4 transition hover:bg-border-subtle">
                <div>
                  <p className="text-sm font-semibold text-text">Paid content</p>
                  <p className="mt-1 text-xs text-text-muted">
                    Turn this on when viewers must pay before watching.
                  </p>
                </div>
                <span
                  className={[
                    "relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition",
                    form.isPaidContent ? "bg-primary" : "bg-border",
                  ].join(" ")}
                >
                  <input
                    type="checkbox"
                    checked={form.isPaidContent}
                    disabled={isBusy}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        isPaidContent: event.target.checked,
                        amount: event.target.checked ? prev.amount : "0",
                      }))
                    }
                    className="peer sr-only"
                  />
                  <span
                    className={[
                      "absolute left-1 h-5 w-5 rounded-full bg-white shadow transition",
                      form.isPaidContent ? "translate-x-5" : "translate-x-0",
                    ].join(" ")}
                  />
                </span>
              </label>

              {form.isPaidContent && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className={labelClass}>Amount</span>
                    <input
                      type="number"
                      min="0"
                      value={form.amount}
                      disabled={isBusy}
                      onChange={(event) =>
                        setForm((prev) => ({ ...prev, amount: event.target.value }))
                      }
                      className={inputClass}
                    />
                  </label>
                  <label className="block">
                    <span className={labelClass}>Currency</span>
                    <select
                      value={form.currency}
                      disabled={isBusy}
                      onChange={(event) =>
                        setForm((prev) => ({
                          ...prev,
                          currency: event.target.value as VodCurrency,
                        }))
                      }
                      className={inputClass}
                    >
                      <option value="RWF">RWF</option>
                      <option value="USD">USD</option>
                    </select>
                  </label>
                </div>
              )}

              {(errorMessage || (activeJob?.phase === "failed" ? activeJob.error : "")) && (
                <div
                  role="alert"
                  className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400"
                >
                  {errorMessage || activeJob?.error}
                </div>
              )}
            </div>
          </div>

          <div className="flex shrink-0 flex-col-reverse gap-3 border-t border-border-subtle px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
            <ActionButton type="button" variant="secondary" onClick={onClose}>
              {isUploading ? "Close" : "Cancel"}
            </ActionButton>
            <ActionButton type="submit" disabled={isBusy}>
              {(isBusy) && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEditing ? "Save changes" : "Publish video"}
            </ActionButton>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
