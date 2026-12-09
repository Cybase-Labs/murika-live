import type { MetadataRoute } from "next";

const SITE_URL = "https://murika.live";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/en/signin",
        "/fr/signin",
        "/rw/signin",
        "/en/signup",
        "/fr/signup",
        "/rw/signup",
        "/en/profile",
        "/fr/profile",
        "/rw/profile",
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
