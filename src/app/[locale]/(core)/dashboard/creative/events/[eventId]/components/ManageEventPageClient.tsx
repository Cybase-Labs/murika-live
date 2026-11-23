"use client";

import { useState } from "react";
import Link from "next/link";
import { useLocale } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, ExternalLink, Loader2, Radio, Settings2, WalletCards } from "lucide-react";
import toast from "react-hot-toast";
import { ActionButton, PageHeader, StatusBadge } from "@/components/dashboard";
import { getLivestreamEventInfo, setupLivestream } from "@/services/events";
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

  const stream = event?.livestream || event?.liveStream || null;
  const streamStatus = stream?.appStatus || stream?.status || "not configured";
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
                <Link
                  href={`/${locale}/browse/events/${eventId}/player?autoplay=1`}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white transition hover:bg-primary/90"
                >
                  <ExternalLink className="h-4 w-4" />
                  Open player
                </Link>
              </>
            )}
          </div>
        }
      />

      <div className="mt-5">
        {isLoading ? (
          <p className="flex items-center gap-2 text-sm text-zinc-400">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading event and stream status…
          </p>
        ) : error ? (
          <div role="alert" className="rounded-3xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-100">
            Could not load this event.{" "}
            <button type="button" className="font-bold underline" onClick={() => refetch()}>
              Try again
            </button>
          </div>
        ) : (
          <div className="rounded-3xl border border-white/10 bg-white/[0.035] p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="flex items-center gap-2 text-sm text-zinc-400">
                  <CalendarDays className="h-4 w-4 text-primary" />
                  {eventTime}
                </p>
                <p className="mt-2 flex items-center gap-2 text-sm text-zinc-400">
                  <Radio className="h-4 w-4 text-primary" />
                  {event?.format?.replace("_", " ") || "Event"}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <StatusBadge
                  label={String(streamStatus).replace("_", " ")}
                  tone={streamStatus === "live" || streamStatus === "active" ? "green" : "yellow"}
                />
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
                {event?.canRequestPayout && (
                  <ActionButton type="button" disabled={payoutMutation.isPending} onClick={() => payoutMutation.mutate()}>
                    {payoutMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <WalletCards className="h-4 w-4" />}
                    Request payout
                  </ActionButton>
                )}
              </div>
            </div>
            {!event?.isLivestream && (
              <p className="mt-4 text-sm text-zinc-400">This event was not created as a livestream.</p>
            )}
            {stream && (
              <p className="mt-4 text-sm text-zinc-400">
                Copy the server-generated RTMP credentials into your encoder. Once the scheduled stream is live, open the player to view it.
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
