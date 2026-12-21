"use client";

import { useSyncExternalStore } from "react";
import type { QueryClient } from "@tanstack/react-query";

import {
  createVodDirectUpload,
  createVodMetadata,
  describeVodUploadStatus,
  uploadVideoFileToMux,
  waitForVodUploadReady,
  type VodCurrency,
  type VodVideo,
  type VodVisibility,
} from "@/services/vod";

export type VodUploadPhase =
  | "preparing"
  | "uploading"
  | "processing"
  | "saving"
  | "completed"
  | "failed";

export type VodUploadJob = {
  id: string;
  fileName: string;
  fileSize: number;
  title: string;
  phase: VodUploadPhase;
  progress: number;
  loadedBytes?: number;
  totalBytes?: number;
  statusText: string;
  error?: string;
  uploadId?: string;
  videoId?: string;
  startedAt: number;
};

export type StartVodUploadInput = {
  file: File;
  title: string;
  description: string;
  tags: string[];
  amount: number;
  currency: VodCurrency;
  isPaidContent: boolean;
  visibility?: VodVisibility;
  seriesId?: string;
  seriesTitle?: string;
  seriesPricing?: "per_episode" | "whole_series";
  episodeNumber?: number;
  captionsVtt?: string;
  captionsLanguage?: string;
  queryClient?: QueryClient;
};

const completedRemoveDelayMs = 8000;

const jobs = new Map<string, VodUploadJob>();
const listeners = new Set<() => void>();
const emptySnapshot: VodUploadJob[] = [];
let snapshot: VodUploadJob[] = [];

function emit() {
  snapshot = Array.from(jobs.values()).sort((a, b) => b.startedAt - a.startedAt);
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return snapshot;
}

function getServerSnapshot() {
  return emptySnapshot;
}

function updateJob(id: string, patch: Partial<VodUploadJob>) {
  const current = jobs.get(id);
  if (!current) return;
  jobs.set(id, { ...current, ...patch });
  emit();
}

export function extractVodErrorMessage(error: any, fallback: string) {
  const message = error?.response?.data?.message ?? error?.message;
  if (Array.isArray(message)) return message.join(" ");
  return typeof message === "string" && message.trim().length > 0 ? message : fallback;
}

export function dismissVodUpload(id: string) {
  if (jobs.delete(id)) emit();
}

export function isVodUploadActive(job: VodUploadJob) {
  return job.phase !== "completed" && job.phase !== "failed";
}

async function runVodUpload(id: string, input: StartVodUploadInput) {
  try {
    updateJob(id, { phase: "preparing", statusText: "Preparing upload", progress: 0 });
    const directUpload = await createVodDirectUpload();
    updateJob(id, { uploadId: directUpload.uploadId });

    updateJob(id, { phase: "uploading", statusText: "Uploading video" });
    await uploadVideoFileToMux(
      directUpload.uploadUrl,
      input.file,
      (progress, loadedBytes, totalBytes) => {
        updateJob(id, {
          progress,
          loadedBytes:
            typeof loadedBytes === "number" ? loadedBytes : undefined,
          totalBytes: typeof totalBytes === "number" ? totalBytes : undefined,
        });
      },
    );

    updateJob(id, {
      progress: 100,
      phase: "processing",
      statusText: "Finalizing your video",
    });
    const status = await waitForVodUploadReady(directUpload.uploadId, {
      onStatus: (uploadStatus) =>
        updateJob(id, {
          statusText: describeVodUploadStatus(uploadStatus.status),
        }),
    });

    updateJob(id, { phase: "saving", statusText: "Saving video metadata" });
    const video: VodVideo = await createVodMetadata({
      muxUploadId: directUpload.uploadId,
      muxAssetId: status.muxAssetId,
      title: input.title,
      description: input.description,
      visibility: input.visibility ?? "public",
      tags: input.tags,
      amount: input.amount,
      currency: input.currency,
      isPaidContent: input.isPaidContent,
      ...(input.seriesId && { seriesId: input.seriesId }),
      ...(input.seriesTitle && { seriesTitle: input.seriesTitle }),
      ...(input.seriesPricing && { seriesPricing: input.seriesPricing }),
      ...(typeof input.episodeNumber === "number" && {
        episodeNumber: input.episodeNumber,
      }),
      ...(input.captionsVtt && { captionsVtt: input.captionsVtt }),
      ...(input.captionsLanguage && {
        captionsLanguage: input.captionsLanguage,
      }),
    });

    updateJob(id, {
      phase: "completed",
      progress: 100,
      statusText: "Upload complete",
      videoId: video?.id,
    });

    await input.queryClient?.invalidateQueries({ queryKey: ["vod-videos"] });

    window.setTimeout(() => {
      dismissVodUpload(id);
    }, completedRemoveDelayMs);
  } catch (error) {
    updateJob(id, {
      phase: "failed",
      statusText: "Upload failed",
      error: extractVodErrorMessage(
        error,
        "Failed to upload the video. Please try again.",
      ),
    });
  }
}

/**
 * Starts an upload outside of any component's lifecycle. Closing a modal never
 * cancels the transfer — progress stays visible wherever jobs are rendered.
 */
export function startVodUpload(input: StartVodUploadInput): VodUploadJob {
  const id = `vod-upload-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const job: VodUploadJob = {
    id,
    fileName: input.file.name,
    fileSize: input.file.size,
    title: input.title,
    phase: "preparing",
    progress: 0,
    statusText: "Preparing upload",
    startedAt: Date.now(),
  };

  jobs.set(id, job);
  emit();

  void runVodUpload(id, input);

  return job;
}

export function useVodUploadJobs() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function useVodUploadJob(id: string | null) {
  const all = useVodUploadJobs();
  return id ? all.find((job) => job.id === id) ?? null : null;
}
