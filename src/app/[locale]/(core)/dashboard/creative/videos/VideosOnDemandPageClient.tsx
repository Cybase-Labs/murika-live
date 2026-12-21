"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useLocale } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  BadgeDollarSign,
  Clock,
  Edit3,
  Eye,
  Film,
  Loader2,
  Lock,
  Play,
  Plus,
  Receipt,
  Trash2,
  Users,
} from "lucide-react";

import ActionButton from "@/components/dashboard/ActionButton";
import { ApiErrorState } from "@/components/dashboard/ApiErrorState";
import EmptyState from "@/components/dashboard/EmptyState";
import MetricCard from "@/components/dashboard/MetricCard";
import PageHeader from "@/components/dashboard/PageHeader";
import SearchInput from "@/components/dashboard/SearchInput";
import VodUploadProgressPanel from "@/components/vod/VodUploadProgressPanel";
import {
  deleteVodVideo,
  getMyVodPaymentsSummary,
  getVodThumbnail,
  isPaidVodVideo,
  type VodVideo,
} from "@/services/vod";
import SeriesFeaturedImage from "@/components/vod/SeriesFeaturedImage";
import { formatVodDate, formatVodPrice } from "./vod-helpers";
import { useMyVodVideos } from "./useMyVodVideos";
import VodVideoDetailsModal from "./VodVideoDetailsModal";
import VodVideoUploadModal from "./VodVideoUploadModal";

export default function VideosOnDemandPageClient() {
  const locale = useLocale();
  const queryClient = useQueryClient();
  const { videos, isLoading, isFetching, error, refetch } = useMyVodVideos();

  const [mounted, setMounted] = useState(false);
  const [query, setQuery] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [editingVideo, setEditingVideo] = useState<VodVideo | null>(null);
  const [detailsVideo, setDetailsVideo] = useState<VodVideo | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<VodVideo | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!deleteTarget) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDeleteTarget(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [deleteTarget]);

  const deleteMutation = useMutation({
    mutationFn: (videoId: string) => deleteVodVideo(videoId),
    onSuccess: (_data, videoId) => {
      queryClient.invalidateQueries({ queryKey: ["vod-videos"] });
      queryClient.invalidateQueries({ queryKey: ["vod-payments-summary"] });
      queryClient.removeQueries({ queryKey: ["vod-video-payments", videoId] });
      setDeleteTarget(null);
      setDetailsVideo((current) => (current?.id === videoId ? null : current));
    },
  });

  const filteredVideos = useMemo(() => {
    const value = query.trim().toLowerCase();
    if (!value) return videos;
    return videos.filter(
      (video) =>
        video.title?.toLowerCase().includes(value) ||
        video.description?.toLowerCase().includes(value) ||
        video.tags?.some((tag) => tag.toLowerCase().includes(value)),
    );
  }, [videos, query]);

  const summaryQuery = useQuery({
    queryKey: ["vod-payments-summary"],
    queryFn: getMyVodPaymentsSummary,
    staleTime: 30_000,
  });
  const paymentSummary = summaryQuery.data;
  const videoSummaryById = useMemo(
    () =>
      new Map(
        (paymentSummary?.videoSummaries ?? []).map((item) => [
          item.videoId,
          item,
        ]),
      ),
    [paymentSummary],
  );
  const paidCurrency =
    paymentSummary?.summary.currency ||
    videos.find((video) => isPaidVodVideo(video))?.currency ||
    "RWF";
  const summaryCount = (value?: number) => {
    if (summaryQuery.isLoading) return "…";
    if (summaryQuery.isError) return "—";
    return String(value ?? 0);
  };
  const summaryMoney = (value?: number) => {
    if (summaryQuery.isLoading) return "…";
    if (summaryQuery.isError) return "—";
    return formatVodPrice(value ?? 0, paidCurrency);
  };

  const openCreate = () => {
    setEditingVideo(null);
    setShowCreate(true);
  };

  const openEdit = (video: VodVideo) => {
    setDetailsVideo(null);
    setEditingVideo(video);
    setShowCreate(true);
  };

  const closeUpload = () => {
    setShowCreate(false);
    setEditingVideo(null);
  };

  return (
    <section className="space-y-6">
      <PageHeader
        title="Videos on Demand"
        description="On-demand videos published from your account. Open any video to see the payments it has collected."
        action={
          <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center md:w-auto">
            <SearchInput
              inline
              label="Search your videos"
              placeholder="Search videos…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="w-full sm:w-64 md:w-72"
            />
            <ActionButton type="button" onClick={openCreate} className="shrink-0">
              <Plus className="h-4 w-4" />
              Add video
            </ActionButton>
          </div>
        }
      />

      <VodUploadProgressPanel variant="dashboard" />

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-[128px] animate-pulse rounded-[20px] border border-border bg-background-elevated"
            />
          ))}
        </div>
      ) : error ? (
        <ApiErrorState
          error={error}
          resource="your on-demand videos"
          onRetry={refetch}
          retrying={isFetching}
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              label="Total earned"
              value={summaryMoney(paymentSummary?.summary.totalEarned)}
              detail="From completed video payments"
              icon={BadgeDollarSign}
            />
            <MetricCard
              label="Buyers"
              value={summaryCount(paymentSummary?.buyersCount)}
              detail="People who paid for your videos"
              icon={Users}
              tone="purple"
            />
            <MetricCard
              label="Purchases"
              value={summaryCount(paymentSummary?.summary.completedCount)}
              detail="Completed video payments"
              icon={Receipt}
            />
            <MetricCard
              label="Pending"
              value={summaryCount(paymentSummary?.summary.pendingCount)}
              detail={
                summaryQuery.isLoading || summaryQuery.isError
                  ? "Awaiting confirmation"
                  : `${formatVodPrice(
                      paymentSummary?.summary.pendingAmount ?? 0,
                      paidCurrency,
                    )} awaiting confirmation`
              }
              icon={Clock}
            />
          </div>

          {videos.length === 0 ? (
            <div className="dashboard-card-flat">
              <EmptyState
                icon={Film}
                title="No videos on demand yet"
                description="Upload your first on-demand video to start selling or sharing recorded content from your dashboard."
                action={
                  <ActionButton type="button" onClick={openCreate}>
                    <Plus className="h-4 w-4" />
                    Add your first video
                  </ActionButton>
                }
              />
            </div>
          ) : filteredVideos.length === 0 ? (
            <div className="dashboard-card-flat">
              <EmptyState
                icon={Film}
                title="No matching videos"
                description={`No videos match “${query}”. Try a different search term.`}
              />
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {filteredVideos.map((video) => {
                const paid = isPaidVodVideo(video);
                const stats = videoSummaryById.get(video.id);
                const buyersValue = summaryQuery.isLoading
                  ? "…"
                  : summaryQuery.isError
                    ? "—"
                    : String(stats?.buyersCount ?? 0);
                const paidValue = summaryQuery.isLoading
                  ? "…"
                  : summaryQuery.isError
                    ? "—"
                    : formatVodPrice(
                        stats?.totalEarned ?? 0,
                        stats?.currency || video.currency || paidCurrency,
                      );
                return (
                  <article
                    key={video.id}
                    className="dashboard-card dashboard-card-hover group overflow-hidden rounded-[20px]! p-0!"
                  >
                    <button
                      type="button"
                      onClick={() => setDetailsVideo(video)}
                      className="relative block aspect-video w-full overflow-hidden bg-background-elevated text-left"
                      aria-label={`View details for ${video.title}`}
                    >
                      {video.seriesId ? (
                        <SeriesFeaturedImage
                          src={getVodThumbnail(video)}
                          alt={video.title}
                          imageClassName="transition duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <img
                          src={getVodThumbnail(video)}
                          alt={video.title}
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />

                      <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-semibold text-white ring-1 ring-white/20 backdrop-blur">
                        {paid ? (
                          <>
                            <Lock className="h-3 w-3" />
                            Paid
                          </>
                        ) : (
                          "Free"
                        )}
                      </span>

                      <span className="absolute bottom-3 left-3 rounded-full bg-black/55 px-2.5 py-1 text-xs font-semibold text-white ring-1 ring-white/20 backdrop-blur">
                        {paid
                          ? formatVodPrice(video.amount, video.currency)
                          : "Free"}
                      </span>

                      <span className="absolute bottom-3 right-3 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-primary opacity-0 transition group-hover:opacity-100">
                        <Play className="h-4 w-4 fill-current" />
                      </span>
                    </button>

                    <div className="space-y-3 p-4">
                      <div className="min-w-0">
                        <h3 className="line-clamp-1 text-[15px] font-semibold text-text">
                          {video.title || "Untitled video"}
                        </h3>
                        <p className="mt-0.5 text-xs text-text-muted">
                          {video.seriesId
                            ? `${video.seriesTitle || "Series"} · Episode ${video.episodeNumber ?? 1}`
                            : formatVodDate(video.createdAt)}
                        </p>
                      </div>

                      {video.description ? (
                        <p className="line-clamp-2 text-[13px] leading-5 text-text-secondary">
                          {video.description}
                        </p>
                      ) : null}

                      <div className="grid grid-cols-2 gap-2">
                        <div className="rounded-xl border border-border bg-background-elevated/70 px-3 py-2">
                          <p className="text-[10px] font-semibold uppercase tracking-wide text-text-muted">
                            Buyers
                          </p>
                          <p className="mt-0.5 text-sm font-semibold text-text">
                            {buyersValue}
                          </p>
                        </div>
                        <div className="min-w-0 rounded-xl border border-border bg-background-elevated/70 px-3 py-2">
                          <p className="text-[10px] font-semibold uppercase tracking-wide text-text-muted">
                            Total paid
                          </p>
                          <p className="mt-0.5 truncate text-sm font-semibold text-text">
                            {paidValue}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setDetailsVideo(video)}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-border bg-background-elevated px-3 py-2 text-xs font-semibold text-text transition hover:bg-border-subtle"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Details &amp; payments
                        </button>

                        <button
                          type="button"
                          onClick={() => openEdit(video)}
                          aria-label={`Edit ${video.title}`}
                          title="Edit video"
                          className="grid h-9 w-9 place-items-center rounded-xl border border-border bg-background-elevated text-text-secondary transition hover:bg-border-subtle hover:text-text"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeleteTarget(video)}
                          aria-label={`Delete ${video.title}`}
                          title="Delete video"
                          className="grid h-9 w-9 place-items-center rounded-xl border border-red-500/30 bg-red-500/10 text-red-600 transition hover:bg-red-500/15 dark:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <Link
                        href={`/${locale}/browse/videos/${video.id}`}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary transition hover:gap-2.5"
                      >
                        Open video page
                        <Play className="h-3 w-3" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      <VodVideoUploadModal
        open={showCreate}
        video={editingVideo}
        onClose={closeUpload}
        onSaved={closeUpload}
      />

      <VodVideoDetailsModal
        video={detailsVideo}
        locale={locale}
        onClose={() => setDetailsVideo(null)}
        onEdit={openEdit}
        onDelete={(video) => {
          setDetailsVideo(null);
          setDeleteTarget(video);
        }}
      />

      {deleteTarget && mounted
        ? createPortal(
            <div
              className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
              role="dialog"
              aria-modal="true"
              onMouseDown={(event) => {
                if (event.target === event.currentTarget && !deleteMutation.isPending) {
                  setDeleteTarget(null);
                }
              }}
            >
              <div className="w-full max-w-md rounded-[24px] border border-border bg-background-card p-6 text-center shadow-2xl">
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-red-500/10 text-red-600 dark:text-red-400">
                  <AlertTriangle className="h-7 w-7" />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-text">Delete video?</h3>
                <p className="mt-2 text-sm leading-6 text-text-secondary">
                  This permanently removes{" "}
                  <span className="font-semibold text-text">{deleteTarget.title}</span>{" "}
                  and its Mux asset. Viewers will no longer be able to watch it.
                </p>
                {deleteMutation.error ? (
                  <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">
                    Could not delete this video. Please try again.
                  </div>
                ) : null}
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  <ActionButton
                    type="button"
                    variant="secondary"
                    disabled={deleteMutation.isPending}
                    onClick={() => setDeleteTarget(null)}
                  >
                    Keep it
                  </ActionButton>
                  <button
                    type="button"
                    disabled={deleteMutation.isPending}
                    onClick={() => deleteMutation.mutate(deleteTarget.id)}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {deleteMutation.isPending && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                    Delete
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
