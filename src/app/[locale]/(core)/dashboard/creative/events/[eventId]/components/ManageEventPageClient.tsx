"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useLocale } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, ExternalLink, Loader2, Radio, RefreshCw, Settings2, Square, WalletCards } from "lucide-react";
import toast from "react-hot-toast";
import { ActionButton, PageHeader, StatusBadge } from "@/components/dashboard";
import { deleteStream, getLivestreamEventInfo, setupLivestream, syncStreamStatus } from "@/services/events";
import { getCreativeEventDetails, requestCreativePayout } from "@/services/creative-dashboard";
import StreamCredentialsModal from "../../components/StreamCredentialsModal";

type ManageEventPageClientProps = {
  eventId: string;
};

export default function ManageEventPageClient({ eventId }: ManageEventPageClientProps) {
  const locale = useLocale();
  const queryClient = useQueryClient();
  const [credentialsOpen, setCredentialsOpen] = useState(false);
  const { data: event, isLoading, error, refetch } = useQuery({
    queryKey: ["creative-event-livestream", eventId],
    queryFn: async () => {
      const [eventInfo, dashboardEvent] = await Promise.all([getLivestreamEventInfo(eventId), getCreativeEventDetails(eventId)]);
      return { ...eventInfo, canRequestPayout: dashboardEvent.canRequestPayout, dashboardSales: dashboardEvent.sales, dashboardPayout: dashboardEvent.payout };
    },
  });

  const setupMutation = useMutation({
    mutationFn: () => setupLivestream(eventId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["creative-event-livestream", eventId] });
      toast.success("Livestream setup completed.");
    },
    onError: (setupError: any) => {
      toast.error(setupError?.response?.data?.message || setupError?.message || "Could not setup livestream.");
    },
  });

  const payoutMutation = useMutation({
    mutationFn: () => requestCreativePayout(eventId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["creative-event-livestream", eventId] }),
        queryClient.invalidateQueries({ queryKey: ["creative-payouts"] }),
      ]);
      toast.success("Payout request submitted.");
    },
    onError: (payoutError: any) => {
      toast.error(payoutError?.response?.data?.message || payoutError?.message || "Could not request payout.");
    },
  });

  const syncMutation = useMutation({
    mutationFn: (streamId: string) => syncStreamStatus(streamId),
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: ["creative-event-livestream", eventId] });
      const nextStatus = result?.appStatus || result?.status;
      const changed =
        result?.previousStatus !== result?.status ||
        result?.previousAppStatus !== result?.appStatus;
      if (nextStatus === "live" || nextStatus === "active") {
        toast.success(changed ? "Stream is now live." : "Stream status confirmed: live.");
      } else if (changed) {
        toast.success(`Status synced: ${result?.previousAppStatus || result?.previousStatus || "unknown"} → ${nextStatus || "updated"}.`);
      } else {
        toast.success("Stream status is up to date.");
      }
    },
    onError: (syncError: any) => {
      toast.error(syncError?.response?.data?.message || syncError?.message || "Could not sync stream status.");
    },
  });

  const endStreamMutation = useMutation({
    mutationFn: (streamId: string) => deleteStream(streamId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["creative-event-livestream", eventId] });
      toast.success("Stream ended.");
    },
    onError: (endError: any) => {
      toast.error(endError?.response?.data?.message || endError?.message || "Could not end the stream.");
    },
  });

  const stream = event?.livestream || event?.liveStream || null;
  const streamStatus = stream?.appStatus || stream?.status || "not configured";
  const isStreamLive = ["live", "active"].includes(String(streamStatus).toLowerCase());
  const autoSyncedRef = useRef(false);

  useEffect(() => {
    if (autoSyncedRef.current || !stream?.id || isStreamLive || syncMutation.isPending) return;
    autoSyncedRef.current = true;
    syncMutation.mutate(stream.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stream?.id, isStreamLive]);
  const eventTime = event?.startAt
    ? new Date(event.startAt).toLocaleString()
    : "Date not set";

  return (
    <section>
      <PageHeader
        eyebrow="Creative livestream"
        title={event?.title || "Stream setup"}
        description={event?.description || "Manage broadcast credentials and view the event stream."}
        action={
          <div className="flex flex-wrap gap-2">
            {event?.isLivestream && (
              <>
                <ActionButton
                  type="button"
                  variant="secondary"
                  disabled={!stream || isLoading}
                  onClick={() => setCredentialsOpen(true)}
                >
                  <Settings2 className="h-4 w-4" />
                  Stream credentials
                </ActionButton>
                {isStreamLive ? (
                  <Link
                    href={`/${locale}/browse/events/${eventId}/player?autoplay=1`}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white transition hover:bg-primary/90"
                  >
                    <ExternalLink className="h-4 w-4" />
                    Open player
                  </Link>
                ) : (
                  <button
                    type="button"
                    disabled
                    title="The player is available once the stream is live."
                    className="inline-flex cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-border bg-background-elevated px-4 py-2.5 text-sm font-bold text-text-muted opacity-70"
                  >
                    <ExternalLink className="h-4 w-4" />
                    Open player
                  </button>
                )}
              </>
            )}
          </div>
        }
      />

      <div className="mt-5">
        {isLoading ? (
          <p className="flex items-center gap-2 text-sm text-text-muted">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading event and stream status…
          </p>
        ) : error ? (
          <div role="alert" className="rounded-[20px] border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-600 dark:text-red-300">
            Could not load this event.{" "}
            <button type="button" className="font-bold underline" onClick={() => refetch()}>
              Try again
            </button>
          </div>
        ) : (
          <div className="dashboard-card p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="flex items-center gap-2 text-sm text-text-muted">
                  <CalendarDays className="h-4 w-4 text-primary" />
                  {eventTime}
                </p>
                <p className="mt-2 flex items-center gap-2 text-sm text-text-muted">
                  <Radio className="h-4 w-4 text-primary" />
                  {event?.format?.replace("_", " ") || "Event"}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <StatusBadge
                  label={String(streamStatus).replace("_", " ")}
                  tone={isStreamLive ? "green" : "yellow"}
                />
                {stream?.id && (
                  <ActionButton
                    type="button"
                    variant="secondary"
                    disabled={syncMutation.isPending}
                    onClick={() => syncMutation.mutate(stream.id)}
                  >
                    {syncMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <RefreshCw className="h-4 w-4" />
                    )}
                    Sync status
                  </ActionButton>
                )}
                {event?.isLivestream && !stream && (
                  <ActionButton
                    type="button"
                    disabled={setupMutation.isPending}
                    onClick={() => setupMutation.mutate()}
                  >
                    {setupMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Settings2 className="h-4 w-4" />}
                    Setup livestream
                  </ActionButton>
                )}
                {stream?.id && (
                  <button
                    type="button"
                    disabled={endStreamMutation.isPending}
                    onClick={() => {
                      if (
                        !window.confirm(
                          "End this stream? The broadcast will stop and the stream key will no longer be usable."
                        )
                      ) {
                        return;
                      }

                      endStreamMutation.mutate(stream.id);
                    }}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-2.5 text-sm font-bold text-red-600 transition hover:bg-red-400/20 disabled:cursor-not-allowed disabled:opacity-50 dark:text-red-300"
                  >
                    {endStreamMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Square className="h-4 w-4" />
                    )}
                    End stream
                  </button>
                )}
                {event?.canRequestPayout && (
                  <ActionButton type="button" disabled={payoutMutation.isPending} onClick={() => payoutMutation.mutate()}>
                    {payoutMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <WalletCards className="h-4 w-4" />}
                    Request payout
                  </ActionButton>
                )}
              </div>
            </div>
            {!event?.isLivestream && (
              <p className="mt-4 text-sm text-text-muted">This event was not created as a livestream.</p>
            )}
            {stream && (
              <p className="mt-4 text-sm text-text-muted">
                Copy the server-generated RTMP credentials into your encoder. Once the scheduled stream is live, open the player to view it.
              </p>
            )}
            {stream && !isStreamLive && (
              <p className="mt-2 text-xs text-text-muted">
                Broadcasting but status looks stale? Status syncs from Mux automatically — use "Sync status" to pull the latest.
              </p>
            )}
          </div>
        )}
      </div>

      {credentialsOpen && (
        <StreamCredentialsModal
          event={{ id: eventId, title: event?.title || "Livestream" }}
          onClose={() => setCredentialsOpen(false)}
        />
      )}
    </section>
  );
}
