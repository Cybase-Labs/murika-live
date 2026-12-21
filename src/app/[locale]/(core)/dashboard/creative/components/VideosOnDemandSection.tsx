"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useLocale } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Lock } from "lucide-react";
import SeriesFeaturedImage from "@/components/vod/SeriesFeaturedImage";

import { DataCard } from "@/components/dashboard";
import {
  getMyVodPaymentsSummary,
  getVodThumbnail,
  isPaidVodVideo,
} from "@/services/vod";

import { formatVodPrice } from "../videos/vod-helpers";
import { useMyVodVideos } from "../videos/useMyVodVideos";

export default function VideosOnDemandSection() {
  const locale = useLocale();
  const { videos, isLoading, error } = useMyVodVideos();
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

  if (error) return null;

  const visible = videos.slice(0, 4);
  if (!isLoading && visible.length === 0) return null;

  const href = `/${locale}/dashboard/creative/videos`;

  return (
    <DataCard
      title="Videos on Demand"
      description="Videos you have published. Open a video to see its payments."
      action={
        <Link
          href={href}
          className="inline-flex items-center gap-2 text-sm font-semibold text-primary transition hover:gap-3"
        >
          View all
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      }
    >
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-[190px] animate-pulse rounded-2xl border border-border bg-background-elevated"
            />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {visible.map((video) => {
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
                    stats?.currency || video.currency,
                  );
            return (
              <Link
                key={video.id}
                href={href}
                className="group overflow-hidden rounded-2xl border border-border bg-background-elevated/60 transition hover:border-primary/40 hover:bg-background-elevated"
              >
                <div className="relative aspect-video overflow-hidden bg-background-elevated">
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
                  <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />
                  <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white ring-1 ring-white/20 backdrop-blur">
                    {paid ? (
                      <>
                        <Lock className="h-3 w-3" />
                        Paid
                      </>
                    ) : (
                      "Free"
                    )}
                  </span>
                  <span className="absolute bottom-2.5 left-2.5 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-semibold text-white ring-1 ring-white/20 backdrop-blur">
                    {paid ? formatVodPrice(video.amount, video.currency) : "Free"}
                  </span>
                </div>
                <div className="p-3">
                  <p className="truncate text-sm font-semibold text-text">
                    {video.title || "Untitled video"}
                  </p>
                  <p className="mt-0.5 line-clamp-1 text-xs text-text-muted">
                    {video.description || "No description"}
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border pt-3">
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-text-muted">
                        Buyers
                      </p>
                      <p className="mt-0.5 truncate text-xs font-semibold text-text">
                        {buyersValue}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-text-muted">
                        Total paid
                      </p>
                      <p className="mt-0.5 truncate text-xs font-semibold text-text">
                        {paidValue}
                      </p>
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </DataCard>
  );
}
