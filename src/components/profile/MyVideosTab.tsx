// src/components/profile/MyVideosTab.tsx

"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  Edit3,
  Eye,
  FileText,
  Film,
  Loader2,
  Lock,
  Play,
  Plus,
  Search,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import SeriesFeaturedImage from "@/components/vod/SeriesFeaturedImage";
import {
  deleteVodVideo,
  formatVodMoney,
  getMyVodPaymentsSummary,
  getVodThumbnail,
  listVodVideos,
  updateVodVideo,
  VodCurrency,
  VodSeriesPricing,
  VodVideo,
  VodVisibility,
} from "@/services/vod";
import VodUploadProgressPanel from "@/components/vod/VodUploadProgressPanel";
import {
  isVodUploadActive,
  startVodUpload,
  useVodUploadJob,
} from "@/lib/vod-upload-manager";
import { normalizeCaptionsToVtt, parseVttCues } from "@/lib/vtt";

type Props = {
  locale: string;
  profile?: any;
};

type FormState = {
  title: string;
  description: string;
  visibility: VodVisibility;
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
  visibility: "public",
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

function splitTags(value: string) {
  return value
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
}

function uniqueTruthyValues(values: Array<string | null | undefined>) {
  return Array.from(
    new Set(
      values
        .map((value) => (typeof value === "string" ? value.trim() : ""))
        .filter(Boolean),
    ),
  );
}

function getProfileOwnerIds(profile?: any) {
  return uniqueTruthyValues([
    profile?.userId,
    profile?.user_id,
    profile?.user?.id,
    profile?.ownerId,
    profile?.owner_id,
    profile?.createdBy,
    profile?.created_by,
    profile?.id,
  ]);
}

function getVideoOwnerIds(video: any) {
  return uniqueTruthyValues([
    video?.userId,
    video?.user_id,
    video?.ownerId,
    video?.owner_id,
    video?.createdBy,
    video?.created_by,
    video?.profileId,
    video?.profile_id,
    video?.creatorProfileId,
    video?.creator_profile_id,
    video?.profile?.id,
    video?.user?.id,
  ]);
}

function isMyVideo(video: VodVideo, profile?: any) {
  const profileOwnerIds = getProfileOwnerIds(profile);
  const videoOwnerIds = getVideoOwnerIds(video);

  if (profileOwnerIds.length === 0 || videoOwnerIds.length === 0) return true;

  return videoOwnerIds.some((ownerId) => profileOwnerIds.includes(ownerId));
}

function getMuxPlaybackId(video: any) {
  if (!video) return null;

  if (typeof video.publicPlaybackId === "string" && video.publicPlaybackId) {
    return video.publicPlaybackId;
  }

  if (typeof video.playbackId === "string" && video.playbackId) {
    return video.playbackId;
  }

  if (typeof video.playbackIds?.public === "string" && video.playbackIds.public) {
    return video.playbackIds.public;
  }

  const playbackIds = Array.isArray(video.playbackIds) ? video.playbackIds : [];

  const publicPlayback = playbackIds.find(
    (item: { id?: string; policy?: string }) => item?.policy === "public",
  );

  if (publicPlayback?.id) return publicPlayback.id;

  const firstPlayback = playbackIds.find((item: { id?: string }) => item?.id);

  if (firstPlayback?.id) return firstPlayback.id;

  return null;
}

function getMuxPosterUrl(video: any) {
  const playbackId = getMuxPlaybackId(video);

  if (!playbackId) return getVodThumbnail(video);

  return `https://image.mux.com/${playbackId}/thumbnail.jpg?time=2&width=1200&fit_mode=preserve`;
}

function getMuxAnimatedGifUrl(video: any) {
  const playbackId = getMuxPlaybackId(video);

  if (!playbackId) return "";

  return `https://image.mux.com/${playbackId}/animated.gif?start=1&end=4&fps=12&width=640`;
}

function getMuxPreviewUrl(video: any) {
  const playbackId = getMuxPlaybackId(video);

  if (!playbackId) return "";

  return `https://stream.mux.com/${playbackId}.m3u8`;
}

function formatVideoDate(date?: string) {
  if (!date) return "Recently added";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Recently added";

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(parsed);
}

function MuxPreviewVideo({
  video,
  posterOnly = false,
  autoPlay = true,
  className = "",
}: {
  video: any;
  posterOnly?: boolean;
  autoPlay?: boolean;
  className?: string;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const previewUrl = useMemo(() => getMuxPreviewUrl(video), [video]);
  const posterUrl = useMemo(() => getMuxPosterUrl(video), [video]);

  useEffect(() => {
    if (posterOnly || !autoPlay) return;

    const videoEl = videoRef.current;

    if (!videoEl || !previewUrl) return;

    let hls: any;
    let cancelled = false;

    async function attachPreview() {
      if (!videoEl) return;

      try {
        videoEl.muted = true;
        videoEl.loop = true;
        videoEl.playsInline = true;
        videoEl.autoplay = true;

        if (previewUrl.includes(".m3u8")) {
          if (videoEl.canPlayType("application/vnd.apple.mpegurl")) {
            videoEl.src = previewUrl;
          } else {
            const Hls = (await import("hls.js")).default;

            if (cancelled) return;

            if (Hls.isSupported()) {
              hls = new Hls({
                enableWorker: true,
                lowLatencyMode: false,
                maxBufferLength: 20,
              });

              hls.loadSource(previewUrl);
              hls.attachMedia(videoEl);
            } else {
              videoEl.src = previewUrl;
            }
          }
        } else {
          videoEl.src = previewUrl;
        }

        await videoEl.play().catch(() => {});
      } catch {
        // Keep poster fallback.
      }
    }

    attachPreview();

    return () => {
      cancelled = true;

      try {
        if (hls) hls.destroy();
      } catch {}

      try {
        videoEl.pause();
        videoEl.removeAttribute("src");
        videoEl.load();
      } catch {}
    };
  }, [previewUrl, posterOnly, autoPlay]);

  if (!previewUrl || posterOnly) {
    return (
      <img
        src={posterUrl}
        alt={video?.title || "Video preview"}
        className={className}
      />
    );
  }

  return (
    <video
      ref={videoRef}
      poster={posterUrl}
      muted
      loop
      playsInline
      autoPlay={autoPlay}
      className={className}
    />
  );
}

function LocalVideoPreview({
  file,
  className = "",
}: {
  file: File;
  className?: string;
}) {
  const [url, setUrl] = useState("");

  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);

    setUrl(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  if (!url) {
    return (
      <div className={className}>
        <Film className="h-10 w-10 text-white/30" />
      </div>
    );
  }

  return (
    <video
      src={url}
      muted
      loop
      playsInline
      autoPlay
      className={className}
    />
  );
}

function VideoCard({
  video,
  locale,
  onEdit,
  onDelete,
}: {
  video: VodVideo;
  locale: string;
  onEdit: (video: VodVideo) => void;
  onDelete: (video: VodVideo) => void;
}) {
  const [hovered, setHovered] = useState(false);

  const hasMuxPreview = Boolean(getMuxPreviewUrl(video));
  const posterUrl = getMuxPosterUrl(video);
  const gifUrl = getMuxAnimatedGifUrl(video);

  return (
    <article className="group overflow-hidden rounded-[28px] border border-[#EAECF0] bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
      <div
        className="relative aspect-video overflow-hidden bg-gradient-to-br from-[#3B424E] via-[#582898] to-[#f71849]"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        {hasMuxPreview && hovered ? (
          <MuxPreviewVideo
            video={video}
            className="h-full w-full object-cover opacity-95"
          />
        ) : gifUrl && hovered ? (
          <img
            src={gifUrl}
            alt={video.title}
            className="h-full w-full object-cover opacity-95"
          />
        ) : video.seriesId ? (
          <SeriesFeaturedImage
            src={posterUrl}
            alt={video.title}
            imageClassName="opacity-95 transition duration-500 group-hover:scale-105"
          />
        ) : (
          <img
            src={posterUrl}
            alt={video.title}
            className="h-full w-full object-cover opacity-90 transition duration-500 group-hover:scale-105"
          />
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-[#111827]/75 via-[#111827]/15 to-white/5" />

        <div className="absolute left-4 top-4 flex flex-wrap gap-2">
          <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-semibold uppercase text-[#f71849]">
            {video.visibility || "public"}
          </span>

          {video.isPaidContent ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/18 px-3 py-1 text-xs font-semibold uppercase text-white ring-1 ring-white/20 backdrop-blur-md">
              <Lock className="h-3 w-3" />
              Paid
            </span>
          ) : (
            <span className="rounded-full bg-white/18 px-3 py-1 text-xs font-semibold uppercase text-white ring-1 ring-white/20 backdrop-blur-md">
              Free
            </span>
          )}
        </div>

        <div className="absolute inset-0 flex items-center justify-center opacity-0 transition group-hover:opacity-100">
          <Link
            href={`/${locale}/browse/videos/${video.id}`}
            className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-[#f71849] shadow-lg transition hover:scale-110"
          >
            <Play className="h-6 w-6 fill-current" />
          </Link>
        </div>
      </div>

      <div className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h3 className="line-clamp-1 text-lg font-semibold text-gray-950">
              {video.title}
            </h3>

            <p className="mt-1 text-xs font-medium uppercase tracking-wide text-gray-400">
              {video.seriesId
                ? `${video.seriesTitle || "Series"} · Episode ${video.episodeNumber ?? 1}`
                : formatVideoDate(video.createdAt)}
            </p>
          </div>

          <p className="shrink-0 text-right text-sm font-semibold text-[#f71849]">
            {video.isPaidContent
              ? formatVodMoney(video.amount, video.currency)
              : "Free"}
          </p>
        </div>

        <p className="mt-3 line-clamp-2 text-sm font-normal leading-6 text-gray-500">
          {video.description}
        </p>

        {video.tags?.length ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {video.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-[#fff0f4] px-3 py-1 text-xs font-medium text-[#f71849]"
              >
                {tag}
              </span>
            ))}
          </div>
        ) : null}

        <div className="mt-5 grid grid-cols-[1fr_auto_auto] gap-2">
          <Link
            href={`/${locale}/browse/videos/${video.id}`}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-gray-200 px-4 py-3 text-sm font-medium text-gray-800 transition hover:bg-gray-50"
          >
            <Eye className="h-4 w-4" />
            View
          </Link>

          <button
            type="button"
            onClick={() => onEdit(video)}
            className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-gray-200 text-gray-600 transition hover:bg-gray-50 hover:text-[#f71849]"
            title="Edit video"
          >
            <Edit3 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => onDelete(video)}
            className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600 transition hover:bg-red-100"
            title="Delete video"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </article>
  );
}

export default function MyVideosTab({ locale, profile }: Props) {
  const queryClient = useQueryClient();

  const [mounted, setMounted] = useState(false);
  const [query, setQuery] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingVideo, setEditingVideo] = useState<VodVideo | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<VodVideo | null>(null);
  const [deleteCountdown, setDeleteCountdown] = useState(5);
  const [form, setForm] = useState<FormState>(emptyForm);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [captionFileName, setCaptionFileName] = useState("");
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState("");
  const activeJob = useVodUploadJob(activeJobId);
  const isUploadingVideo = Boolean(activeJob && isVodUploadActive(activeJob));

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (showModal && activeJob?.phase === "completed") {
      closeModal();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showModal, activeJob?.phase]);

  useEffect(() => {
    if (!showModal) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeModal();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showModal]);

  const videosQuery = useQuery({
    queryKey: ["vod-videos"],
    queryFn: listVodVideos,
    staleTime: 1000 * 60,
  });

  const allVideos = (videosQuery.data || []) as VodVideo[];

  const myVideos = useMemo(() => {
    return allVideos.filter((video) => isMyVideo(video, profile));
  }, [allVideos, profile]);

  const filteredVideos = useMemo(() => {
    const value = query.trim().toLowerCase();

    return myVideos.filter((video) => {
      return (
        !value ||
        video.title?.toLowerCase().includes(value) ||
        video.description?.toLowerCase().includes(value) ||
        video.tags?.some((tag) => tag.toLowerCase().includes(value))
      );
    });
  }, [myVideos, query]);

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
      map.set(item.seriesId, {
        id: item.seriesId,
        title: item.seriesTitle || "Untitled series",
        count: (current?.count || 0) + 1,
        maxEpisode: Math.max(
          current?.maxEpisode || 0,
          Number(item.episodeNumber || 0),
        ),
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

  const summaryQuery = useQuery({
    queryKey: ["vod-payments-summary"],
    queryFn: getMyVodPaymentsSummary,
    staleTime: 30_000,
  });
  const paymentSummary = summaryQuery.data;
  const summaryCurrency =
    paymentSummary?.summary.currency ||
    myVideos.find((video) => video.isPaidContent)?.currency ||
    "RWF";
  const summaryCount = (value?: number) => {
    if (summaryQuery.isLoading) return "…";
    if (summaryQuery.isError) return "—";
    return String(value ?? 0);
  };
  const summaryMoney = (value?: number) => {
    if (summaryQuery.isLoading) return "…";
    if (summaryQuery.isError) return "—";
    return formatVodMoney(value ?? 0, summaryCurrency as VodCurrency);
  };

  useEffect(() => {
    if (!deleteTarget) return;

    setDeleteCountdown(5);

    const timer = window.setInterval(() => {
      setDeleteCountdown((current) => {
        if (current <= 1) {
          window.clearInterval(timer);
          return 0;
        }

        return current - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [deleteTarget]);

  const updateMutation = useMutation({
    mutationFn: ({ videoId, payload }: { videoId: string; payload: any }) =>
      updateVodVideo(videoId, payload),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["vod-videos"] });
      queryClient.invalidateQueries({
        queryKey: ["vod-video", variables.videoId],
      });
      closeModal();
    },
    onError: (error: any) => {
      setUploadError(
        error?.response?.data?.message ||
          error?.message ||
          "Failed to update this video. Please try again.",
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteVodVideo,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vod-videos"] });
      queryClient.invalidateQueries({ queryKey: ["vod-payments-summary"] });
      setDeleteTarget(null);
    },
  });

  const openCreateModal = () => {
    setEditingVideo(null);
    setForm(emptyForm);
    setSelectedFile(null);
    setCaptionFileName("");
    setActiveJobId(null);
    setUploadError("");
    setShowModal(true);
  };

  const openEditModal = (video: VodVideo) => {
    setEditingVideo(video);
    setForm({
      title: video.title || "",
      description: video.description || "",
      visibility: video.visibility || "public",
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
    setCaptionFileName(video.captionsVtt ? "Current captions" : "");
    setActiveJobId(null);
    setUploadError("");
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingVideo(null);
    setForm(emptyForm);
    setSelectedFile(null);
    setCaptionFileName("");
    setActiveJobId(null);
    setUploadError("");
  };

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

  const handleProfileCaptionFile = async (file: File | null) => {
    if (!file) return;
    if (file.size > 1024 * 1024) {
      setUploadError("Captions file must be 1 MB or smaller.");
      return;
    }
    try {
      const vtt = normalizeCaptionsToVtt(await file.text(), file.name);
      if (parseVttCues(vtt).length === 0) {
        setUploadError(
          "No caption cues were found. Upload a valid .vtt or .srt file.",
        );
        return;
      }
      setForm((prev) => ({ ...prev, captionsVtt: vtt }));
      setCaptionFileName(file.name);
      setUploadError("");
    } catch {
      setUploadError("Could not read the captions file.");
    }
  };

  const validateFormFields = (creating: boolean) => {
    if (creating && !selectedFile) {
      return "Please choose a video file.";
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
        if (!form.seriesId) return "Choose the series this episode belongs to.";
      } else if (!form.seriesTitle.trim()) {
        return "Series title is required.";
      }
      const episodeNumber = Number(form.episodeNumber);
      if (!Number.isInteger(episodeNumber) || episodeNumber < 1) {
        return "Episode number must be a positive whole number.";
      }
    }
    const lockWhole =
      creating &&
      form.isSeries &&
      form.seriesChoice === "existing" &&
      form.seriesPricing === "whole_series";
    if (form.isPaidContent && !lockWhole && Number(form.amount) <= 0) {
      return "Set an amount greater than 0 for paid content.";
    }
    return "";
  };

  const buildSeriesPayload = () => {
    if (!form.isSeries) return {};
    if (editingVideo) {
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
    const validationError = validateFormFields(true);
    if (validationError) {
      setUploadError(validationError);
      return;
    }
    if (!selectedFile) return;

    setUploadError("");

    const job = startVodUpload({
      file: selectedFile,
      title: form.title.trim(),
      description: form.description.trim(),
      visibility: form.visibility,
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
    setUploadError("");

    if (editingVideo) {
      const validationError = validateFormFields(false);
      if (validationError) {
        setUploadError(validationError);
        return;
      }

      updateMutation.mutate({
        videoId: editingVideo.id,
        payload: {
          title: form.title.trim(),
          description: form.description.trim(),
          visibility: form.visibility,
          tags: splitTags(form.tags),
          amount: form.isPaidContent ? Number(form.amount || 0) : 0,
          currency: form.currency,
          isPaidContent: form.isPaidContent,
          ...(form.isSeries ? buildSeriesPayload() : {}),
          captionsVtt: form.captionsVtt || "",
          captionsLanguage: form.captionsVtt
            ? form.captionsLanguage || "en"
            : "",
        },
      });

      return;
    }

    handleCreate();
  };

  const isSaving = updateMutation.isPending || isUploadingVideo;
  const selectedExistingSeries =
    existingSeries.find((item) => item.id === form.seriesId) || null;
  const isExistingSeries =
    !editingVideo && form.isSeries && form.seriesChoice === "existing";
  const lockPricing = isExistingSeries && form.seriesPricing === "whole_series";
  const seriesPricingForForm = isExistingSeries
    ? selectedExistingSeries?.pricing || form.seriesPricing
    : form.seriesPricing;

  const labelClass = "text-[13px] font-medium text-slate-700";
  const inputClass =
    "mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm font-normal text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#f71849] focus:ring-4 focus:ring-[#f71849]/10 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400";
  const textareaClass =
    "mt-2 min-h-[118px] w-full resize-y rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-normal leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#f71849] focus:ring-4 focus:ring-[#f71849]/10";

  const modal = showModal ? (
    <div
      className="fixed inset-0 flex overflow-y-auto bg-slate-950/70 px-4 py-4 backdrop-blur-md sm:py-6"
      style={{ zIndex: 2147483647 }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="video-modal-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          closeModal();
        }
      }}
    >
      <div className="flex min-h-full w-full items-center justify-center">
        <div className="flex max-h-[calc(100dvh-32px)] w-full max-w-5xl flex-col overflow-hidden rounded-[24px] bg-white shadow-[0_30px_120px_rgba(15,23,42,0.45)] ring-1 ring-white/20">
          <div className="shrink-0 border-b border-slate-100 bg-white px-5 py-4 sm:px-6">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="inline-flex items-center gap-2 rounded-full bg-[#fff1f5] px-3 py-1 text-xs font-medium text-[#f71849]">
                  <Film className="h-3.5 w-3.5" />
                  Video
                </div>

                <h3
                  id="video-modal-title"
                  className="mt-3 text-xl font-semibold tracking-tight text-slate-950"
                >
                  {editingVideo ? "Edit video" : "Upload a video"}
                </h3>

                <p className="mt-1 max-w-2xl text-sm font-normal leading-6 text-slate-500">
                  Add the video file, description, visibility and price. The
                  preview updates as you type.
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 hover:text-slate-950"
                aria-label="Close video form"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
            <div className="min-h-0 flex-1 overflow-y-auto bg-slate-50/60 px-5 py-5 sm:px-6">
              <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_400px]">
                <div className="rounded-[22px] border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                  <div className="space-y-5">
                    {!editingVideo && (
                      <div>
                        <label className={labelClass}>Video file</label>

                        <div className="mt-2 overflow-hidden rounded-[20px] border border-dashed border-slate-300 bg-slate-50 transition hover:border-[#f71849]/50 hover:bg-[#fff6f8]">
                          {selectedFile ? (
                            <div className="relative aspect-video overflow-hidden bg-gradient-to-br from-[#3B424E] via-[#582898] to-[#f71849]">
                              <LocalVideoPreview
                                file={selectedFile}
                                className="h-full w-full object-cover opacity-90"
                              />

                              <div className="absolute inset-0 bg-gradient-to-t from-[#111827]/72 via-[#111827]/10 to-white/5" />

                              <div className="absolute bottom-4 left-4 right-4">
                                <p className="line-clamp-1 text-sm font-medium text-white">
                                  {selectedFile.name}
                                </p>
                                <p className="mt-1 text-xs font-normal text-white/70">
                                  Local preview before upload
                                </p>
                              </div>
                            </div>
                          ) : (
                            <div className="px-5 py-9 text-center">
                              <input
                                id="vod-file-upload"
                                type="file"
                                accept="video/*"
                                className="hidden"
                                onChange={(event) =>
                                  setSelectedFile(event.target.files?.[0] || null)
                                }
                              />

                              <label
                                htmlFor="vod-file-upload"
                                className="mx-auto flex max-w-md cursor-pointer flex-col items-center justify-center"
                              >
                                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-[#f71849] shadow-sm ring-1 ring-slate-200">
                                  <UploadCloud className="h-7 w-7" />
                                </span>

                                <span className="mt-3 text-sm font-medium text-slate-950">
                                  Select video file
                                </span>

                                <span className="mt-1 text-xs font-normal leading-5 text-slate-500">
                                  MP4, MOV or another supported video format.
                                </span>
                              </label>
                            </div>
                          )}
                        </div>

                        {selectedFile && !isUploadingVideo && (
                          <div className="mt-3 flex flex-wrap gap-2">
                            <label
                              htmlFor="vod-file-upload-replace"
                              className="inline-flex cursor-pointer rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                            >
                              Replace video
                            </label>

                            <input
                              id="vod-file-upload-replace"
                              type="file"
                              accept="video/*"
                              className="hidden"
                              onChange={(event) =>
                                setSelectedFile(event.target.files?.[0] || null)
                              }
                            />

                            <button
                              type="button"
                              onClick={() => setSelectedFile(null)}
                              className="inline-flex rounded-full bg-red-50 px-4 py-2 text-xs font-medium text-red-600 transition hover:bg-red-100"
                            >
                              Remove file
                            </button>
                          </div>
                        )}

                        {isUploadingVideo && activeJob && (
                          <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-3">
                            <div className="flex items-center justify-between gap-3 text-xs font-medium text-slate-700">
                              <span className="truncate">
                                {activeJob.progress >= 100
                                  ? activeJob.statusText || "Processing video"
                                  : `${activeJob.statusText || "Uploading"} ${activeJob.fileName}`}
                              </span>
                              <span className="shrink-0 font-semibold text-slate-950">
                                {activeJob.progress}%
                              </span>
                            </div>

                            <div className="mt-2 h-2 overflow-hidden rounded-full bg-white">
                              <div
                                className={`h-full rounded-full bg-[#f71849] transition-all ${
                                  activeJob.progress >= 100 ? "animate-pulse" : ""
                                }`}
                                style={{ width: `${activeJob.progress}%` }}
                              />
                            </div>

                            <p className="mt-2 text-xs font-normal text-slate-500">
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

                            <p className="mt-1 text-[11px] font-normal text-slate-400">
                              You can close this window — the upload keeps running and its
                              progress stays visible on this page.
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                      <p className={labelClass}>What are you publishing?</p>
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({ ...prev, isSeries: false }))
                          }
                          className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition ${
                            !form.isSeries
                              ? "border-[#f71849] bg-white ring-4 ring-[#f71849]/10"
                              : "border-slate-200 bg-white hover:border-slate-300"
                          }`}
                        >
                          <span
                            className={`mt-0.5 flex h-5 w-5 items-center justify-center rounded-full border ${
                              !form.isSeries
                                ? "border-[#f71849] bg-[#f71849] text-white"
                                : "border-slate-300 bg-white text-transparent"
                            }`}
                          >
                            <Check className="h-3 w-3" />
                          </span>
                          <span>
                            <span className="block text-sm font-medium text-slate-950">
                              Single video
                            </span>
                            <span className="mt-1 block text-xs font-normal leading-5 text-slate-500">
                              Standalone video with its own price.
                            </span>
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              isSeries: true,
                              seriesTitle:
                                prev.seriesTitle ||
                                (prev.title ? `${prev.title}` : ""),
                              seriesChoice:
                                prev.seriesChoice ||
                                (existingSeries.length > 0 ? "existing" : "new"),
                            }))
                          }
                          className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition ${
                            form.isSeries
                              ? "border-[#f71849] bg-white ring-4 ring-[#f71849]/10"
                              : "border-slate-200 bg-white hover:border-slate-300"
                          }`}
                        >
                          <span
                            className={`mt-0.5 flex h-5 w-5 items-center justify-center rounded-full border ${
                              form.isSeries
                                ? "border-[#f71849] bg-[#f71849] text-white"
                                : "border-slate-300 bg-white text-transparent"
                            }`}
                          >
                            <Check className="h-3 w-3" />
                          </span>
                          <span>
                            <span className="block text-sm font-medium text-slate-950">
                              Series / episode
                            </span>
                            <span className="mt-1 block text-xs font-normal leading-5 text-slate-500">
                              Publish as part of a series with ordered episodes.
                            </span>
                          </span>
                        </button>
                      </div>

                      {form.isSeries && (
                        <div className="mt-4 space-y-4 rounded-2xl border border-slate-200 bg-white p-4">
                          {!editingVideo && existingSeries.length > 0 && (
                            <div className="grid gap-2 sm:grid-cols-2">
                              <button
                                type="button"
                                onClick={() =>
                                  setForm((prev) => ({
                                    ...prev,
                                    seriesChoice: "new",
                                    seriesId: "",
                                  }))
                                }
                                className={`rounded-xl border px-4 py-3 text-left text-sm font-medium transition ${
                                  form.seriesChoice === "new"
                                    ? "border-[#f71849] bg-[#fff6f8] text-[#f71849]"
                                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                                }`}
                              >
                                New series
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const first = existingSeries[0];
                                  if (first) selectExistingSeries(first.id);
                                }}
                                className={`rounded-xl border px-4 py-3 text-left text-sm font-medium transition ${
                                  form.seriesChoice === "existing"
                                    ? "border-[#f71849] bg-[#fff6f8] text-[#f71849]"
                                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                                }`}
                              >
                                Existing series
                              </button>
                            </div>
                          )}

                          {!editingVideo &&
                          form.seriesChoice === "existing" &&
                          existingSeries.length > 0 ? (
                            <label className="block">
                              <span className={labelClass}>Series</span>
                              <select
                                value={form.seriesId}
                                onChange={(event) =>
                                  selectExistingSeries(event.target.value)
                                }
                                className={inputClass}
                              >
                                <option value="">Choose a series</option>
                                {existingSeries.map((series) => (
                                  <option key={series.id} value={series.id}>
                                    {series.title} · {series.count} episode
                                    {series.count === 1 ? "" : "s"}
                                  </option>
                                ))}
                              </select>
                            </label>
                          ) : (
                            <label className="block">
                              <span className={labelClass}>Series title</span>
                              <input
                                value={form.seriesTitle}
                                onChange={(event) =>
                                  setForm((prev) => ({
                                    ...prev,
                                    seriesTitle: event.target.value,
                                  }))
                                }
                                placeholder="Mastering photography series"
                                className={inputClass}
                              />
                            </label>
                          )}

                          <div className="grid gap-4 sm:grid-cols-2">
                            <label className="block">
                              <span className={labelClass}>Episode number</span>
                              <input
                                type="number"
                                min="1"
                                step="1"
                                value={form.episodeNumber}
                                onChange={(event) =>
                                  setForm((prev) => ({
                                    ...prev,
                                    episodeNumber: event.target.value,
                                  }))
                                }
                                className={inputClass}
                              />
                            </label>

                            {isExistingSeries && selectedExistingSeries && (
                              <div className="self-end rounded-xl bg-slate-50 px-4 py-3 text-xs font-normal leading-5 text-slate-600">
                                Series pricing:{" "}
                                <span className="font-medium text-slate-900">
                                  {selectedExistingSeries.pricing === "whole_series"
                                    ? "Whole series"
                                    : "Per episode"}
                                </span>
                              </div>
                            )}
                          </div>

                          {editingVideo && (
                            <label className="block">
                              <span className={labelClass}>
                                How should viewers pay?
                              </span>
                              <select
                                value={form.seriesPricing}
                                onChange={(event) =>
                                  setForm((prev) => ({
                                    ...prev,
                                    seriesPricing: event.target
                                      .value as VodSeriesPricing,
                                  }))
                                }
                                className={inputClass}
                              >
                                <option value="per_episode">Per episode</option>
                                <option value="whole_series">Whole series</option>
                              </select>
                            </label>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="block sm:col-span-2">
                        <span className={labelClass}>
                          {form.isSeries ? "Episode title" : "Title"}
                        </span>
                        <input
                          value={form.title}
                          onChange={(event) =>
                            setForm((prev) => ({
                              ...prev,
                              title: event.target.value,
                            }))
                          }
                          placeholder="Mastering photography"
                          className={inputClass}
                        />
                      </label>

                      <label className="block sm:col-span-2">
                        <span className={labelClass}>
                          {form.isSeries ? "Episode description" : "Description"}
                        </span>
                        <textarea
                          value={form.description}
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
                        <span className={labelClass}>Visibility</span>
                        <select
                          value={form.visibility}
                          onChange={(event) =>
                            setForm((prev) => ({
                              ...prev,
                              visibility: event.target.value as VodVisibility,
                            }))
                          }
                          className={inputClass}
                        >
                          <option value="public">Public</option>
                          <option value="unlisted">Unlisted</option>
                          <option value="private">Private</option>
                        </select>
                      </label>

                      <label className="block">
                        <span className={labelClass}>Currency</span>
                        <select
                          value={form.currency}
                          disabled={lockPricing}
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

                      <label className="block">
                        <span className={labelClass}>
                          {form.isSeries &&
                          seriesPricingForForm === "whole_series"
                            ? "Whole-series amount"
                            : form.isSeries
                              ? "Amount per episode"
                              : "Amount"}
                        </span>
                        <input
                          type="number"
                          min="0"
                          value={form.amount}
                          disabled={!form.isPaidContent || lockPricing}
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
                        <span className={labelClass}>Tags</span>
                        <input
                          value={form.tags}
                          onChange={(event) =>
                            setForm((prev) => ({
                              ...prev,
                              tags: event.target.value,
                            }))
                          }
                          placeholder="photography, masterclass"
                          className={inputClass}
                        />
                      </label>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="flex items-center gap-2 text-[13px] font-medium text-slate-700">
                            <FileText className="h-4 w-4" />
                            Captions
                          </p>
                          <p className="mt-1 text-xs font-normal leading-5 text-slate-500">
                            Optional accessibility subtitles shown while the video
                            plays. Upload a .vtt or .srt file up to 1 MB.
                          </p>
                        </div>
                        {form.captionsVtt && (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 ring-1 ring-emerald-200">
                            <Check className="h-3 w-3" />
                            {parseVttCues(form.captionsVtt).length} cues
                          </span>
                        )}
                      </div>

                      {form.captionsVtt ? (
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#fff1f5] text-[#f71849]">
                              <FileText className="h-4 w-4" />
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-slate-950">
                                {captionFileName || "Captions attached"}
                              </p>
                              <p className="text-xs font-normal text-slate-500">
                                {form.captionsLanguage === "rw"
                                  ? "Kinyarwanda"
                                  : form.captionsLanguage === "fr"
                                    ? "French"
                                    : "English"}{" "}
                                subtitles ready
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <label
                              htmlFor="profile-vod-captions-replace"
                              className="inline-flex cursor-pointer rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                            >
                              Replace
                            </label>
                            <input
                              id="profile-vod-captions-replace"
                              type="file"
                              accept=".vtt,.srt,text/vtt,application/x-subrip"
                              className="hidden"
                              disabled={isSaving}
                              onChange={(event) => {
                                const file = event.target.files?.[0] || null;
                                void handleProfileCaptionFile(file);
                                event.target.value = "";
                              }}
                            />
                            <button
                              type="button"
                              disabled={isSaving}
                              onClick={() => {
                                setForm((prev) => ({
                                  ...prev,
                                  captionsVtt: "",
                                  captionsLanguage: "en",
                                }));
                                setCaptionFileName("");
                              }}
                              className="inline-flex rounded-full bg-red-50 px-4 py-2 text-xs font-medium text-red-600 transition hover:bg-red-100 disabled:opacity-60"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      ) : (
                        <label
                          htmlFor="profile-vod-captions"
                          className="mt-3 flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 bg-white px-4 py-3 transition hover:border-[#f71849]/50 hover:bg-[#fff6f8]"
                        >
                          <span className="flex items-center gap-3">
                            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#fff1f5] text-[#f71849]">
                              <UploadCloud className="h-4 w-4" />
                            </span>
                            <span>
                              <span className="block text-sm font-medium text-slate-950">
                                Add captions file
                              </span>
                              <span className="mt-0.5 block text-xs font-normal text-slate-500">
                                .vtt or .srt, up to 1 MB
                              </span>
                            </span>
                          </span>
                          <input
                            id="profile-vod-captions"
                            type="file"
                            accept=".vtt,.srt,text/vtt,application/x-subrip"
                            className="hidden"
                            disabled={isSaving}
                            onChange={(event) => {
                              const file = event.target.files?.[0] || null;
                              void handleProfileCaptionFile(file);
                              event.target.value = "";
                            }}
                          />
                        </label>
                      )}

                      {form.captionsVtt && (
                        <label className="mt-3 block">
                          <span className={labelClass}>Caption language</span>
                          <select
                            value={form.captionsLanguage}
                            onChange={(event) =>
                              setForm((prev) => ({
                                ...prev,
                                captionsLanguage: event.target.value,
                              }))
                            }
                            className={inputClass}
                          >
                            <option value="en">English</option>
                            <option value="rw">Kinyarwanda</option>
                            <option value="fr">French</option>
                          </select>
                        </label>
                      )}
                    </div>

                    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 transition hover:bg-slate-100/70">
                      <div>
                        <p className="text-sm font-medium text-slate-950">
                          Paid content
                        </p>
                        <p className="mt-1 text-xs font-normal text-slate-500">
                          Turn this on when viewers must pay before watching.
                        </p>
                      </div>

                      <span
                        className={[
                          "relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition",
                          form.isPaidContent ? "bg-[#f71849]" : "bg-slate-300",
                        ].join(" ")}
                      >
                        <input
                          type="checkbox"
                          checked={form.isPaidContent}
                          disabled={isSaving || lockPricing}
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
                            form.isPaidContent
                              ? "translate-x-5"
                              : "translate-x-0",
                          ].join(" ")}
                        />
                      </span>
                    </label>

                    {form.isSeries && (
                      <div>
                        <p className={labelClass}>
                          How should viewers pay?
                        </p>
                        <div className="mt-2 grid gap-2 sm:grid-cols-2">
                          {(
                            [
                              {
                                value: "per_episode" as const,
                                title: "Per episode",
                                description:
                                  "Viewers pay separately for each episode.",
                              },
                              {
                                value: "whole_series" as const,
                                title: "Whole series",
                                description:
                                  "One payment unlocks every episode.",
                              },
                            ]
                          ).map((option) => {
                            const active =
                              form.seriesPricing === option.value;
                            return (
                              <button
                                key={option.value}
                                type="button"
                                disabled={isSaving || isExistingSeries}
                                onClick={() =>
                                  setForm((prev) => ({
                                    ...prev,
                                    seriesPricing: option.value,
                                  }))
                                }
                                className={`rounded-xl border p-3 text-left transition ${
                                  active
                                    ? "border-[#f71849] bg-[#fff6f8]"
                                    : "border-slate-200 bg-white hover:border-slate-300"
                                } disabled:cursor-not-allowed disabled:opacity-70`}
                              >
                                <span className="flex items-center justify-between gap-2">
                                  <span className="text-sm font-medium text-slate-950">
                                    {option.title}
                                  </span>
                                  {active && (
                                    <Check className="h-4 w-4 shrink-0 text-[#f71849]" />
                                  )}
                                </span>
                                <span className="mt-1 block text-xs font-normal leading-5 text-slate-500">
                                  {option.description}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                        {isExistingSeries && (
                          <p className="mt-2 text-xs font-normal text-slate-500">
                            Pricing scope is shared across this series and stays
                            locked here.
                          </p>
                        )}
                      </div>
                    )}

                    {(uploadError || (activeJob?.phase === "failed" ? activeJob.error : "")) && (
                      <div
                        role="alert"
                        className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-600"
                      >
                        {uploadError || activeJob?.error}
                      </div>
                    )}
                  </div>
                </div>

                <aside className="lg:sticky lg:top-0 lg:self-start">
                  <div className="overflow-hidden rounded-[22px] border border-slate-200 bg-white shadow-sm">
                    <div className="border-b border-slate-100 px-4 py-3">
                      <p className="text-sm font-medium text-slate-950">
                        Live preview
                      </p>
                      <p className="mt-1 text-xs font-normal text-slate-500">
                        This is how the video card will look.
                      </p>
                    </div>

                    <div className="relative aspect-video overflow-hidden bg-gradient-to-br from-[#3B424E] via-[#582898] to-[#f71849]">
                      <div className="absolute -left-10 -top-10 h-36 w-36 rounded-full bg-white/15 blur-2xl" />
                      <div className="absolute -bottom-14 right-0 h-44 w-44 rounded-full bg-[#fed41e]/20 blur-3xl" />
                      <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_20%,rgba(255,255,255,0.18),transparent_30%),linear-gradient(135deg,rgba(59,66,78,0.76),rgba(88,40,152,0.66),rgba(247,24,73,0.58))]" />

                      {editingVideo ? (
                        <MuxPreviewVideo
                          video={editingVideo}
                          className="relative h-full w-full object-cover opacity-85 mix-blend-overlay"
                        />
                      ) : selectedFile ? (
                        <LocalVideoPreview
                          file={selectedFile}
                          className="relative h-full w-full object-cover opacity-85 mix-blend-overlay"
                        />
                      ) : (
                        <div className="relative flex h-full flex-col items-center justify-center px-6 text-center text-white">
                          <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-white/18 shadow-[0_18px_50px_rgba(0,0,0,0.18)] ring-1 ring-white/25 backdrop-blur-md">
                            <Film className="h-8 w-8 text-white/85" />
                          </div>
                          <p className="mt-4 text-sm font-medium text-white/90">
                            Video preview
                          </p>
                          <p className="mt-1 max-w-[240px] text-xs font-normal leading-5 text-white/65">
                            Choose a file to see the preview here.
                          </p>
                        </div>
                      )}

                      <div className="absolute inset-0 bg-gradient-to-t from-[#111827]/72 via-[#111827]/18 to-white/5" />

                      <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-xs font-medium capitalize text-[#f71849] shadow-sm backdrop-blur">
                        {form.visibility}
                      </span>

                      <span className="absolute bottom-4 left-4 rounded-full bg-white/18 px-3 py-1 text-xs font-medium text-white shadow-sm ring-1 ring-white/20 backdrop-blur-md">
                        {form.isPaidContent
                          ? formatVodMoney(Number(form.amount || 0), form.currency)
                          : "Free"}
                      </span>
                    </div>

                    <div className="p-4">
                      <h4 className="line-clamp-2 text-lg font-semibold leading-6 text-slate-950">
                        {form.title || "Video title"}
                      </h4>

                      <p className="mt-2 line-clamp-3 text-sm font-normal leading-6 text-slate-500">
                        {form.description ||
                          "Your video description will appear here."}
                      </p>

                      <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
                        <span className="text-sm font-medium text-slate-500">
                          Price
                        </span>
                        <span className="text-base font-semibold text-[#f71849]">
                          {form.isPaidContent
                            ? formatVodMoney(Number(form.amount || 0), form.currency)
                            : "Free"}
                        </span>
                      </div>
                    </div>
                  </div>
                </aside>
              </div>
            </div>

            <div className="shrink-0 border-t border-slate-100 bg-white px-5 py-4 sm:px-6">
              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeModal}
                  className="inline-flex items-center justify-center rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                >
                  {isUploadingVideo ? "Close" : "Cancel"}
                </button>

                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#f71849] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-[#f71849]/20 transition hover:bg-[#de1742] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editingVideo
                    ? "Save changes"
                    : form.isSeries
                      ? "Publish episode"
                      : "Publish video"}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  ) : null;

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-gray-950">
            My videos
          </h2>
          <p className="mt-1 text-sm font-normal text-gray-500">
            On-demand videos posted from this account. Upload a new video or manage
            the ones already published.
          </p>
        </div>

        <button
          type="button"
          data-add-video-button="true"
          onClick={openCreateModal}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#f71849] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-[#f71849]/20 transition hover:bg-[#de1742]"
        >
          <Plus className="h-4 w-4" />
          Add video
        </button>
      </div>

      <VodUploadProgressPanel variant="profile" />

      <div className="grid gap-4 md:grid-cols-4">
        <div className="rounded-3xl border border-[#EAECF0] bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
            Total earned
          </p>
          <p className="mt-2 text-2xl font-semibold text-gray-950">
            {summaryMoney(paymentSummary?.summary.totalEarned)}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            From completed video payments
          </p>
        </div>

        <div className="rounded-3xl border border-[#EAECF0] bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
            Buyers
          </p>
          <p className="mt-2 text-3xl font-semibold text-gray-950">
            {summaryCount(paymentSummary?.buyersCount)}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            People who paid for your videos
          </p>
        </div>

        <div className="rounded-3xl border border-[#EAECF0] bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
            Purchases
          </p>
          <p className="mt-2 text-3xl font-semibold text-gray-950">
            {summaryCount(paymentSummary?.summary.completedCount)}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Completed video payments
          </p>
        </div>

        <div className="rounded-3xl border border-[#EAECF0] bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
            Pending
          </p>
          <p className="mt-2 text-3xl font-semibold text-gray-950">
            {summaryCount(paymentSummary?.summary.pendingCount)}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            {summaryQuery.isLoading || summaryQuery.isError
              ? "Awaiting confirmation"
              : `${formatVodMoney(
                  paymentSummary?.summary.pendingAmount ?? 0,
                  summaryCurrency as VodCurrency,
                )} awaiting confirmation`}
          </p>
        </div>
      </div>

      <div className="rounded-[26px] border border-[#EAECF0] bg-[#F9FAFB] p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />

          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search your videos..."
            className="h-12 w-full rounded-2xl border border-[#EAECF0] bg-white pl-12 pr-4 text-sm font-normal text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-[#f71849] focus:ring-4 focus:ring-[#f71849]/10"
          />
        </div>
      </div>

      {videosQuery.isLoading ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="h-[360px] animate-pulse rounded-[28px] bg-gray-100"
            />
          ))}
        </div>
      ) : filteredVideos.length === 0 ? (
        <div className="rounded-[2rem] border border-dashed border-gray-200 bg-white p-12 text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#f71849]/8">
            <Film className="h-10 w-10 text-[#f71849]" />
          </div>

          <h3 className="mt-5 text-2xl font-semibold text-gray-950">
            No videos yet
          </h3>

          <p className="mx-auto mt-2 max-w-xl text-sm font-normal text-gray-500">
            Use the Add Video button above to upload your first on-demand video.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredVideos.map((video) => (
            <VideoCard
              key={video.id}
              video={video}
              locale={locale}
              onEdit={openEditModal}
              onDelete={setDeleteTarget}
            />
          ))}
        </div>
      )}

      {mounted && modal ? createPortal(modal, document.body) : null}

      {deleteTarget && mounted
        ? createPortal(
            <div
              className="fixed inset-0 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
              style={{ zIndex: 2147483647 }}
            >
              <div className="w-full max-w-md rounded-[2rem] bg-white p-6 text-center shadow-2xl">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-red-600">
                  <AlertTriangle className="h-8 w-8" />
                </div>

                <h3 className="mt-5 text-2xl font-semibold text-gray-950">
                  Delete video?
                </h3>

                <p className="mt-2 text-sm font-normal leading-6 text-gray-500">
                  This will delete{" "}
                  <span className="font-medium text-gray-900">
                    {deleteTarget.title}
                  </span>{" "}
                  and its Mux asset.
                </p>

                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(null)}
                    className="rounded-full border border-gray-200 px-5 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    Keep it
                  </button>

                  <button
                    type="button"
                    disabled={deleteMutation.isPending || deleteCountdown > 0}
                    onClick={() => deleteMutation.mutate(deleteTarget.id)}
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-red-600 px-5 py-3 text-sm font-medium text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {deleteMutation.isPending && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                    {deleteCountdown > 0
                      ? `Delete in ${deleteCountdown}s`
                      : "Delete"}
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </section>
  );
}