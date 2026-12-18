"use client";

import { CheckCircle2, Film, Loader2, UploadCloud, XCircle, X } from "lucide-react";

import {
  dismissVodUpload,
  isVodUploadActive,
  useVodUploadJobs,
  type VodUploadJob,
} from "@/lib/vod-upload-manager";

type Props = {
  variant?: "dashboard" | "profile";
  className?: string;
  /** Show completed jobs briefly (default true). Failed jobs always stay until dismissed. */
  showCompleted?: boolean;
};

function formatMb(bytes?: number) {
  if (typeof bytes !== "number") return "";
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function jobDetail(job: VodUploadJob) {
  if (job.phase === "failed") {
    return job.error || "Something went wrong while uploading.";
  }
  if (job.phase === "completed") {
    return "Your video is now listed in Videos on Demand.";
  }
  if (job.phase === "uploading") {
    if (job.loadedBytes && job.totalBytes) {
      return `${formatMb(job.loadedBytes)} of ${formatMb(job.totalBytes)} uploaded`;
    }
    return "Starting upload…";
  }
  if (job.phase === "preparing") {
    return "Creating a secure upload link…";
  }
  return "Upload complete — finishing processing on Mux.";
}

function jobBarWidth(job: VodUploadJob) {
  if (job.phase === "uploading" || job.phase === "preparing" || job.phase === "failed") {
    return Math.max(4, Math.min(job.progress, 100));
  }
  return 100;
}

export default function VodUploadProgressPanel({
  variant = "dashboard",
  className = "",
  showCompleted = true,
}: Props) {
  const jobs = useVodUploadJobs().filter(
    (job) => showCompleted || job.phase !== "completed",
  );

  if (jobs.length === 0) return null;

  const isDashboard = variant === "dashboard";
  const activeCount = jobs.filter(isVodUploadActive).length;

  const containerClass = isDashboard
    ? "dashboard-card-flat p-4 sm:p-5"
    : "rounded-[22px] border border-[#EAECF0] bg-white p-4 shadow-sm sm:p-5";
  const titleClass = isDashboard ? "text-sm font-semibold text-text" : "text-sm font-semibold text-gray-950";
  const mutedClass = isDashboard ? "text-xs text-text-muted" : "text-xs text-gray-500";
  const rowClass = isDashboard
    ? "rounded-2xl border border-border bg-background-elevated/60 p-3"
    : "rounded-2xl border border-[#EAECF0] bg-[#F9FAFB] p-3";
  const trackClass = isDashboard ? "bg-border-subtle" : "bg-gray-200";
  const barClass = isDashboard ? "bg-primary" : "bg-[#f71849]";

  return (
    <div className={`${containerClass} ${className}`}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <UploadCloud className={isDashboard ? "h-4 w-4 text-primary" : "h-4 w-4 text-[#f71849]"} />
          <h3 className={titleClass}>Video uploads</h3>
        </div>
        <span className={mutedClass}>
          {activeCount > 0
            ? `${activeCount} in progress`
            : "No uploads in progress"}
        </span>
      </div>

      <ul className="mt-3 space-y-2.5">
        {jobs.map((job) => {
          const active = isVodUploadActive(job);
          const failed = job.phase === "failed";
          const completed = job.phase === "completed";
          const width = jobBarWidth(job);
          const showPercent = job.phase === "uploading" || failed || completed;

          return (
            <li key={job.id} className={rowClass}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-2.5">
                  <span
                    className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl ${
                      failed
                        ? "bg-red-500/10 text-red-600 dark:text-red-400"
                        : completed
                          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          : isDashboard
                            ? "bg-primary/10 text-primary"
                            : "bg-[#fff0f4] text-[#f71849]"
                    }`}
                  >
                    {failed ? (
                      <XCircle className="h-4 w-4" />
                    ) : completed ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : active && job.phase !== "uploading" ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Film className="h-4 w-4" />
                    )}
                  </span>

                  <div className="min-w-0">
                    <p className={`line-clamp-1 text-sm font-semibold ${isDashboard ? "text-text" : "text-gray-950"}`}>
                      {job.title || job.fileName}
                    </p>
                    <p className={`mt-0.5 line-clamp-1 text-xs ${failed ? "text-red-600 dark:text-red-400" : mutedClass}`}>
                      {job.phase === "uploading"
                        ? `${job.fileName} — ${job.statusText}`
                        : failed
                          ? jobDetail(job)
                          : job.statusText}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {showPercent && (
                    <span className={`text-xs font-semibold ${isDashboard ? "text-text" : "text-gray-900"}`}>
                      {failed ? "Failed" : `${job.progress}%`}
                    </span>
                  )}
                  {!active && (
                    <button
                      type="button"
                      onClick={() => dismissVodUpload(job.id)}
                      aria-label={`Dismiss upload ${job.title || job.fileName}`}
                      className={`grid h-7 w-7 place-items-center rounded-lg transition ${
                        isDashboard
                          ? "text-text-muted hover:bg-border-subtle hover:text-text"
                          : "text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                      }`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className={`mt-2.5 h-2 overflow-hidden rounded-full ${trackClass}`}>
                <div
                  className={`h-full rounded-full transition-all ${barClass} ${
                    active && job.phase !== "uploading" ? "animate-pulse" : ""
                  }`}
                  style={{ width: `${width}%` }}
                />
              </div>

              <p className={`mt-1.5 text-[11px] ${mutedClass}`}>
                {failed ? formatMb(job.fileSize) : jobDetail(job)}
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
