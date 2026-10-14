"use client";

import { useState } from "react";
import type { DashboardEvent } from "@/lib/dashboard/mock-events";
import {
  creativeOverviewEvents,
  creativeSummary,
  getFeaturedCreativeEvent,
} from "@/lib/dashboard/mock-creative-overview";
import StreamCredentialsModal from "../events/components/StreamCredentialsModal";
import CreativeHeroEventCard from "./CreativeHeroEventCard";
import CreativeOverviewHeader from "./CreativeOverviewHeader";
import CreativeSummaryCards from "./CreativeSummaryCards";
import UpcomingStreamsSection from "./UpcomingStreamsSection";

export default function CreativeOverviewPageClient() {
  const [credentialsEvent, setCredentialsEvent] = useState<DashboardEvent | null>(null);
  const featuredEvent = getFeaturedCreativeEvent();

  return (
    <section className="space-y-5">
      <CreativeOverviewHeader />
      <CreativeHeroEventCard event={featuredEvent} onCredentials={setCredentialsEvent} />
      <CreativeSummaryCards summary={creativeSummary} />
      <UpcomingStreamsSection events={creativeOverviewEvents} onCredentials={setCredentialsEvent} />
      <StreamCredentialsModal event={credentialsEvent} onClose={() => setCredentialsEvent(null)} />
    </section>
  );
}
