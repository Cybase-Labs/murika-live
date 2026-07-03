import { PlayCircle } from "lucide-react";
import { DashboardPlaceholder } from "@/components/dashboard";

export default function LiveReplaysPage() {
  return (
    <DashboardPlaceholder
      eyebrow="Audience"
      title="Live & Replays"
      description="A listing page for events the user has watched, paid for, or can replay, with actions linking back to public event pages."
      emptyTitle="Replay access list comes next"
      emptyDescription="No internal watch page will be added here. Watch, Replay, and Watch Again actions will link to existing public event pages."
      icon={PlayCircle}
    />
  );
}
