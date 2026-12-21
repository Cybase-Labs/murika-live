"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  BadgeDollarSign,
  Edit3,
  Film,
  Loader2,
  Lock,
  Play,
  Receipt,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";

import ActionButton from "@/components/dashboard/ActionButton";
import StatusBadge from "@/components/dashboard/StatusBadge";
import {
  getVodThumbnail,
  getVodVideoPayments,
  isPaidVodVideo,
  type VodVideo,
} from "@/services/vod";
import SeriesFeaturedImage from "@/components/vod/SeriesFeaturedImage";
import {
  formatVodDate,
  formatVodDateTime,
  formatVodPrice,
  getVodPaymentStatusLabel,
  getVodPaymentStatusTone,
} from "./vod-helpers";

type Props = {
  video: VodVideo | null;
  locale: string;
  onClose: () => void;
  onEdit: (video: VodVideo) => void;
  onDelete: (video: VodVideo) => void;
};

export default function VodVideoDetailsModal({
  video,
  locale,
  onClose,
  onEdit,
  onDelete,
}: Props) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!video) return;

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
  }, [video, onClose]);

  const paymentsQuery = useQuery({
    queryKey: ["vod-video-payments", video?.id],
    queryFn: () => getVodVideoPayments(video!.id),
    enabled: Boolean(video?.id),
    retry: false,
    staleTime: 30_000,
  });

  if (!video || !mounted) return null;

  const paid = isPaidVodVideo(video);
  const paymentsData = paymentsQuery.data;
  const payments = paymentsData?.payments ?? [];
  const summary = paymentsData?.summary;
  const currency = paymentsData?.currency || video.currency || "RWF";

  return createPortal(
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="vod-details-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[calc(100dvh-32px)] w-full max-w-4xl flex-col overflow-hidden rounded-[24px] border border-border bg-background-card shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-border-subtle px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h3
              id="vod-details-title"
              className="line-clamp-1 text-lg font-semibold text-text"
            >
              {video.title}
            </h3>
            <p className="mt-0.5 text-[12.5px] text-text-muted">
              Published {formatVodDate(video.createdAt)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close video details"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-border bg-background-elevated text-text-secondary transition hover:bg-border-subtle hover:text-text"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-[220px_minmax(0,1fr)]">
              <div className="relative aspect-video overflow-hidden rounded-2xl border border-border bg-background-elevated">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {video.seriesId ? (
                  <SeriesFeaturedImage
                    src={getVodThumbnail(video)}
                    alt={video.title}
                    loading="eager"
                  />
                ) : (
                  <img
                    src={getVodThumbnail(video)}
                    alt={video.title}
                    className="h-full w-full object-cover"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                <div className="absolute bottom-2 left-2 flex flex-wrap gap-1.5">
                  {paid ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-semibold text-white ring-1 ring-white/20 backdrop-blur">
                      <Lock className="h-3 w-3" />
                      Paid
                    </span>
                  ) : (
                    <span className="rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-semibold text-white ring-1 ring-white/20 backdrop-blur">
                      Free
                    </span>
                  )}
                </div>
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge label={paid ? "Paid content" : "Free"} tone={paid ? "purple" : "gray"} />
                  <span className="text-xs text-text-muted">
                    {formatVodPrice(video.amount, video.currency)}
                  </span>
                </div>

                <p className="mt-3 text-sm leading-6 text-text-secondary">
                  {video.description || "No description provided."}
                </p>

                {video.tags?.length ? (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {video.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-border bg-background-elevated px-2.5 py-1 text-xs font-medium text-text-secondary"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                ) : null}

                <div className="mt-4 flex flex-wrap gap-2">
                  <Link href={`/${locale}/browse/videos/${video.id}`}>
                    <ActionButton type="button" variant="secondary" className="text-xs">
                      <Play className="h-3.5 w-3.5" />
                      Open video
                    </ActionButton>
                  </Link>
                  <ActionButton
                    type="button"
                    variant="secondary"
                    className="text-xs"
                    onClick={() => onEdit(video)}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </ActionButton>
                  <button
                    type="button"
                    onClick={() => onDelete(video)}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs font-semibold text-red-600 transition hover:bg-red-500/15 dark:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-border-subtle bg-background-elevated p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h4 className="flex items-center gap-2 text-sm font-semibold text-text">
                    <Receipt className="h-4 w-4 text-primary" />
                    Payments for this video
                  </h4>
                  <p className="mt-0.5 text-xs text-text-muted">
                    Purchases made by viewers to unlock this video.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void paymentsQuery.refetch()}
                  disabled={paymentsQuery.isFetching}
                  aria-label="Refresh payments"
                  className="grid h-9 w-9 place-items-center rounded-xl border border-border bg-background-card text-text-secondary transition hover:bg-border-subtle disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${paymentsQuery.isFetching ? "animate-spin" : ""}`}
                  />
                </button>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-border bg-background-card p-3">
                  <p className="text-xs text-text-muted">Payments</p>
                  <p className="mt-1 text-xl font-semibold text-text">
                    {summary?.totalCount ?? payments.length}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-background-card p-3">
                  <p className="text-xs text-text-muted">Completed</p>
                  <p className="mt-1 text-xl font-semibold text-text">
                    {summary?.completedCount ?? 0}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-background-card p-3">
                  <p className="flex items-center gap-1 text-xs text-text-muted">
                    <BadgeDollarSign className="h-3.5 w-3.5" />
                    Total earned
                  </p>
                  <p className="mt-1 text-xl font-semibold text-primary">
                    {formatVodPrice(summary?.totalEarned ?? 0, currency)}
                  </p>
                </div>
              </div>

              {paymentsQuery.isPending ? (
                <div className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-border bg-background-card px-4 py-8 text-sm text-text-secondary">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading payments…
                </div>
              ) : paymentsQuery.error ? (
                <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">
                  We couldn’t load payments for this video. Check that the payments
                  route is available and try again.
                </div>
              ) : payments.length === 0 ? (
                <div className="mt-4 rounded-xl border border-dashed border-border bg-background-card px-4 py-8 text-center">
                  <Film className="mx-auto h-6 w-6 text-text-muted" />
                  <p className="mt-2 text-sm font-medium text-text">
                    {paid ? "No payments yet" : "This video is free"}
                  </p>
                  <p className="mt-1 text-xs text-text-muted">
                    {paid
                      ? "Once a viewer pays to unlock this video, their payment will appear here."
                      : "Free videos don’t collect payments. Turn on paid content to start earning."}
                  </p>
                </div>
              ) : (
                <div className="mt-4 overflow-x-auto rounded-xl border border-border bg-background-card">
                  <table className="w-full min-w-[560px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-border-subtle text-[11px] uppercase tracking-wide text-text-muted">
                        <th className="px-4 py-3 font-semibold">Viewer</th>
                        <th className="px-4 py-3 font-semibold">Date</th>
                        <th className="px-4 py-3 font-semibold">Method</th>
                        <th className="px-4 py-3 font-semibold">Reference</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 text-right font-semibold">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {payments.map((payment) => (
                        <tr
                          key={payment.id}
                          className="border-b border-border-subtle last:border-b-0"
                        >
                          <td className="px-4 py-3">
                            <p className="font-medium text-text">
                              {payment.payerName || "Murika viewer"}
                            </p>
                            <p className="text-xs text-text-muted">
                              {payment.payerPhone || payment.payerEmail || "—"}
                            </p>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-xs text-text-secondary">
                            {formatVodDateTime(payment.createdAt)}
                          </td>
                          <td className="px-4 py-3 text-xs text-text-secondary">
                            {payment.provider || payment.paymentMethod || "—"}
                          </td>
                          <td className="px-4 py-3 text-xs text-text-muted">
                            {payment.paymentCode || payment.id.slice(0, 8)}
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge
                              label={getVodPaymentStatusLabel(payment.status)}
                              tone={getVodPaymentStatusTone(payment.status)}
                            />
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-text">
                            {formatVodPrice(
                              payment.amount,
                              payment.currency || currency,
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
