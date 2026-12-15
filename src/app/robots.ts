import type { MetadataRoute } from "next";
import { locales } from "@/i18n/config";
import { SITE_URL } from "@/lib/seo";

const sharedDisallow = [
  "/api/",
  "/offline",
  "/dashboard",
  "/my-shows",
  "/watch-history",
  "/moderation",
  "/creator",
  "/streaming-schedule",
  "/events/create",
];

const localizedDisallow = [
  "signin",
  "signup",
  "login",
  "forgot-password",
  "reset-password",
  "verify",
  "complete-profile",
  "profile",
  "dashboard",
  "my-shows",
  "watch-history",
  "moderation",
  "creator",
  "streaming-schedule",
  "events/create",
  "events/*/edit",
  "events/*/registrations",
  "browse/videos/*/pay",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          ...sharedDisallow,
          ...locales.flatMap((locale) =>
            localizedDisallow.map((path) => `/${locale}/${path}`),
          ),
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
