import type { Metadata } from "next";
import {
  DEFAULT_OG_IMAGE,
  SITE_NAME,
  SITE_URL,
  absoluteUrl,
  breadcrumbJsonLd,
  buildPageMetadata,
  localizedUrl,
  truncateText,
} from "@/lib/seo";

export type ProfileRouteBase = "creative" | "creative-supporter" | "client";

const ROUTE_LABELS: Record<ProfileRouteBase, string> = {
  creative: "Creatives",
  "creative-supporter": "Creative Supporters",
  client: "Clients",
};

const LISTING_PATHS: Partial<Record<ProfileRouteBase, string>> = {
  creative: "/creatives",
  "creative-supporter": "/creative-supporters",
};

const ROLE_FALLBACK: Record<ProfileRouteBase, string> = {
  creative: "Creative Professional",
  "creative-supporter": "Creative Supporter",
  client: "Client",
};

export function unwrapProfileResponse(payload: any) {
  if (!payload || typeof payload !== "object") return null;
  const candidate = payload.data ?? payload;
  if (candidate?.profile) return candidate.profile;
  if (candidate?.username || candidate?.official_name || candidate?.stage_name) {
    return candidate;
  }
  return null;
}

function profileImage(profile: any) {
  const raw = profile?.profile_image_url || profile?.profile_picture;
  if (typeof raw === "string" && raw.trim()) {
    return absoluteUrl(raw.trim());
  }
  return DEFAULT_OG_IMAGE;
}

function profileName(profile: any, routeBase: ProfileRouteBase) {
  return (
    profile?.stage_name ||
    profile?.official_name ||
    profile?.full_name ||
    profile?.username ||
    ROLE_FALLBACK[routeBase]
  );
}

function profileRole(profile: any, routeBase: ProfileRouteBase) {
  return (
    profile?.title ||
    profile?.professional_titles?.[0]?.title_name ||
    profile?.professional_categories?.[0]?.category_name ||
    profile?.professional_categories?.[0]?.category?.category_name ||
    ROLE_FALLBACK[routeBase]
  );
}

export function buildProfileMetadata({
  profile,
  locale,
  username,
  routeBase,
}: {
  profile: any;
  locale: string;
  username: string;
  routeBase: ProfileRouteBase;
}): Metadata {
  const path = `/${routeBase}/${encodeURIComponent(username)}`;

  if (!profile) {
    return buildPageMetadata({
      locale,
      path,
      title: "Profile Not Found | Murika Live",
      absoluteTitle: true,
      description: "This profile doesn't exist or is no longer available on Murika Live.",
      noIndex: true,
      follow: true,
    });
  }

  const name = profileName(profile, routeBase);
  const role = profileRole(profile, routeBase);
  const location = profile?.location || "Rwanda";
  const bio = truncateText(profile?.short_bio || profile?.bio, 155);
  const description =
    bio ||
    `Discover ${name}, a ${role} in ${location}. View portfolio, videos and updates on Murika Live.`;

  const title = `${name} – ${role} in ${location}`;

  return buildPageMetadata({
    locale,
    path,
    title: `${title} | ${SITE_NAME}`,
    absoluteTitle: true,
    description,
    image: {
      url: profileImage(profile),
      width: 1200,
      height: 630,
      alt: name,
    },
    imageAlt: name,
    type: "profile",
    keywords: [
      name,
      role,
      location,
      "Murika Live",
      "Rwanda creatives",
    ],
  });
}

export function profileJsonLd({
  profile,
  locale,
  username,
  routeBase,
}: {
  profile: any;
  locale: string;
  username: string;
  routeBase: ProfileRouteBase;
}) {
  const path = `/${routeBase}/${encodeURIComponent(username)}`;
  const url = localizedUrl(locale, path);
  const name = profileName(profile, routeBase);
  const role = profileRole(profile, routeBase);
  const location = profile?.location || "Rwanda";
  const description =
    truncateText(profile?.short_bio || profile?.bio, 300) ||
    `${name}, ${role} in ${location}, on Murika Live.`;

  const sameAs = Array.isArray(profile?.social_links)
    ? profile.social_links
        .map((link: any) =>
          typeof link === "string" ? link : link?.url || link?.link,
        )
        .filter((value: unknown): value is string => typeof value === "string" && /^https?:\/\//i.test(value))
    : undefined;

  const person: Record<string, unknown> = {
    "@type": "Person",
    "@id": `${url}#person`,
    name,
    url,
    description,
    jobTitle: role,
    image: profileImage(profile),
    ...(sameAs && sameAs.length > 0 ? { sameAs } : {}),
    ...(location
      ? {
          address: {
            "@type": "PostalAddress",
            addressLocality: location,
            addressCountry: "RW",
          },
        }
      : {}),
    ...(profile?.is_verified
      ? { hasCredential: "Verified Murika Live profile" }
      : {}),
  };

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ProfilePage",
        "@id": `${url}#profile`,
        url,
        name: `${name} on Murika Live`,
        description,
        mainEntity: { "@id": `${url}#person` },
        isPartOf: { "@id": `${SITE_URL}/#website` },
        inLanguage: locale,
      },
      person,
      breadcrumbJsonLd([
        { name: "Murika Live", url: localizedUrl(locale, "") },
        ...(LISTING_PATHS[routeBase]
          ? [
              {
                name: ROUTE_LABELS[routeBase],
                url: localizedUrl(locale, LISTING_PATHS[routeBase] as string),
              },
            ]
          : []),
        { name, url },
      ]),
    ],
  };
}

export { ROUTE_LABELS };
