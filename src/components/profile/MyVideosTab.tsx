// src/components/profile/MyVideosTab.tsx

"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Edit3,
  Eye,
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
import {
  createVodDirectUpload,
  createVodMetadata,
  deleteVodVideo,
  formatVodMoney,
  getVodThumbnail,
  getVodUploadStatus,
  listVodVideos,
  updateVodVideo,
  uploadVideoFileToMux,
  VodCurrency,
  VodVideo,
  VodVisibility,
} from "@/services/vod";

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
};

const emptyForm: FormState = {
  title: "",
  description: "",
  visibility: "public",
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

function getProfileUserId(profile?: any) {
  return (
    profile?.userId ||
    profile?.user_id ||
    profile?.user?.id ||
    profile?.ownerId ||
    profile?.createdBy ||
    ""
  );
}

function isMyVideo(video: VodVideo, profile?: any) {
  const userId = getProfileUserId(profile);

  if (!userId) return true;

  return video.userId === userId;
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
    (item: { id?: string; policy?: string }) => item?.policy === "public"
  );

  if (publicPlayback?.id) return publicPlayback.id;

  const firstPlayback = playbackIds.find((item: { id?: string }) => item?.id);

  if (firstPlayback?.id) return firstPlayback.id;

  return null;
}

function getMuxPosterUrl(video: any) {
  const playbackId = getMuxPlaybackId(video);

  if (!playbackId) return getVodThumbnail(video);

  return `https://image.mux.com/${playbackId}/thumbnail.jpg?time=2`;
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

        await videoEl.play().catch(() => { });
      } catch {
        // Keep poster fallback.
      }
    }

    attachPreview();

    return () => {
      cancelled = true;

      try {
        if (hls) hls.destroy();
      } catch { }

      try {
        videoEl.pause();
        videoEl.removeAttribute("src");
        videoEl.load();
      } catch { }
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
        className="relative aspect-video overflow-hidden bg-gray-950"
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
        ) : (
          <img
            src={posterUrl}
            alt={video.title}
            className="h-full w-full object-cover opacity-90 transition duration-500 group-hover:scale-105"
          />
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-black/20" />

        <div className="absolute left-4 top-4 flex flex-wrap gap-2">
          <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-black uppercase text-[#f71849]">
            {video.visibility || "public"}
          </span>

          {video.isPaidContent ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-black/70 px-3 py-1 text-xs font-black uppercase text-white backdrop-blur">
              <Lock className="h-3 w-3" />
              Paid
            </span>
          ) : (
            <span className="rounded-full bg-black/70 px-3 py-1 text-xs font-black uppercase text-white backdrop-blur">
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

        <div className="absolute bottom-4 left-4 rounded-full bg-black/70 px-3 py-1.5 text-xs font-black uppercase text-white backdrop-blur">
          {video.isPaidContent
            ? formatVodMoney(video.amount, video.currency)
            : "Free"}
        </div>
      </div>

      <div className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h3 className="line-clamp-1 text-lg font-black text-gray-950">
              {video.title}
            </h3>

            <p className="mt-1 text-xs font-black uppercase tracking-wide text-gray-400">
              {formatVideoDate(video.createdAt)}
            </p>
          </div>

          <p className="shrink-0 text-right text-sm font-black text-[#f71849]">
            {video.isPaidContent
              ? formatVodMoney(video.amount, video.currency)
              : "Free"}
          </p>
        </div>

        <p className="mt-3 line-clamp-2 text-sm font-medium leading-6 text-gray-500">
          {video.description}
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          {video.tags?.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-[#fff0f4] px-3 py-1 text-xs font-black text-[#f71849]"
            >
              {tag}
            </span>
          ))}
        </div>

        <div className="mt-5 grid grid-cols-[1fr_auto_auto] gap-2">
          <Link
            href={`/${locale}/browse/videos/${video.id}`}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-gray-200 px-4 py-3 text-sm font-black text-gray-800 transition hover:bg-gray-50"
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

  const [query, setQuery] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingVideo, setEditingVideo] = useState<VodVideo | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<VodVideo | null>(null);
  const [deleteCountdown, setDeleteCountdown] = useState(5);
  const [form, setForm] = useState<FormState>(emptyForm);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatusText, setUploadStatusText] = useState("");
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);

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

  const paidCount = myVideos.filter((video) => video.isPaidContent).length;
  const freeCount = myVideos.length - paidCount;
  const totalValue = myVideos.reduce(
    (sum, video) => sum + Number(video.amount || 0),
    0
  );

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
  });

  const deleteMutation = useMutation({
    mutationFn: deleteVodVideo,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vod-videos"] });
      setDeleteTarget(null);
    },
  });

  const openCreateModal = () => {
    setEditingVideo(null);
    setForm(emptyForm);
    setSelectedFile(null);
    setUploadProgress(0);
    setUploadStatusText("");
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
    });
    setSelectedFile(null);
    setUploadProgress(0);
    setUploadStatusText("");
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingVideo(null);
    setForm(emptyForm);
    setSelectedFile(null);
    setUploadProgress(0);
    setUploadStatusText("");
    setIsUploadingVideo(false);
  };

  const pollUploadUntilReady = async (uploadId: string) => {
    for (let attempt = 0; attempt < 60; attempt += 1) {
      const status = await getVodUploadStatus(uploadId);

      setUploadStatusText(status.status || "processing");

      if (status.ready && status.muxAssetId) {
        return status;
      }

      await new Promise((resolve) => setTimeout(resolve, 3000));
    }

    throw new Error(
      "Video is still processing. Please try refreshing your videos in a few minutes."
    );
  };

  const handleCreate = async () => {
    if (!selectedFile) {
      alert("Please choose a video file.");
      return;
    }

    if (!form.title.trim()) {
      alert("Video title is required.");
      return;
    }

    if (!form.description.trim()) {
      alert("Video description is required.");
      return;
    }

    setIsUploadingVideo(true);

    try {
      setUploadStatusText("Creating direct upload link...");
      const directUpload = await createVodDirectUpload();

      setUploadStatusText("Uploading to Mux...");
      await uploadVideoFileToMux(
        directUpload.uploadUrl,
        selectedFile,
        setUploadProgress
      );

      setUploadStatusText("Processing video on Mux...");
      const status = await pollUploadUntilReady(directUpload.uploadId);

      setUploadStatusText("Saving video metadata...");
      await createVodMetadata({
        muxUploadId: directUpload.uploadId,
        muxAssetId: status.muxAssetId,
        title: form.title.trim(),
        description: form.description.trim(),
        visibility: form.visibility,
        tags: splitTags(form.tags),
        amount: form.isPaidContent ? Number(form.amount || 0) : 0,
        currency: form.currency,
        isPaidContent: form.isPaidContent,
      });

      await queryClient.invalidateQueries({ queryKey: ["vod-videos"] });
      closeModal();
    } catch (error: any) {
      alert(
        error?.response?.data?.message ||
        error?.message ||
        "Failed to upload video."
      );
    } finally {
      setIsUploadingVideo(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (editingVideo) {
      if (!form.title.trim()) {
        alert("Video title is required.");
        return;
      }

      if (!form.description.trim()) {
        alert("Video description is required.");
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
        },
      });

      return;
    }

    await handleCreate();
  };

  const isSaving = updateMutation.isPending || isUploadingVideo;

  return (
    <section className="space-y-6">
      <button
        type="button"
        className="hidden"
        data-add-video-button="true"
        onClick={openCreateModal}
      />
      <div className="grid gap-4 md:grid-cols-4">
        <div className="rounded-3xl border border-[#EAECF0] bg-white p-5 shadow-sm">
          <p className="text-xs font-black uppercase tracking-wide text-gray-400">
            Videos
          </p>
          <p className="mt-2 text-3xl font-black text-gray-950">
            {myVideos.length}
          </p>
        </div>

        <div className="rounded-3xl border border-[#EAECF0] bg-white p-5 shadow-sm">
          <p className="text-xs font-black uppercase tracking-wide text-gray-400">
            Paid
          </p>
          <p className="mt-2 text-3xl font-black text-gray-950">{paidCount}</p>
        </div>

        <div className="rounded-3xl border border-[#EAECF0] bg-white p-5 shadow-sm">
          <p className="text-xs font-black uppercase tracking-wide text-gray-400">
            Free
          </p>
          <p className="mt-2 text-3xl font-black text-gray-950">{freeCount}</p>
        </div>

        <div className="rounded-3xl border border-[#EAECF0] bg-white p-5 shadow-sm">
          <p className="text-xs font-black uppercase tracking-wide text-gray-400">
            Listed value
          </p>
          <p className="mt-2 text-xl font-black text-gray-950">
            {formatVodMoney(totalValue)}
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
            className="h-12 w-full rounded-2xl border border-[#EAECF0] bg-white pl-12 pr-4 text-sm font-bold text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-[#f71849] focus:ring-4 focus:ring-[#f71849]/10"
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

          <h3 className="mt-5 text-2xl font-black uppercase text-gray-950">
            No videos yet
          </h3>

          <p className="mx-auto mt-2 max-w-xl text-sm font-medium text-gray-500">
            Upload your first on-demand video and publish it to Browse.
          </p>

          <button
            type="button"
            onClick={openCreateModal}
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-[#f71849] px-6 py-3 text-sm font-black text-white"
          >
            <Plus className="h-4 w-4" />
            Add first video
          </button>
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

      {showModal && (
        <div className="fixed inset-0 z-[1600] flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-[2rem] bg-white shadow-2xl">
            <div className="sticky top-0 z-20 flex items-center justify-between border-b border-gray-100 bg-white/95 px-6 py-5 backdrop-blur">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.2em] text-[#f71849]">
                  Video on demand
                </p>

                <h3 className="mt-1 text-2xl font-black uppercase text-gray-950">
                  {editingVideo ? "Edit video" : "Upload video"}
                </h3>
              </div>

              <button
                type="button"
                onClick={closeModal}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-gray-700 transition hover:bg-gray-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="grid gap-0 lg:grid-cols-[1fr_380px]"
            >
              <div className="space-y-6 p-6 md:p-8">
                {!editingVideo && (
                  <label className="block">
                    <span className="text-sm font-black text-gray-700">
                      Video file
                    </span>

                    <div className="mt-2 overflow-hidden rounded-[2rem] border-2 border-dashed border-gray-200 bg-gray-50">
                      {selectedFile ? (
                        <div className="relative aspect-video bg-black">
                          <LocalVideoPreview
                            file={selectedFile}
                            className="h-full w-full object-cover"
                          />

                          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/10" />

                          <div className="absolute bottom-4 left-4 right-4">
                            <p className="line-clamp-1 text-sm font-black text-white">
                              {selectedFile.name}
                            </p>

                            <p className="mt-1 text-xs font-semibold text-white/60">
                              Local preview before uploading to Mux
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="p-8 text-center transition hover:bg-[#fff0f4]">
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
                            <UploadCloud className="h-12 w-12 text-[#f71849]" />

                            <p className="mt-3 text-sm font-black text-gray-800">
                              Choose video file
                            </p>

                            <p className="mt-1 text-xs font-semibold text-gray-400">
                              Uploads directly to Mux using the backend direct
                              upload URL
                            </p>
                          </label>
                        </div>
                      )}
                    </div>

                    {selectedFile && !isUploadingVideo && (
                      <div className="mt-3 flex flex-wrap gap-3">
                        <label
                          htmlFor="vod-file-upload-replace"
                          className="inline-flex cursor-pointer rounded-full border border-gray-200 bg-white px-4 py-2 text-xs font-black text-gray-700 transition hover:bg-gray-50"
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
                          className="inline-flex rounded-full bg-red-50 px-4 py-2 text-xs font-black text-red-600 transition hover:bg-red-100"
                        >
                          Remove selected file
                        </button>
                      </div>
                    )}

                    {isUploadingVideo && (
                      <div className="mt-4">
                        <div className="h-3 overflow-hidden rounded-full bg-gray-100">
                          <div
                            className="h-full rounded-full bg-[#f71849] transition-all"
                            style={{ width: `${uploadProgress}%` }}
                          />
                        </div>

                        <p className="mt-2 text-xs font-black uppercase tracking-wide text-gray-400">
                          {uploadStatusText || "Uploading"} · {uploadProgress}%
                        </p>
                      </div>
                    )}
                  </label>
                )}

                <label className="block">
                  <span className="text-sm font-black text-gray-700">
                    Title
                  </span>

                  <input
                    value={form.title}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, title: event.target.value }))
                    }
                    placeholder="Mastering photography"
                    className="mt-2 h-12 w-full rounded-2xl border border-gray-200 bg-gray-50 px-4 text-sm font-bold outline-none focus:border-[#f71849] focus:bg-white focus:ring-4 focus:ring-[#f71849]/10"
                  />
                </label>

                <label className="block">
                  <span className="text-sm font-black text-gray-700">
                    Description
                  </span>

                  <textarea
                    value={form.description}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        description: event.target.value,
                      }))
                    }
                    rows={5}
                    placeholder="Describe what viewers will learn or watch."
                    className="mt-2 w-full rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm font-bold outline-none focus:border-[#f71849] focus:bg-white focus:ring-4 focus:ring-[#f71849]/10"
                  />
                </label>

                <div className="grid gap-5 md:grid-cols-3">
                  <label className="block">
                    <span className="text-sm font-black text-gray-700">
                      Visibility
                    </span>

                    <select
                      value={form.visibility}
                      onChange={(event) =>
                        setForm((prev) => ({
                          ...prev,
                          visibility: event.target.value as VodVisibility,
                        }))
                      }
                      className="mt-2 h-12 w-full rounded-2xl border border-gray-200 bg-gray-50 px-4 text-sm font-bold outline-none focus:border-[#f71849]"
                    >
                      <option value="public">Public</option>
                      <option value="unlisted">Unlisted</option>
                      <option value="private">Private</option>
                    </select>
                  </label>

                  <label className="block">
                    <span className="text-sm font-black text-gray-700">
                      Currency
                    </span>

                    <select
                      value={form.currency}
                      onChange={(event) =>
                        setForm((prev) => ({
                          ...prev,
                          currency: event.target.value as VodCurrency,
                        }))
                      }
                      className="mt-2 h-12 w-full rounded-2xl border border-gray-200 bg-gray-50 px-4 text-sm font-bold outline-none focus:border-[#f71849]"
                    >
                      <option value="RWF">RWF</option>
                      <option value="USD">USD</option>
                    </select>
                  </label>

                  <label className="block">
                    <span className="text-sm font-black text-gray-700">
                      Amount
                    </span>

                    <input
                      type="number"
                      value={form.amount}
                      disabled={!form.isPaidContent}
                      onChange={(event) =>
                        setForm((prev) => ({
                          ...prev,
                          amount: event.target.value,
                        }))
                      }
                      className="mt-2 h-12 w-full rounded-2xl border border-gray-200 bg-gray-50 px-4 text-sm font-bold outline-none focus:border-[#f71849] disabled:opacity-50"
                    />
                  </label>
                </div>

                <label className="flex items-center justify-between rounded-2xl border border-gray-200 bg-gray-50 p-4">
                  <div>
                    <p className="text-sm font-black text-gray-800">
                      Paid content
                    </p>
                    <p className="text-xs font-medium text-gray-400">
                      Turn this on to require payment before watching.
                    </p>
                  </div>

                  <input
                    type="checkbox"
                    checked={form.isPaidContent}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        isPaidContent: event.target.checked,
                        amount: event.target.checked ? prev.amount : "0",
                      }))
                    }
                    className="h-5 w-5 accent-[#f71849]"
                  />
                </label>

                <label className="block">
                  <span className="text-sm font-black text-gray-700">
                    Tags
                  </span>

                  <input
                    value={form.tags}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, tags: event.target.value }))
                    }
                    placeholder="photography, masterclass, creative"
                    className="mt-2 h-12 w-full rounded-2xl border border-gray-200 bg-gray-50 px-4 text-sm font-bold outline-none focus:border-[#f71849]"
                  />
                </label>
              </div>

              <aside className="border-t border-gray-100 bg-[#f8f7f4] p-6 md:p-8 lg:border-l lg:border-t-0">
                <div className="sticky top-24">
                  <p className="text-xs font-black uppercase tracking-[0.2em] text-[#f71849]">
                    Preview
                  </p>

                  <div className="mt-4 overflow-hidden rounded-[2rem] bg-white shadow-sm">
                    <div className="relative aspect-video bg-gray-950">
                      {editingVideo ? (
                        <MuxPreviewVideo
                          video={editingVideo}
                          className="h-full w-full object-cover opacity-90"
                        />
                      ) : selectedFile ? (
                        <LocalVideoPreview
                          file={selectedFile}
                          className="h-full w-full object-cover opacity-90"
                        />
                      ) : (
                        <div className="flex h-full flex-col items-center justify-center text-white">
                          <Film className="h-14 w-14 text-white/40" />
                          <p className="mt-3 text-sm font-black text-white/60">
                            Video preview
                          </p>
                        </div>
                      )}

                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />

                      <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1 text-xs font-black uppercase text-[#f71849]">
                        {form.visibility}
                      </span>

                      <span className="absolute bottom-4 left-4 rounded-full bg-black/70 px-3 py-1 text-xs font-black uppercase text-white">
                        {form.isPaidContent
                          ? formatVodMoney(Number(form.amount || 0), form.currency)
                          : "Free"}
                      </span>
                    </div>

                    <div className="p-5">
                      <h4 className="line-clamp-2 text-lg font-black text-gray-950">
                        {form.title || "Video title"}
                      </h4>

                      <p className="mt-2 line-clamp-3 text-sm font-medium leading-6 text-gray-500">
                        {form.description ||
                          "Your video description will appear here."}
                      </p>

                      <p className="mt-4 text-lg font-black text-[#f71849]">
                        {form.isPaidContent
                          ? formatVodMoney(Number(form.amount || 0), form.currency)
                          : "Free"}
                      </p>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSaving}
                    className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#f71849] px-5 py-4 text-sm font-black text-white shadow-lg shadow-[#f71849]/20 transition hover:bg-[#de1742] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                    {editingVideo ? "Save changes" : "Publish video"}
                  </button>

                  <button
                    type="button"
                    onClick={closeModal}
                    className="mt-3 inline-flex w-full items-center justify-center rounded-full border border-gray-200 bg-white px-5 py-4 text-sm font-black text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                </div>
              </aside>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-[1700] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-[2rem] bg-white p-6 text-center shadow-2xl">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-red-600">
              <AlertTriangle className="h-8 w-8" />
            </div>

            <h3 className="mt-5 text-2xl font-black text-gray-950">
              Delete video?
            </h3>

            <p className="mt-2 text-sm font-medium leading-6 text-gray-500">
              This will delete{" "}
              <span className="font-black text-gray-900">
                {deleteTarget.title}
              </span>{" "}
              and its Mux asset.
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-full border border-gray-200 px-5 py-3 text-sm font-black text-gray-700 hover:bg-gray-50"
              >
                Keep it
              </button>

              <button
                type="button"
                disabled={deleteMutation.isPending || deleteCountdown > 0}
                onClick={() => deleteMutation.mutate(deleteTarget.id)}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-red-600 px-5 py-3 text-sm font-black text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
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
        </div>
      )}
    </section>
  );
}
