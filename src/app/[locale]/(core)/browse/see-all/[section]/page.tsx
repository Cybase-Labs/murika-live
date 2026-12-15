import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/JsonLd";
import BrowseSeeAllPageClient from "./BrowseSeeAllPageClient";
import { staticPageJsonLd } from "@/lib/event-seo";
import { buildPageMetadata } from "@/lib/seo";

type Props = {
  params: Promise<{
    locale: string;
    section: string;
  }>;
};

type SectionKey = "live" | "upcoming" | "recent-live" | "vod" | "replays" | "artists";

const SECTION_CONFIG: Record<
  SectionKey,
  { slug: string; title: string; description: string }
> = {
  live: {
    slug: "live",
    title: "Live on Murika Live – Streams Broadcasting Now",
    description:
      "Watch creators and events currently broadcasting live on Murika Live. See who is live right now in Rwanda's creative community.",
  },
  upcoming: {
    slug: "upcoming",
    title: "Live Soon – Upcoming Livestreams & Events",
    description:
      "Discover upcoming livestreams and creative events from Murika Live creators. Set reminders so you don't miss the next show.",
  },
  "recent-live": {
    slug: "recent-live",
    title: "Recent Live Streams",
    description:
      "Browse livestreams that recently aired on Murika Live and catch up on shows from Rwanda's creative community.",
  },
  vod: {
    slug: "vod",
    title: "Videos on Demand – Watch Anytime",
    description:
      "Browse on-demand videos uploaded by creators on Murika Live: tutorials, performances and behind-the-scenes content.",
  },
  replays: {
    slug: "replays",
    title: "Recent Replays – Catch Up on Past Streams",
    description:
      "Catch up on events and livestreams you missed with replays from Murika Live.",
  },
  artists: {
    slug: "artists",
    title: "Featured Artists – Creators on Murika Live",
    description:
      "Explore featured creators and artists streaming and publishing videos on Murika Live.",
  },
};

function getSectionKey(section: string): SectionKey {
  const normalized = section.toLowerCase();

  if (normalized === "live") return "live";
  if (normalized === "upcoming") return "upcoming";
  if (normalized === "recent-live" || normalized === "recent-live-streams") {
    return "recent-live";
  }
  if (normalized === "vod" || normalized === "videos-on-demand") return "vod";
  if (normalized === "replays" || normalized === "recent-replays") return "replays";
  if (normalized === "artists" || normalized === "featured-artists") return "artists";

  return "live";
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, section } = await params;
  const config = SECTION_CONFIG[getSectionKey(section)];

  return buildPageMetadata({
    locale,
    path: `/browse/see-all/${config.slug}`,
    title: config.title,
    description: config.description,
  });
}

export default async function BrowseSeeAllPage({ params }: Props) {
  const { locale, section } = await params;
  const sectionKey = getSectionKey(section);
  const config = SECTION_CONFIG[sectionKey];

  return (
    <>
      <JsonLd
        data={staticPageJsonLd({
          locale,
          path: `/browse/see-all/${config.slug}`,
          name: config.title,
          description: config.description,
        })}
      />
      <BrowseSeeAllPageClient locale={locale} section={section} />
    </>
  );
}
