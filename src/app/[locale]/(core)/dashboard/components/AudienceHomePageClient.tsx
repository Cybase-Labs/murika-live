import {
  audienceHomeSummary,
  getFeaturedStreamAccess,
  getRecentStreamPayments,
} from "@/lib/dashboard/mock-audience-home";
import AudienceHeroCard from "./AudienceHeroCard";
import AudienceHomeHeader from "./AudienceHomeHeader";
import AudienceSummaryCards from "./AudienceSummaryCards";
import RecentPaymentsSection from "./RecentPaymentsSection";

export default function AudienceHomePageClient() {
  const featuredStream = getFeaturedStreamAccess();
  const recentPayments = getRecentStreamPayments();

  return (
    <section className="space-y-5">
      <AudienceHomeHeader />
      <AudienceHeroCard streamAccess={featuredStream} />
      <AudienceSummaryCards summary={audienceHomeSummary} />
      <RecentPaymentsSection payments={recentPayments} />
    </section>
  );
}
