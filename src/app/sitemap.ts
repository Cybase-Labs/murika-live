import type { MetadataRoute } from "next";
import { locales } from "@/i18n/config";
import { SITE_URL, localizedAlternates, localizedUrl } from "@/lib/seo";
import {
  getPublicEventsForSitemap,
  getPublicProfilesForSitemap,
  getPublicVideosForSitemap,
} from "@/lib/server-seo-data";

export const revalidate = 3600;

type SitemapEntry = {
  path: string;
  lastModified?: string;
  changeFrequency: "daily" | "weekly" | "monthly";
  priority: number;
};

const staticEntries: SitemapEntry[] = [
  { path: "", changeFrequency: "daily", priority: 1 },
  { path: "/browse/videos", changeFrequency: "weekly", priority: 0.8 },
  { path: "/browse/see-all/live", changeFrequency: "daily", priority: 0.8 },
  { path: "/browse/see-all/upcoming", changeFrequency: "daily", priority: 0.8 },
  { path: "/browse/see-all/recent-live", changeFrequency: "weekly", priority: 0.7 },
  { path: "/browse/see-all/vod", changeFrequency: "weekly", priority: 0.8 },
  { path: "/browse/see-all/replays", changeFrequency: "weekly", priority: 0.7 },
  { path: "/browse/see-all/artists", changeFrequency: "weekly", priority: 0.7 },
  { path: "/creatives", changeFrequency: "weekly", priority: 0.8 },
  { path: "/creative-supporters", changeFrequency: "weekly", priority: 0.7 },
  { path: "/events", changeFrequency: "daily", priority: 0.9 },
];

function toLastModified(value?: string) {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [events, videos, profiles] = await Promise.all([
    getPublicEventsForSitemap(),
    getPublicVideosForSitemap(),
    getPublicProfilesForSitemap(),
  ]);

  const dynamicEntries: SitemapEntry[] = [
    ...events.map((event) => ({
      path: `/events/${event.id}`,
      lastModified: event.lastModified,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...videos.map((video) => ({
      path: `/browse/videos/${video.id}`,
      lastModified: video.lastModified,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...profiles.map((profile) => ({
      path: `/${profile.routeBase}/${encodeURIComponent(profile.username)}`,
      lastModified: profile.lastModified,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];

  const entries = [...staticEntries, ...dynamicEntries];

  return locales.flatMap((locale) =>
    entries.map((entry) => {
      const lastModified = toLastModified(entry.lastModified);
      return {
        url: localizedUrl(locale, entry.path),
        ...(lastModified ? { lastModified } : {}),
        changeFrequency: entry.changeFrequency,
        priority: entry.priority,
        alternates: {
          languages: localizedAlternates(entry.path),
        },
      };
    }),
  );
}

export { SITE_URL };
