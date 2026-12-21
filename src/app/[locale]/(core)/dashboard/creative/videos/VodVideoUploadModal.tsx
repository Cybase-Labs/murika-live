"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import {
  Check,
  FileText,
  Film,
  ListVideo,
  Loader2,
  UploadCloud,
  X,
} from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import ActionButton from "@/components/dashboard/ActionButton";
import {
  updateVodVideo,
  type VodCurrency,
  type VodSeriesPricing,
  type VodVideo,
} from "@/services/vod";
import {
  isVodUploadActive,
  startVodUpload,
  useVodUploadJob,
} from "@/lib/vod-upload-manager";
import {
  normalizeCaptionsToVtt,
  parseVttCues,
} from "@/lib/vtt";
import { extractErrorMessage } from "./vod-helpers";
import { useMyVodVideos } from "./useMyVodVideos";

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
  isSeries: boolean;
  seriesChoice: "new" | "existing";
  seriesId: string;
  seriesTitle: string;
  episodeNumber: string;
  seriesPricing: VodSeriesPricing;
  captionsVtt: string;
  captionsLanguage: string;
};

const emptyForm: FormState = {
  title: "",
  description: "",
  tags: "",
  amount: "0",
  currency: "RWF",
  isPaidContent: false,
  isSeries: false,
  seriesChoice: "new",
  seriesId: "",
  seriesTitle: "",
  episodeNumber: "1",
  seriesPricing: "per_episode",
  captionsVtt: "",
  captionsLanguage: "en",
};

const CAPTION_LANGUAGES = [
  { value: "en", label: "English" },
  { value: "rw", label: "Kinyarwanda" },
  { value: "fr", label: "French" },
];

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
  "mt-2 min-h-[104px] w-full resize-y rounded-xl border border-border bg-background-elevated px-4 py-3 text-sm leading-6 text-text outline-none transition placeholder:text-text-muted focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:cursor-not-allowed disabled:opacity-60";
const sectionClass =
  "rounded-2xl border border-border bg-background-elevated/45 p-4";
const sectionTitleClass = "text-sm font-semibold text-text";
const sectionHintClass = "mt-0.5 text-xs leading-5 text-text-muted";

export default function VodVideoUploadModal({ open, video, onClose, onSaved }: Props) {
  const queryClient = useQueryClient();
  const isEditing = Boolean(video);
  const { videos: myVideos } = useMyVodVideos();
  const [mounted, setMounted] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [captionFileName, setCaptionFileName] = useState("");
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const activeJob = useVodUploadJob(activeJobId);
  const isUploading = Boolean(activeJob && isVodUploadActive(activeJob));

  const existingSeries = useMemo(() => {
    const map = new Map<
      string,
      {
        id: string;
        title: string;
        count: number;
        maxEpisode: number;
        pricing: VodSeriesPricing;
        amount: number;
        currency: VodCurrency;
        isPaidContent: boolean;
      }
    >();

    for (const item of myVideos) {
      if (!item.seriesId) continue;
      const current = map.get(item.seriesId);
      const maxEpisode = Math.max(
        current?.maxEpisode || 0,
        Number(item.episodeNumber || 0),
      );
      map.set(item.seriesId, {
        id: item.seriesId,
        title: item.seriesTitle || "Untitled series",
        count: (current?.count || 0) + 1,
        maxEpisode,
        pricing: item.seriesPricing || current?.pricing || "per_episode",
        amount: Number(item.amount || current?.amount || 0),
        currency: (item.currency || current?.currency || "RWF") as VodCurrency,
        isPaidContent: Boolean(item.isPaidContent),
      });
    }

    return Array.from(map.values()).sort((left, right) =>
      left.title.localeCompare(right.title),
    );
  }, [myVideos]);

  const selectedExistingSeries = useMemo(
    () => existingSeries.find((item) => item.id === form.seriesId) || null,
    [existingSeries, form.seriesId],
  );
  const isExistingSeries =
    !isEditing && form.isSeries && form.seriesChoice === "existing";
  const lockWholeSeriesPricing =
    isExistingSeries && form.seriesPricing === "whole_series";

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
    setCaptionFileName(video?.captionsVtt ? "Current captions" : "");

    if (video) {
      setForm({
        title: video.title || "",
        description: video.description || "",
        tags: video.tags?.join(", ") || "",
        amount: String(video.amount || 0),
        currency: (video.currency || "RWF") as VodCurrency,
        isPaidContent: Boolean(video.isPaidContent),
        isSeries: Boolean(video.seriesId || video.seriesTitle),
        seriesChoice: "new",
        seriesId: video.seriesId || "",
        seriesTitle: video.seriesTitle || "",
        episodeNumber: String(video.episodeNumber || 1),
        seriesPricing: video.seriesPricing || "per_episode",
        captionsVtt: video.captionsVtt || "",
        captionsLanguage: video.captionsLanguage || "en",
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

  const selectExistingSeries = (seriesId: string) => {
    const series = existingSeries.find((item) => item.id === seriesId);
    setForm((prev) => ({
      ...prev,
      seriesChoice: "existing",
      seriesId,
      seriesTitle: series?.title || "",
      episodeNumber: String((series?.maxEpisode || 0) + 1),
      seriesPricing: series?.pricing || "per_episode",
      amount: series ? String(series.amount || 0) : prev.amount,
      currency: series?.currency || prev.currency,
      isPaidContent: series ? series.isPaidContent : prev.isPaidContent,
    }));
  };

  const setSingleVideo = () => {
    setForm((prev) => ({
      ...prev,
      isSeries: false,
      seriesChoice: "new",
      seriesId: "",
      seriesTitle: "",
      episodeNumber: "1",
    }));
  };

  const setSeriesVideo = () => {
    setForm((prev) => ({
      ...prev,
      isSeries: true,
      episodeNumber: prev.episodeNumber || "1",
    }));
  };

  const handleCaptionFile = async (file: File | null) => {
    if (!file) return;
    if (file.size > 1024 * 1024) {
      setErrorMessage("Captions file must be 1 MB or smaller.");
      return;
    }

    try {
      const text = await file.text();
      const vtt = normalizeCaptionsToVtt(text, file.name);
      if (parseVttCues(vtt).length === 0) {
        setErrorMessage(
          "No caption cues were found. Upload a valid .vtt or .srt file.",
        );
        return;
      }
      const lowerName = file.name.toLowerCase();
      const language = lowerName.includes(".rw.")
        ? "rw"
        : lowerName.includes(".fr.")
          ? "fr"
          : form.captionsLanguage || "en";

      setForm((prev) => ({
        ...prev,
        captionsVtt: vtt,
        captionsLanguage: language,
      }));
      setCaptionFileName(file.name);
      setErrorMessage("");
    } catch {
      setErrorMessage("Could not read the captions file.");
    }
  };

  const validateForm = (creating: boolean) => {
    if (creating && !selectedFile) {
      return "Please choose a video file to upload.";
    }
    if (!form.title.trim()) {
      return form.isSeries ? "Episode title is required." : "Video title is required.";
    }
    if (!form.description.trim()) {
      return form.isSeries
        ? "Episode description is required."
        : "Video description is required.";
    }
    if (form.isSeries) {
      if (creating && form.seriesChoice === "existing") {
        if (!form.seriesId) {
          return "Choose the series this episode belongs to.";
        }
      } else if (!form.seriesTitle.trim()) {
        return "Series title is required.";
      }
      const episodeNumber = Number(form.episodeNumber);
      if (!Number.isInteger(episodeNumber) || episodeNumber < 1) {
        return "Episode number must be a positive whole number.";
      }
    }
    if (form.isPaidContent && !lockWholeSeriesPricing && Number(form.amount) <= 0) {
      return "Set an amount greater than 0 for paid content.";
    }
    return "";
  };

  const buildSeriesPayload = () => {
    if (!form.isSeries) return {};

    if (isEditing) {
      return {
        seriesTitle: form.seriesTitle.trim(),
        seriesPricing: form.seriesPricing,
        episodeNumber: Number(form.episodeNumber),
      };
    }

    if (form.seriesChoice === "existing") {
      return {
        seriesId: form.seriesId,
        episodeNumber: Number(form.episodeNumber),
      };
    }

    return {
      seriesTitle: form.seriesTitle.trim(),
      seriesPricing: form.seriesPricing,
      episodeNumber: Number(form.episodeNumber),
    };
  };

  const handleCreate = () => {
    const validationError = validateForm(true);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    if (!selectedFile) return;

    setErrorMessage("");
    const job = startVodUpload({
      file: selectedFile,
      title: form.title.trim(),
      description: form.description.trim(),
      visibility: "public",
      tags: splitTags(form.tags),
      amount: form.isPaidContent
        ? Number(form.amount || 0)
        : 0,
      currency: form.currency,
      isPaidContent: form.isPaidContent,
      ...buildSeriesPayload(),
      ...(form.captionsVtt
        ? {
            captionsVtt: form.captionsVtt,
            captionsLanguage: form.captionsLanguage || "en",
          }
        : {}),
      queryClient,
    });
    setActiveJobId(job.id);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isUploading || updateMutation.isPending) return;
    setErrorMessage("");

    if (isEditing && video) {
      const validationError = validateForm(false);
      if (validationError) {
        setErrorMessage(validationError);
        return;
      }

      updateMutation.mutate({
        title: form.title.trim(),
        description: form.description.trim(),
        tags: splitTags(form.tags),
        amount: form.isPaidContent ? Number(form.amount || 0) : 0,
        currency: form.currency,
        isPaidContent: form.isPaidContent,
        ...(form.isSeries ? buildSeriesPayload() : {}),
        captionsVtt: form.captionsVtt || "",
        captionsLanguage: form.captionsVtt
          ? form.captionsLanguage || "en"
          : "",
      });
      return;
    }

    handleCreate();
  };

  if (!open || !mounted) return null;

  const isBusy = isUploading || updateMutation.isPending;
  const captionCueCount = form.captionsVtt
    ? parseVttCues(form.captionsVtt).length
    : 0;
  const amountLabel = form.isSeries
    ? form.seriesPricing === "whole_series"
      ? "Price for whole series"
      : "Price per episode"
    : "Amount";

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
            <h3 id="vod-upload-title" className="text-lg font-semibold text-text">
              {isEditing
                ? "Edit video details"
                : form.isSeries
                  ? "Add an episode"
                  : "Add a video on demand"}
            </h3>
            <p className="mt-1 text-[13px] leading-5 text-text-secondary">
              {isEditing
                ? "Update the details, captions and pricing for this video."
                : "Upload a video file, choose how it is published, and attach captions if available."}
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
                        className="flex cursor-pointer flex-col items-center justify-center px-5 py-6 text-center"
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
                        {activeJob.progress < 100 &&
                        activeJob.loadedBytes &&
                        activeJob.totalBytes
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

              {!isEditing ? (
                <div className={sectionClass}>
                  <p className={sectionTitleClass}>What are you publishing?</p>
                  <p className={sectionHintClass}>
                    Tell viewers whether this is a single video or an episode in a series.
                  </p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={setSingleVideo}
                      disabled={isBusy}
                      className={`rounded-2xl border p-3 text-left transition ${
                        !form.isSeries
                          ? "border-primary/70 bg-primary/10"
                          : "border-border bg-background-card hover:border-primary/40"
                      }`}
                    >
                      <span className="flex items-start gap-3">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-background-elevated text-primary">
                          <Film className="h-4 w-4" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold text-text">
                            Single video
                          </span>
                          <span className="mt-0.5 block text-xs leading-5 text-text-muted">
                            Publish as one standalone video.
                          </span>
                        </span>
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={setSeriesVideo}
                      disabled={isBusy}
                      className={`rounded-2xl border p-3 text-left transition ${
                        form.isSeries
                          ? "border-primary/70 bg-primary/10"
                          : "border-border bg-background-card hover:border-primary/40"
                      }`}
                    >
                      <span className="flex items-start gap-3">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-background-elevated text-primary">
                          <ListVideo className="h-4 w-4" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold text-text">
                            Series / episodes
                          </span>
                          <span className="mt-0.5 block text-xs leading-5 text-text-muted">
                            Number episodes and group them together.
                          </span>
                        </span>
                      </span>
                    </button>
                  </div>
                </div>
              ) : (
                form.isSeries && (
                  <div className={sectionClass}>
                    <div className="flex items-center gap-2">
                      <ListVideo className="h-4 w-4 text-primary" />
                      <p className={sectionTitleClass}>
                        Part of series: {form.seriesTitle || "Untitled series"}
                      </p>
                    </div>
                    <p className={sectionHintClass}>
                      Episode {form.episodeNumber || "1"} ·{" "}
                      {form.seriesPricing === "whole_series"
                        ? "One payment unlocks the whole series"
                        : "Viewers pay per episode"}
                    </p>
                  </div>
                )
              )}

              {form.isSeries && (
                <div className={sectionClass}>
                  <p className={sectionTitleClass}>Series details</p>
                  <p className={sectionHintClass}>
                    {isEditing
                      ? "Adjust the series name, episode number or pricing scope."
                      : "Start a new series or add this episode to one you already have."}
                  </p>

                  {!isEditing && existingSeries.length > 0 && (
                    <div className="mt-3 inline-flex rounded-xl border border-border bg-background-card p-1">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            seriesChoice: "new",
                            seriesId: "",
                            seriesTitle: "",
                            episodeNumber: "1",
                          }))
                        }
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                          form.seriesChoice === "new"
                            ? "bg-primary text-white"
                            : "text-text-secondary hover:text-text"
                        }`}
                      >
                        New series
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          const first = existingSeries[0];
                          if (first) selectExistingSeries(first.id);
                          else
                            setForm((prev) => ({
                              ...prev,
                              seriesChoice: "existing",
                            }));
                        }}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                          form.seriesChoice === "existing"
                            ? "bg-primary text-white"
                            : "text-text-secondary hover:text-text"
                        }`}
                      >
                        Add to existing
                      </button>
                    </div>
                  )}

                  <div className="mt-3 grid gap-4 sm:grid-cols-[minmax(0,1fr)_140px]">
                    {!isEditing &&
                    existingSeries.length > 0 &&
                    form.seriesChoice === "existing" ? (
                      <label className="block">
                        <span className={labelClass}>Series</span>
                        <select
                          value={form.seriesId}
                          disabled={isBusy}
                          onChange={(event) =>
                            selectExistingSeries(event.target.value)
                          }
                          className={inputClass}
                        >
                          <option value="">Choose a series</option>
                          {existingSeries.map((series) => (
                            <option key={series.id} value={series.id}>
                              {series.title} ({series.count}{" "}
                              {series.count === 1 ? "episode" : "episodes"})
                            </option>
                          ))}
                        </select>
                      </label>
                    ) : (
                      <label className="block">
                        <span className={labelClass}>Series title</span>
                        <input
                          value={form.seriesTitle}
                          disabled={isBusy}
                          onChange={(event) =>
                            setForm((prev) => ({
                              ...prev,
                              seriesTitle: event.target.value,
                            }))
                          }
                          placeholder="Photography Masterclass"
                          className={inputClass}
                        />
                      </label>
                    )}

                    <label className="block">
                      <span className={labelClass}>Episode</span>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={form.episodeNumber}
                        disabled={isBusy}
                        onChange={(event) =>
                          setForm((prev) => ({
                            ...prev,
                            episodeNumber: event.target.value,
                          }))
                        }
                        className={inputClass}
                      />
                    </label>
                  </div>

                  {selectedExistingSeries && (
                    <p className="mt-3 text-xs text-text-muted">
                      This series currently uses{" "}
                      <span className="font-semibold text-text">
                        {selectedExistingSeries.pricing === "whole_series"
                          ? "one payment for the whole series"
                          : "per-episode pricing"}
                      </span>
                      . Changes to series pricing can be made by editing an episode.
                    </p>
                  )}
                </div>
              )}

              <div className={sectionClass}>
                <p className={sectionTitleClass}>Details</p>
                <div className="mt-3 space-y-4">
                  <label className="block">
                    <span className={labelClass}>
                      {form.isSeries ? "Episode title" : "Title"}
                    </span>
                    <input
                      value={form.title}
                      disabled={isBusy}
                      onChange={(event) =>
                        setForm((prev) => ({ ...prev, title: event.target.value }))
                      }
                      placeholder={
                        form.isSeries ? "Episode 1 — Getting started" : "Mastering photography"
                      }
                      className={inputClass}
                    />
                  </label>

                  <label className="block">
                    <span className={labelClass}>
                      {form.isSeries ? "Episode description" : "Description"}
                    </span>
                    <textarea
                      value={form.description}
                      disabled={isBusy}
                      onChange={(event) =>
                        setForm((prev) => ({
                          ...prev,
                          description: event.target.value,
                        }))
                      }
                      placeholder={
                        form.isSeries
                          ? "Describe what this episode covers."
                          : "Describe what viewers will learn or watch."
                      }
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
                </div>
              </div>

              <div className={sectionClass}>
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-primary" />
                  <p className={sectionTitleClass}>Captions</p>
                  <span className="ml-auto text-[11px] font-medium uppercase tracking-wide text-text-muted">
                    Optional
                  </span>
                </div>
                <p className={sectionHintClass}>
                  Upload a .vtt or .srt file so viewers can read captions while watching.
                </p>

                {form.captionsVtt ? (
                  <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-background-card px-3 py-2.5">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                      <Check className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-text">
                        {captionFileName || "Captions attached"}
                      </p>
                      <p className="mt-0.5 text-xs text-text-muted">
                        {captionCueCount} captions
                      </p>
                    </div>
                    <select
                      value={form.captionsLanguage}
                      disabled={isBusy}
                      aria-label="Captions language"
                      onChange={(event) =>
                        setForm((prev) => ({
                          ...prev,
                          captionsLanguage: event.target.value,
                        }))
                      }
                      className="h-9 rounded-lg border border-border bg-background-elevated px-2.5 text-xs font-medium text-text outline-none focus:border-primary"
                    >
                      {CAPTION_LANGUAGES.map((language) => (
                        <option key={language.value} value={language.value}>
                          {language.label}
                        </option>
                      ))}
                    </select>
                    {!isBusy && (
                      <button
                        type="button"
                        onClick={() => {
                          setForm((prev) => ({ ...prev, captionsVtt: "" }));
                          setCaptionFileName("");
                        }}
                        className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-500/10"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ) : (
                  <label
                    htmlFor={isEditing ? "dashboard-vod-captions-edit" : "dashboard-vod-captions"}
                    className="mt-3 flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed border-border bg-background-card px-4 py-3 transition hover:border-primary/50"
                  >
                    <span className="flex items-center gap-3">
                      <span className="grid h-9 w-9 place-items-center rounded-xl bg-background-elevated text-primary">
                        <UploadCloud className="h-4 w-4" />
                      </span>
                      <span>
                        <span className="block text-sm font-medium text-text">
                          Add captions file
                        </span>
                        <span className="mt-0.5 block text-xs text-text-muted">
                          .vtt or .srt, up to 1 MB
                        </span>
                      </span>
                    </span>
                    <input
                      id={
                        isEditing
                          ? "dashboard-vod-captions-edit"
                          : "dashboard-vod-captions"
                      }
                      type="file"
                      accept=".vtt,.srt,text/vtt,application/x-subrip"
                      className="hidden"
                      disabled={isBusy}
                      onChange={(event) => {
                        const file = event.target.files?.[0] || null;
                        void handleCaptionFile(file);
                        event.target.value = "";
                      }}
                    />
                  </label>
                )}
              </div>

              <div className={sectionClass}>
                <p className={sectionTitleClass}>Pricing</p>
                <p className={sectionHintClass}>
                  Choose whether this video is free or paid before publishing.
                </p>

                <label className="mt-3 flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-border bg-background-card p-4 transition hover:bg-border-subtle">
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
                      disabled={isBusy || lockWholeSeriesPricing}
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

                {form.isSeries && (
                  <div className="mt-3">
                    <p className={labelClass}>How should viewers pay?</p>
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                      {(
                        [
                          {
                            value: "per_episode" as const,
                            title: "Per episode",
                            description: "Viewers pay separately for each episode.",
                          },
                          {
                            value: "whole_series" as const,
                            title: "Whole series",
                            description: "One payment unlocks every episode.",
                          },
                        ]
                      ).map((option) => {
                        const active = form.seriesPricing === option.value;
                        return (
                          <button
                            key={option.value}
                            type="button"
                            disabled={isBusy || isExistingSeries}
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                seriesPricing: option.value,
                              }))
                            }
                            className={`rounded-xl border p-3 text-left transition ${
                              active
                                ? "border-primary/70 bg-primary/10"
                                : "border-border bg-background-card hover:border-primary/40"
                            } disabled:cursor-not-allowed disabled:opacity-70`}
                          >
                            <span className="flex items-center justify-between gap-2">
                              <span className="text-sm font-semibold text-text">
                                {option.title}
                              </span>
                              {active && (
                                <Check className="h-4 w-4 shrink-0 text-primary" />
                              )}
                            </span>
                            <span className="mt-1 block text-xs leading-5 text-text-muted">
                              {option.description}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    {isExistingSeries && (
                      <p className="mt-2 text-xs text-text-muted">
                        Pricing scope is shared across this series and stays locked here.
                      </p>
                    )}
                  </div>
                )}

                {form.isPaidContent && (
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <label className="block">
                      <span className={labelClass}>{amountLabel}</span>
                      <input
                        type="number"
                        min="0"
                        value={form.amount}
                        disabled={isBusy || lockWholeSeriesPricing}
                        onChange={(event) =>
                          setForm((prev) => ({
                            ...prev,
                            amount: event.target.value,
                          }))
                        }
                        className={inputClass}
                      />
                    </label>
                    <label className="block">
                      <span className={labelClass}>Currency</span>
                      <select
                        value={form.currency}
                        disabled={isBusy || lockWholeSeriesPricing}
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
              </div>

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
              {isBusy && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEditing
                ? "Save changes"
                : form.isSeries
                  ? "Publish episode"
                  : "Publish video"}
            </ActionButton>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
