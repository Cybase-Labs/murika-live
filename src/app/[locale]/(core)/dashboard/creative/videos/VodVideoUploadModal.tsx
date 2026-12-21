"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  FileText,
  Film,
  ListVideo,
  Loader2,
  Plus,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import ActionButton from "@/components/dashboard/ActionButton";
import {
  formatVodMoney,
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
import { normalizeCaptionsToVtt, parseVttCues } from "@/lib/vtt";
import { extractErrorMessage } from "./vod-helpers";
import { useMyVodVideos } from "./useMyVodVideos";

type Props = {
  open: boolean;
  video: VodVideo | null;
  onClose: () => void;
  onSaved: () => void;
};

type CreateStep = 1 | 2 | 3;

type EpisodeDraft = {
  id: string;
  file: File | null;
  title: string;
  description: string;
  episodeNumber: string;
  amount: string;
  captionsVtt: string;
  captionsLanguage: string;
  captionFileName: string;
};

function createEpisodeDraft(
  episodeNumber = 1,
  seed: Partial<EpisodeDraft> = {},
): EpisodeDraft {
  return {
    id: `episode-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    file: null,
    title: "",
    description: "",
    episodeNumber: String(episodeNumber),
    amount: "",
    captionsVtt: "",
    captionsLanguage: "en",
    captionFileName: "",
    ...seed,
  };
}

function generateSeriesId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (char) => {
    const value = Math.floor(Math.random() * 16);
    const nibble = char === "x" ? value : (value & 0x3) | 0x8;
    return nibble.toString(16);
  });
}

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
  const [episodes, setEpisodes] = useState<EpisodeDraft[]>(() => [
    createEpisodeDraft(1),
  ]);
  const [collapsedEpisodes, setCollapsedEpisodes] = useState<Record<string, boolean>>({});
  const [step, setStep] = useState<CreateStep>(1);
  const [captionFileName, setCaptionFileName] = useState("");
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const scrollRef = useRef<HTMLDivElement | null>(null);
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
        episodeNumbers: number[];
        pricing: VodSeriesPricing;
        amount: number;
        currency: VodCurrency;
        isPaidContent: boolean;
      }
    >();

    for (const item of myVideos) {
      if (!item.seriesId) continue;
      const current = map.get(item.seriesId);
      const episodeNumber = Number(item.episodeNumber || 0);
      const maxEpisode = Math.max(current?.maxEpisode || 0, episodeNumber);
      map.set(item.seriesId, {
        id: item.seriesId,
        title: item.seriesTitle || "Untitled series",
        count: (current?.count || 0) + 1,
        maxEpisode,
        episodeNumbers: [
          ...(current?.episodeNumbers || []),
          ...(episodeNumber > 0 ? [episodeNumber] : []),
        ],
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
  const isPerEpisodeSeries =
    !isEditing && form.isSeries && form.seriesPricing === "per_episode";
  const episodeHasOwnPrice =
    isPerEpisodeSeries && form.isPaidContent;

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
    setStep(1);
    setCollapsedEpisodes({});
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
      setEpisodes([createEpisodeDraft(Number(video.episodeNumber || 1))]);
    } else {
      setForm(emptyForm);
      setSelectedFile(null);
      setEpisodes([createEpisodeDraft(1)]);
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
    const startNumber = (series?.maxEpisode || 0) + 1;
    setEpisodes((prev) =>
      prev.map((episode, index) => ({
        ...episode,
        episodeNumber: String(startNumber + index),
      })),
    );
    setErrorMessage("");
  };

  const chooseNewSeries = () => {
    setForm((prev) => ({
      ...prev,
      seriesChoice: "new",
      seriesId: "",
      seriesTitle: "",
      episodeNumber: "1",
    }));
    setEpisodes((prev) =>
      prev.map((episode, index) => ({
        ...episode,
        episodeNumber: String(index + 1),
      })),
    );
    setErrorMessage("");
  };

  const setSingleVideo = () => {
    const firstEpisode = episodes[0];
    if (!selectedFile && firstEpisode?.file) {
      setSelectedFile(firstEpisode.file);
      setForm((prev) => ({
        ...prev,
        title: firstEpisode.title || prev.title,
        description: firstEpisode.description || prev.description,
        captionsVtt: firstEpisode.captionsVtt || prev.captionsVtt,
        captionsLanguage: firstEpisode.captionsLanguage || prev.captionsLanguage,
        amount: firstEpisode.amount ? firstEpisode.amount : prev.amount,
      }));
      setCaptionFileName(firstEpisode.captionFileName || captionFileName);
    }
    setForm((prev) => ({
      ...prev,
      isSeries: false,
      seriesChoice: "new",
      seriesId: "",
      seriesTitle: "",
      episodeNumber: "1",
    }));
    setErrorMessage("");
  };

  const setSeriesVideo = () => {
    setEpisodes((prev) => {
      const next = prev.length ? [...prev] : [createEpisodeDraft(1)];
      const firstEpisode = next[0];
      if (
        firstEpisode &&
        !firstEpisode.file &&
        !firstEpisode.title.trim() &&
        !firstEpisode.description.trim()
      ) {
        next[0] = {
          ...firstEpisode,
          file: selectedFile || null,
          title: form.title,
          description: form.description,
          captionsVtt: form.captionsVtt,
          captionsLanguage: form.captionsLanguage || "en",
          captionFileName,
          amount:
            Number(form.amount) > 0 ? form.amount : firstEpisode.amount,
        };
      }
      return next;
    });
    if (selectedFile) setSelectedFile(null);
    setForm((prev) => ({
      ...prev,
      isSeries: true,
      episodeNumber: prev.episodeNumber || "1",
    }));
    setErrorMessage("");
  };

  const updateEpisode = (episodeId: string, patch: Partial<EpisodeDraft>) => {
    setEpisodes((prev) =>
      prev.map((episode) =>
        episode.id === episodeId ? { ...episode, ...patch } : episode,
      ),
    );
  };

  const toggleEpisodeCollapsed = (episodeId: string) => {
    setCollapsedEpisodes((prev) => ({
      ...prev,
      [episodeId]: !prev[episodeId],
    }));
  };

  const addEpisode = () => {
    const draftMax = Math.max(
      0,
      ...episodes.map((episode) => Number(episode.episodeNumber) || 0),
    );
    const existingMax =
      form.seriesChoice === "existing"
        ? selectedExistingSeries?.maxEpisode || 0
        : 0;
    const draft = createEpisodeDraft(Math.max(draftMax, existingMax) + 1);
    setEpisodes((prev) => [...prev, draft]);
    setCollapsedEpisodes((prev) => {
      const next: Record<string, boolean> = { ...prev };
      episodes.forEach((episode) => {
        next[episode.id] = true;
      });
      next[draft.id] = false;
      return next;
    });
    setErrorMessage("");
  };

  const removeEpisode = (episodeId: string) => {
    setEpisodes((prev) =>
      prev.length <= 1 ? prev : prev.filter((episode) => episode.id !== episodeId),
    );
  };

  const handleEpisodeCaptionFile = async (
    episodeId: string,
    file: File | null,
  ) => {
    if (!file) return;
    if (file.size > 1024 * 1024) {
      setErrorMessage("Captions file must be 1 MB or smaller.");
      return;
    }
    try {
      const text = await file.text();
      const vtt = normalizeCaptionsToVtt(text, file.name);
      if (parseVttCues(vtt).length === 0) {
        setErrorMessage("Captions file has no readable cues.");
        return;
      }
      const lowerName = file.name.toLowerCase();
      const language = lowerName.includes(".rw.")
        ? "rw"
        : lowerName.includes(".fr.")
          ? "fr"
          : "en";
      updateEpisode(episodeId, {
        captionsVtt: vtt,
        captionsLanguage: language,
        captionFileName: file.name,
      });
      setErrorMessage("");
    } catch {
      setErrorMessage("Could not read the captions file.");
    }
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
      return form.isSeries && form.seriesPricing === "whole_series"
        ? "Set a price greater than 0 for the whole series."
        : "Set an amount greater than 0 for paid content.";
    }
    return "";
  };

  const validatePricingStep = () => {
    if (form.isSeries && form.seriesChoice === "existing" && !form.seriesId) {
      return "Choose the series these episodes belong to.";
    }
    if (!form.isPaidContent) return "";
    const needsSharedPrice =
      !form.isSeries || form.seriesPricing === "whole_series";
    if (needsSharedPrice && !lockWholeSeriesPricing && Number(form.amount) <= 0) {
      return form.isSeries
        ? "Set a price greater than 0 for the whole series."
        : "Set an amount greater than 0 for paid content.";
    }
    return "";
  };

  const validateDetailsStep = () => {
    if (!form.isSeries) {
      if (!selectedFile) return "Please choose a video file to upload.";
      if (!form.title.trim()) return "Video title is required.";
      if (!form.description.trim()) return "Video description is required.";
      return "";
    }

    if (form.seriesChoice === "existing") {
      if (!form.seriesId) return "Choose the series these episodes belong to.";
    } else if (!form.seriesTitle.trim()) {
      return "Series title is required.";
    }

    if (episodes.length === 0) return "Add at least one episode.";

    const usedNumbers = new Set<number>(
      form.seriesChoice === "existing"
        ? selectedExistingSeries?.episodeNumbers || []
        : [],
    );

    for (let index = 0; index < episodes.length; index += 1) {
      const episode = episodes[index];
      const label = `Episode ${episode.episodeNumber || index + 1}`;
      if (!episode.file) {
        return `Choose the video file for ${label}.`;
      }
      if (!episode.title.trim()) {
        return `${label} title is required.`;
      }
      if (!episode.description.trim()) {
        return `${label} description is required.`;
      }
      const episodeNumber = Number(episode.episodeNumber);
      if (!Number.isInteger(episodeNumber) || episodeNumber < 1) {
        return `${label} number must be a positive whole number.`;
      }
      if (usedNumbers.has(episodeNumber)) {
        return form.seriesChoice === "existing"
          ? `Episode ${episodeNumber} already exists in this series.`
          : `Episode ${episodeNumber} is used more than once. Give each episode its own number.`;
      }
      if (episodeHasOwnPrice && Number(episode.amount) <= 0) {
        return `Set a price greater than 0 for ${label}.`;
      }
      usedNumbers.add(episodeNumber);
    }

    return "";
  };

  const scrollBodyTop = () => {
    scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goToStep = (nextStep: CreateStep) => {
    if (isEditing) return;
    setErrorMessage("");
    if (nextStep > step) {
      if (step === 1) {
        const validationError = validatePricingStep();
        if (validationError) {
          setErrorMessage(validationError);
          return;
        }
      }
      if (step === 2) {
        const validationError = validateDetailsStep();
        if (validationError) {
          setErrorMessage(validationError);
          setCollapsedEpisodes({});
          return;
        }
      }
    }
    setStep(nextStep);
    scrollBodyTop();
  };

  const handleSeriesCreate = () => {
    const validationError = validateDetailsStep();
    if (validationError) {
      setErrorMessage(validationError);
      setCollapsedEpisodes({});
      return;
    }

    setErrorMessage("");
    const isExisting = form.seriesChoice === "existing";
    const resolvedSeriesId = isExisting ? form.seriesId : generateSeriesId();
    const resolvedSeriesTitle = isExisting
      ? selectedExistingSeries?.title || form.seriesTitle.trim()
      : form.seriesTitle.trim();
    const sharedTags = splitTags(form.tags);

    for (const episode of episodes) {
      if (!episode.file) continue;
      const amount = !form.isPaidContent
        ? 0
        : form.seriesPricing === "per_episode"
          ? Number(episode.amount || 0)
          : Number(form.amount || 0);
      startVodUpload({
        file: episode.file,
        title: episode.title.trim(),
        description: episode.description.trim(),
        visibility: "public",
        tags: sharedTags,
        amount,
        currency: form.currency,
        isPaidContent: form.isPaidContent,
        seriesId: resolvedSeriesId,
        seriesTitle: resolvedSeriesTitle,
        seriesPricing: form.seriesPricing,
        episodeNumber: Number(episode.episodeNumber),
        ...(episode.captionsVtt
          ? {
              captionsVtt: episode.captionsVtt,
              captionsLanguage: episode.captionsLanguage || "en",
            }
          : {}),
        queryClient,
      });
    }

    onSaved();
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
      amount: form.isPaidContent ? Number(form.amount || 0) : 0,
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

    if (step === 1) {
      goToStep(2);
      return;
    }

    if (step === 2) {
      goToStep(3);
      return;
    }

    if (form.isSeries) {
      handleSeriesCreate();
      return;
    }

    handleCreate();
  };

  if (!open || !mounted) return null;

  const isBusy = isUploading || updateMutation.isPending;
  const captionCueCount = form.captionsVtt
    ? parseVttCues(form.captionsVtt).length
    : 0;
  const sharedAmountLabel = form.isSeries
    ? form.seriesPricing === "whole_series"
      ? "Price for whole series"
      : "Price per episode"
    : "Amount";
  const publishLabel = form.isSeries
    ? episodes.length > 1
      ? `Publish ${episodes.length} episodes`
      : "Publish episode"
    : "Publish video";
  const modalTitle = isEditing
    ? "Edit video details"
    : form.isSeries
      ? form.seriesChoice === "existing" && form.seriesId
        ? "Add episodes to series"
        : "Create a series"
      : "Add a video on demand";
  const modalDescription = isEditing
    ? "Update the details, captions and pricing for this video."
    : form.isSeries
      ? "Set how the series is priced, then add each episode with its own video, details and price."
      : "Choose how the video is priced, then add the file, details and captions.";

  const stepItems: Array<{ id: CreateStep; label: string }> = [
    { id: 1, label: "Pricing" },
    { id: 2, label: form.isSeries ? "Episodes & details" : "Video details" },
    { id: 3, label: "Review" },
  ];

  const uploadProgressCard =
    isUploading && activeJob ? (
      <div className="rounded-2xl border border-border bg-background-elevated p-3">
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
          You can close this window — the upload keeps running and its progress
          stays visible on the page.
        </p>
      </div>
    ) : null;

  const pricingSection = (
    <div className={sectionClass}>
      <p className={sectionTitleClass}>Pricing</p>
      <p className={sectionHintClass}>
        {form.isSeries
          ? form.seriesPricing === "whole_series"
            ? "One price unlocks every episode in this series."
            : "Each episode can have its own price."
          : "Choose whether this video is free or paid before publishing."}
      </p>

      {isExistingSeries && selectedExistingSeries && (
        <div className="mt-3 rounded-xl border border-primary/25 bg-primary/5 px-4 py-3 text-xs leading-5 text-text-secondary">
          Pricing follows{" "}
          <span className="font-semibold text-text">
            {selectedExistingSeries.title}
          </span>
          :{" "}
          {selectedExistingSeries.isPaidContent
            ? selectedExistingSeries.pricing === "whole_series"
              ? `whole-series access at ${formatVodMoney(
                  selectedExistingSeries.amount,
                  selectedExistingSeries.currency,
                )}`
              : "per-episode pricing"
            : "free access"}
          .{" "}
          {selectedExistingSeries.pricing === "per_episode" &&
          selectedExistingSeries.isPaidContent
            ? "Set each episode's price in the next step."
            : ""}
        </div>
      )}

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
            disabled={isBusy || isExistingSeries}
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
                  description: "Each episode has its own price.",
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
                  onClick={() => {
                    setForm((prev) => ({
                      ...prev,
                      seriesPricing: option.value,
                    }));
                    setErrorMessage("");
                  }}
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
                    {active && <Check className="h-4 w-4 shrink-0 text-primary" />}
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
        <div className="mt-4">
          {episodeHasOwnPrice && !isEditing ? (
            <div className="rounded-xl border border-dashed border-border bg-background-card px-4 py-3 text-xs leading-5 text-text-muted">
              Each episode has its own price. You will set the price for every
              episode on the next step. Currency applies to the whole series.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className={labelClass}>{sharedAmountLabel}</span>
                <input
                  type="number"
                  min="0"
                  value={form.amount}
                  disabled={isBusy || lockWholeSeriesPricing || isExistingSeries}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      amount: event.target.value,
                    }))
                  }
                  className={inputClass}
                />
              </label>
            </div>
          )}
          <div className="mt-4 max-w-[220px]">
            <label className="block">
              <span className={labelClass}>Currency</span>
              <select
                value={form.currency}
                disabled={isBusy || lockWholeSeriesPricing || isExistingSeries}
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
        </div>
      )}
    </div>
  );

  const publishingTypeSection = (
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
          className={`rounded-2xl border p-4 text-left transition ${
            !form.isSeries
              ? "border-primary/70 bg-primary/10 ring-4 ring-primary/10"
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
            {!form.isSeries && (
              <Check className="ml-auto h-4 w-4 shrink-0 text-primary" />
            )}
          </span>
        </button>

        <button
          type="button"
          onClick={setSeriesVideo}
          disabled={isBusy}
          className={`rounded-2xl border p-4 text-left transition ${
            form.isSeries
              ? "border-primary/70 bg-primary/10 ring-4 ring-primary/10"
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
                Group ordered episodes together or add to an existing series.
              </span>
            </span>
            {form.isSeries && (
              <Check className="ml-auto h-4 w-4 shrink-0 text-primary" />
            )}
          </span>
        </button>
      </div>
    </div>
  );

  const seriesPlanSection = form.isSeries ? (
    <div className={sectionClass}>
      <p className={sectionTitleClass}>Series</p>
      <p className={sectionHintClass}>
        Start a new series, or add new episodes to one you already have.
      </p>

      {existingSeries.length > 0 && (
        <>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              disabled={isBusy}
              onClick={chooseNewSeries}
              className={`rounded-xl border px-4 py-3 text-left transition ${
                form.seriesChoice === "new"
                  ? "border-primary/70 bg-primary/10"
                  : "border-border bg-background-card hover:border-primary/40"
              }`}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-text">
                  New series
                </span>
                {form.seriesChoice === "new" && (
                  <Check className="h-4 w-4 shrink-0 text-primary" />
                )}
              </span>
              <span className="mt-1 block text-xs text-text-muted">
                Create a fresh series with a new name.
              </span>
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
              className={`rounded-xl border px-4 py-3 text-left transition ${
                form.seriesChoice === "existing"
                  ? "border-primary/70 bg-primary/10"
                  : "border-border bg-background-card hover:border-primary/40"
              }`}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-text">
                  Existing series
                </span>
                {form.seriesChoice === "existing" && (
                  <Check className="h-4 w-4 shrink-0 text-primary" />
                )}
              </span>
              <span className="mt-1 block text-xs text-text-muted">
                {existingSeries.length} series available · next episode is added
                automatically.
              </span>
            </button>
          </div>

          {form.seriesChoice === "existing" && (
            <div className="mt-3 space-y-2">
              <p className={labelClass}>Choose a series</p>
              <div className="grid max-h-[320px] gap-2 overflow-y-auto pr-1">
                {existingSeries.map((series) => {
                  const active = form.seriesId === series.id;
                  return (
                    <button
                      key={series.id}
                      type="button"
                      disabled={isBusy}
                      onClick={() => selectExistingSeries(series.id)}
                      className={`rounded-xl border p-4 text-left transition ${
                        active
                          ? "border-primary/70 bg-primary/10 ring-2 ring-primary/15"
                          : "border-border bg-background-card hover:border-primary/40"
                      }`}
                    >
                      <span className="flex items-start justify-between gap-3">
                        <span className="min-w-0">
                          <span className="line-clamp-2 block text-base font-semibold text-text">
                            {series.title}
                          </span>
                          <span className="mt-1 block text-[11px] text-text-muted">
                            {series.count}{" "}
                            {series.count === 1 ? "episode" : "episodes"} · next
                            Ep {series.maxEpisode + 1}
                          </span>
                        </span>
                        <span
                          className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border ${
                            active
                              ? "border-primary bg-primary text-white"
                              : "border-border text-transparent"
                          }`}
                        >
                          <Check className="h-3 w-3" />
                        </span>
                      </span>
                      <span className="mt-2 inline-flex rounded-full bg-background-elevated px-2.5 py-1 text-[11px] font-semibold text-text-secondary">
                        {series.isPaidContent
                          ? series.pricing === "whole_series"
                            ? `Whole series · ${formatVodMoney(
                                series.amount,
                                series.currency,
                              )}`
                            : "Paid per episode"
                          : "Free"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  ) : null;

  const singleDetailsSection = (
    <>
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
      </div>

      <div className={sectionClass}>
        <p className={sectionTitleClass}>Details</p>
        <div className="mt-3 space-y-4">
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
                setForm((prev) => ({
                  ...prev,
                  description: event.target.value,
                }))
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
            htmlFor="dashboard-vod-captions"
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
              id="dashboard-vod-captions"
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
    </>
  );

  const seriesDetailsSection = (
    <>
      <div className={sectionClass}>
        <p className={sectionTitleClass}>Series details</p>
        <p className={sectionHintClass}>
          {isEditing
            ? "Adjust the series name, episode number or pricing scope."
            : form.seriesChoice === "existing" && selectedExistingSeries
              ? "New episodes are added to this series automatically."
              : "Name the series and add shared tags for its episodes."}
        </p>

        <div className="mt-3 space-y-4">
          {isEditing ? (
            <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_140px]">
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
          ) : form.seriesChoice === "existing" && selectedExistingSeries ? (
            <div className="rounded-xl border border-primary/25 bg-primary/5 px-4 py-3">
              <p className="text-xs font-medium uppercase tracking-wide text-text-muted">
                Adding to
              </p>
              <p className="mt-1 text-sm font-semibold text-text">
                {selectedExistingSeries.title}
              </p>
              <p className="mt-1 text-xs text-text-muted">
                {selectedExistingSeries.count}{" "}
                {selectedExistingSeries.count === 1 ? "episode" : "episodes"}{" "}
                · next episode starts at Ep{" "}
                {selectedExistingSeries.maxEpisode + 1}
              </p>
            </div>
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

          {!isEditing && (
            <label className="block">
              <span className={labelClass}>
                Tags{" "}
                <span className="font-normal text-text-muted">
                  (applied to all episodes)
                </span>
              </span>
              <input
                value={form.tags}
                disabled={isBusy}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, tags: event.target.value }))
                }
                placeholder="series, music, teaching"
                className={inputClass}
              />
            </label>
          )}
        </div>
      </div>

      {!isEditing && (
        <div className={sectionClass}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className={sectionTitleClass}>Episodes</p>
              <p className={sectionHintClass}>
                Add episodes one at a time as you go. Each has its own video,
                title, description and optional price and captions.
              </p>
            </div>
            <span className="rounded-full border border-border bg-background-card px-3 py-1 text-[11px] font-semibold text-text-secondary">
              {episodes.length} {episodes.length === 1 ? "episode" : "episodes"}
            </span>
          </div>

          <div className="mt-4 space-y-3">
            {episodes.map((episode, index) => {
              const collapsed = Boolean(collapsedEpisodes[episode.id]);
              return (
                <article
                  key={episode.id}
                  className="overflow-hidden rounded-2xl border border-border bg-background-card"
                >
                  <div className="flex flex-wrap items-center gap-3 px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleEpisodeCollapsed(episode.id)}
                      aria-expanded={!collapsed}
                      aria-label={`${collapsed ? "Expand" : "Minimize"} episode ${
                        episode.episodeNumber || index + 1
                      }`}
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary transition hover:bg-primary/15"
                    >
                      {collapsed ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronUp className="h-4 w-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleEpisodeCollapsed(episode.id)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="text-sm font-semibold text-text">
                        Episode {episode.episodeNumber || index + 1}
                        {episode.title.trim() ? (
                          <span className="font-medium text-text-secondary">
                            {" "}
                            · {episode.title.trim()}
                          </span>
                        ) : null}
                      </p>
                      <p className="truncate text-[11px] text-text-muted">
                        {collapsed
                          ? episode.file
                            ? `${episode.file.name}${
                                episodeHasOwnPrice
                                  ? ` · ${
                                      Number(episode.amount) > 0
                                        ? formatVodMoney(
                                            Number(episode.amount),
                                            form.currency,
                                          )
                                        : "Price not set"
                                    }`
                                  : ""
                              }`
                            : "No video file selected yet"
                          : episode.file
                            ? episode.file.name
                            : "No video file selected yet"}
                      </p>
                    </button>
                    <label className="flex items-center gap-1.5 text-[11px] font-semibold text-text-muted">
                      <span>No.</span>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        aria-label={`Episode ${index + 1} number`}
                        value={episode.episodeNumber}
                        disabled={isBusy}
                        onChange={(event) =>
                          updateEpisode(episode.id, {
                            episodeNumber: event.target.value,
                          })
                        }
                        className="h-9 w-16 rounded-lg border border-border bg-background-elevated px-2 text-center text-xs font-semibold text-text outline-none focus:border-primary"
                      />
                    </label>
                    {episodes.length > 1 && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => removeEpisode(episode.id)}
                        aria-label={`Remove episode ${index + 1}`}
                        className="grid h-9 w-9 place-items-center rounded-lg border border-border bg-background-elevated text-text-secondary transition hover:border-red-500/40 hover:text-red-500"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  {!collapsed && (
                    <div className="space-y-3 border-t border-border-subtle px-4 py-4">
                      <div>
                        {episode.file ? (
                          <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background-elevated px-3 py-2.5">
                            <div className="flex min-w-0 items-center gap-3">
                              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                                <Film className="h-4 w-4" />
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-xs font-semibold text-text">
                                  {episode.file.name}
                                </p>
                                <p className="text-[11px] text-text-muted">
                                  {(episode.file.size / (1024 * 1024)).toFixed(1)} MB
                                </p>
                              </div>
                            </div>
                            {!isBusy && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateEpisode(episode.id, { file: null })
                                }
                                className="shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-500/10"
                              >
                                Remove
                              </button>
                            )}
                          </div>
                        ) : (
                          <label
                            htmlFor={`dashboard-vod-episode-file-${episode.id}`}
                            className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed border-border bg-background-elevated px-3 py-3 transition hover:border-primary/50"
                          >
                            <span className="flex min-w-0 items-center gap-3">
                              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-border bg-background-card text-primary">
                                <UploadCloud className="h-4 w-4" />
                              </span>
                              <span className="min-w-0">
                                <span className="block text-sm font-semibold text-text">
                                  Select episode video
                                </span>
                                <span className="block text-[11px] text-text-muted">
                                  MP4, MOV or another supported video format.
                                </span>
                              </span>
                            </span>
                            <span className="shrink-0 text-xs font-semibold text-primary">
                              Choose file
                            </span>
                            <input
                              id={`dashboard-vod-episode-file-${episode.id}`}
                              type="file"
                              accept="video/*"
                              className="hidden"
                              disabled={isBusy}
                              onChange={(event) =>
                                updateEpisode(episode.id, {
                                  file: event.target.files?.[0] || null,
                                })
                              }
                            />
                          </label>
                        )}
                      </div>

                      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_180px]">
                        <label className="block">
                          <span className={labelClass}>Episode title</span>
                          <input
                            value={episode.title}
                            disabled={isBusy}
                            onChange={(event) =>
                              updateEpisode(episode.id, {
                                title: event.target.value,
                              })
                            }
                            placeholder={`Episode ${episode.episodeNumber || index + 1} — Getting started`}
                            className={inputClass}
                          />
                        </label>

                        {episodeHasOwnPrice ? (
                          <label className="block">
                            <span className={labelClass}>
                              Episode price ({form.currency})
                            </span>
                            <input
                              type="number"
                              min="0"
                              value={episode.amount}
                              disabled={isBusy}
                              onChange={(event) =>
                                updateEpisode(episode.id, {
                                  amount: event.target.value,
                                })
                              }
                              placeholder="0"
                              className={inputClass}
                            />
                          </label>
                        ) : form.isPaidContent && form.seriesPricing === "whole_series" ? (
                          <div className="self-end rounded-xl border border-border bg-background-elevated px-4 py-3 text-xs text-text-muted">
                            Included in{" "}
                            <span className="font-semibold text-text">
                              {formatVodMoney(
                                Number(form.amount || 0),
                                form.currency,
                              )}
                            </span>{" "}
                            whole-series price
                          </div>
                        ) : null}
                      </div>

                      <label className="block">
                        <span className={labelClass}>Episode description</span>
                        <textarea
                          value={episode.description}
                          disabled={isBusy}
                          onChange={(event) =>
                            updateEpisode(episode.id, {
                              description: event.target.value,
                            })
                          }
                          placeholder="Describe what this episode covers."
                          className={`${textareaClass} min-h-[88px]`}
                        />
                      </label>

                      <div>
                        {episode.captionsVtt ? (
                          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-background-elevated px-3 py-2">
                            <FileText className="h-4 w-4 shrink-0 text-primary" />
                            <span className="min-w-0 flex-1 truncate text-xs font-medium text-text">
                              {episode.captionFileName || "Captions attached"}
                            </span>
                            <select
                              value={episode.captionsLanguage}
                              disabled={isBusy}
                              aria-label={`Episode ${index + 1} captions language`}
                              onChange={(event) =>
                                updateEpisode(episode.id, {
                                  captionsLanguage: event.target.value,
                                })
                              }
                              className="h-8 rounded-lg border border-border bg-background-card px-2 text-[11px] font-medium text-text outline-none focus:border-primary"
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
                                onClick={() =>
                                  updateEpisode(episode.id, {
                                    captionsVtt: "",
                                    captionFileName: "",
                                  })
                                }
                                className="rounded-lg px-2 py-1 text-[11px] font-semibold text-red-600 transition hover:bg-red-500/10"
                              >
                                Remove
                              </button>
                            )}
                          </div>
                        ) : (
                          <label
                            htmlFor={`dashboard-vod-episode-captions-${episode.id}`}
                            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-border bg-background-elevated px-3 py-2 text-xs font-semibold text-text-secondary transition hover:border-primary/50 hover:text-text"
                          >
                            <FileText className="h-3.5 w-3.5 text-primary" />
                            Add captions
                            <span className="font-normal text-text-muted">
                              (.vtt or .srt, optional)
                            </span>
                            <input
                              id={`dashboard-vod-episode-captions-${episode.id}`}
                              type="file"
                              accept=".vtt,.srt,text/vtt,application/x-subrip"
                              className="hidden"
                              disabled={isBusy}
                              onChange={(event) => {
                                const file = event.target.files?.[0] || null;
                                void handleEpisodeCaptionFile(episode.id, file);
                                event.target.value = "";
                              }}
                            />
                          </label>
                        )}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          <button
            type="button"
            disabled={isBusy}
            onClick={addEpisode}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-background-card px-4 py-3 text-sm font-semibold text-primary transition hover:border-primary/50 hover:bg-primary/5 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            Add another episode
          </button>
        </div>
      )}
    </>
  );

  const reviewPlanSummary = (
    <div className={sectionClass}>
      <p className={sectionTitleClass}>Publishing plan</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-border bg-background-card px-4 py-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-text-muted">
            Format
          </p>
          <p className="mt-1 text-sm font-semibold text-text">
            {form.isSeries
              ? form.seriesChoice === "existing" && selectedExistingSeries
                ? `Existing series · ${selectedExistingSeries.title}`
                : `New series · ${form.seriesTitle.trim() || "Untitled series"}`
              : "Single video"}
          </p>
          {form.isSeries && (
            <p className="mt-1 text-xs text-text-muted">
              {episodes.length}{" "}
              {episodes.length === 1 ? "episode" : "episodes"} ·{" "}
              {form.seriesPricing === "whole_series"
                ? "Whole-series pricing"
                : "Per-episode pricing"}
            </p>
          )}
        </div>
        <div className="rounded-xl border border-border bg-background-card px-4 py-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-text-muted">
            Pricing
          </p>
          <p className="mt-1 text-sm font-semibold text-text">
            {form.isPaidContent
              ? episodeHasOwnPrice
                ? "Each episode has its own price"
                : formatVodMoney(Number(form.amount || 0), form.currency)
              : "Free"}
          </p>
          {form.isPaidContent && (
            <p className="mt-1 text-xs text-text-muted">
              Currency: {form.currency}
            </p>
          )}
        </div>
      </div>
    </div>
  );

  const reviewSingleSection = (
    <div className={sectionClass}>
      <p className={sectionTitleClass}>Video summary</p>
      <div className="mt-3 space-y-2 rounded-xl border border-border bg-background-card p-4 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold text-text">
            {form.title.trim() || "Untitled video"}
          </span>
          <span className="rounded-full bg-background-elevated px-2.5 py-1 text-[11px] font-semibold text-text-secondary">
            Single video
          </span>
        </div>
        <p className="text-xs leading-5 text-text-muted">
          {form.description.trim() || "No description yet."}
        </p>
        <div className="flex flex-wrap gap-2 border-t border-border-subtle pt-3 text-[11px] text-text-muted">
          <span className="rounded-full bg-background-elevated px-2.5 py-1">
            {selectedFile ? selectedFile.name : "No file selected"}
          </span>
          {splitTags(form.tags).map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-background-elevated px-2.5 py-1"
            >
              #{tag}
            </span>
          ))}
          <span className="rounded-full bg-background-elevated px-2.5 py-1">
            {form.captionsVtt ? `${captionCueCount} caption cues` : "No captions"}
          </span>
        </div>
      </div>
    </div>
  );

  const reviewEpisodesSection = (
    <div className={sectionClass}>
      <p className={sectionTitleClass}>Episode summary</p>
      <p className={sectionHintClass}>
        These episodes will upload and publish together.
      </p>
      <div className="mt-3 space-y-2">
        {episodes.map((episode, index) => (
          <div
            key={episode.id}
            className="rounded-xl border border-border bg-background-card px-4 py-3"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-text">
                  Episode {episode.episodeNumber || index + 1} ·{" "}
                  {episode.title.trim() || "Untitled episode"}
                </p>
                <p className="mt-0.5 truncate text-xs text-text-muted">
                  {episode.file ? episode.file.name : "No video file selected"}
                </p>
              </div>
              <span className="rounded-full bg-background-elevated px-2.5 py-1 text-[11px] font-semibold text-text-secondary">
                {!form.isPaidContent
                  ? "Free"
                  : form.seriesPricing === "per_episode"
                    ? formatVodMoney(Number(episode.amount || 0), form.currency)
                    : "Included in series"}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const editFormBody = (
    <div className="space-y-4">
      {form.isSeries && (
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
              : form.isPaidContent
                ? "Viewers pay per episode"
                : "Free access"}
          </p>
        </div>
      )}

      {form.isSeries && seriesDetailsSection}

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
            htmlFor="dashboard-vod-captions-edit"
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
              id="dashboard-vod-captions-edit"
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

      {pricingSection}
    </div>
  );

  const createBody =
    step === 1 ? (
      <div className="space-y-4">
        {publishingTypeSection}
        {seriesPlanSection}
        {pricingSection}
      </div>
    ) : step === 2 ? (
      <div className="space-y-4">
        {form.isSeries ? seriesDetailsSection : singleDetailsSection}
      </div>
    ) : (
      <div className="space-y-4">
        {reviewPlanSummary}
        {form.isSeries ? reviewEpisodesSection : reviewSingleSection}
        {!form.isSeries && uploadProgressCard}
        {form.isSeries && (
          <div className={sectionClass}>
            <p className="text-xs leading-5 text-text-muted">
              After publishing, every episode uploads in parallel and appears in
              your videos list with its own progress.
            </p>
          </div>
        )}
      </div>
    );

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
      <div
        className={`flex max-h-[calc(100dvh-32px)] w-full ${
          isEditing ? "max-w-3xl" : "max-w-5xl"
        } flex-col overflow-hidden rounded-[24px] border border-border bg-background-card shadow-2xl`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-border-subtle px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h3 id="vod-upload-title" className="text-lg font-semibold text-text">
              {modalTitle}
            </h3>
            <p className="mt-1 text-[13px] leading-5 text-text-secondary">
              {modalDescription}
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

        {!isEditing && (
          <div className="border-b border-border-subtle px-5 py-3 sm:px-6">
            <ol className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              {stepItems.map((item, index) => {
                const active = step === item.id;
                const complete = step > item.id;
                return (
                  <li key={item.id} className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isBusy || item.id > step}
                      onClick={() => {
                        if (item.id < step) goToStep(item.id);
                      }}
                      className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 transition ${
                        active
                          ? "bg-primary text-white"
                          : complete
                            ? "bg-primary/10 text-primary hover:bg-primary/15"
                            : "bg-background-elevated text-text-muted"
                      } disabled:cursor-default`}
                    >
                      <span
                        className={`grid h-5 w-5 place-items-center rounded-full text-[10px] font-black ${
                          active
                            ? "bg-white/20 text-white"
                            : complete
                              ? "bg-primary text-white"
                              : "bg-border-subtle text-text-muted"
                        }`}
                      >
                        {complete ? <Check className="h-3 w-3" /> : item.id}
                      </span>
                      {item.label}
                    </button>
                    {index < stepItems.length - 1 && (
                      <span className="h-px w-4 bg-border" aria-hidden="true" />
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div
            ref={scrollRef}
            className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6"
          >
            {isEditing ? editFormBody : createBody}

            {isUploading && activeJob && !form.isSeries && step !== 3 && uploadProgressCard}

            {(errorMessage || (activeJob?.phase === "failed" ? activeJob.error : "")) && (
              <div
                role="alert"
                className="mt-4 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400"
              >
                {errorMessage || activeJob?.error}
              </div>
            )}
          </div>

          <div className="flex shrink-0 flex-col-reverse gap-3 border-t border-border-subtle px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div>
              {!isEditing && step > 1 ? (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => goToStep((step - 1) as CreateStep)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-border bg-background-elevated px-5 py-2.5 text-sm font-semibold text-text-secondary transition hover:bg-border-subtle hover:text-text sm:w-auto"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </button>
              ) : null}
            </div>
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <ActionButton type="button" variant="secondary" onClick={onClose}>
                {isUploading ? "Close" : "Cancel"}
              </ActionButton>
              {isEditing ? (
                <ActionButton type="submit" disabled={isBusy}>
                  {isBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                  Save changes
                </ActionButton>
              ) : step < 3 ? (
                <ActionButton type="submit" disabled={isBusy}>
                  Next: {step === 1 ? "Details" : "Review"}
                  <ArrowRight className="h-4 w-4" />
                </ActionButton>
              ) : (
                <ActionButton type="submit" disabled={isBusy}>
                  {isBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                  {publishLabel}
                </ActionButton>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
