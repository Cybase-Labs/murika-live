import type { MetadataRoute } from "next";
import { locales } from "@/i18n/config";

const SITE_URL = "https://murika.live";

const publicPaths = [
  "",
  "/browse",
  "/browse/see-all/live",
  "/browse/see-all/upcoming",
  "/browse/see-all/vod",
  "/browse/see-all/replays",
  "/creatives",
  "/creative-supporters",
  "/events",
  "/faq",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  return locales.flatMap((locale) =>
    publicPaths.map((path) => ({
      url: `${SITE_URL}/${locale}${path}`,
      lastModified: now,
      changeFrequency: path === "" ? "daily" : "weekly",
      priority: path === "" ? 1 : 0.7,
      alternates: {
        languages: Object.fromEntries(
          locales.map((alternateLocale) => [
            alternateLocale,
            `${SITE_URL}/${alternateLocale}${path}`,
          ]),
        ),
      },
    })),
  );
}
