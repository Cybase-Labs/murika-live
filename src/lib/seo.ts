import type { Metadata } from "next";
import { defaultLocale, locales } from "@/i18n/config";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://murika.live"
).replace(/\/+$/, "");

export const SITE_NAME = "Murika Live";

export const DEFAULT_TITLE =
  "Murika Live - Rwanda's Creative Streaming Platform";

export const DEFAULT_DESCRIPTION =
  "Watch live performances, upcoming creative streams, premieres, and replays from Rwanda's artists, performers, and creative community on Murika Live.";

export const DEFAULT_KEYWORDS = [
  "Murika Live",
  "Murika",
  "Rwanda live streaming",
  "Rwanda creatives",
  "live performances Rwanda",
  "creative events Rwanda",
  "watch live shows Rwanda",
  "Rwandan artists",
  "Murika replays",
];

export const DEFAULT_OG_IMAGE = `${SITE_URL}/images/fc385047272e93c3.png`;
export const DEFAULT_LOGO = `${SITE_URL}/icons/murika-512.png`;

export const SOCIAL_PROFILES = [
  "https://www.instagram.com/murika.rw",
  "https://www.tiktok.com/@murika.rw",
  "https://www.youtube.com/@murika",
];

const OG_LOCALES: Record<string, string> = {
  en: "en_US",
  fr: "fr_FR",
  rw: "rw_RW",
};

export function isSupportedLocale(locale?: string | null): locale is (typeof locales)[number] {
  return Boolean(locale && (locales as readonly string[]).includes(locale));
}

export function safeLocale(locale?: string | null) {
  return isSupportedLocale(locale) ? locale : defaultLocale;
}

export function absoluteUrl(pathOrUrl: string) {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const normalized = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
  return `${SITE_URL}${normalized}`;
}

export function localizedUrl(locale: string, path = "") {
  const lang = safeLocale(locale);
  const normalizedPath =
    !path || path === "/" ? "" : path.startsWith("/") ? path : `/${path}`;
  return `${SITE_URL}/${lang}${normalizedPath}`;
}

export function localizedAlternates(path = "") {
  const languages: Record<string, string> = {};
  for (const locale of locales) {
    languages[locale] = localizedUrl(locale, path);
  }
  languages["x-default"] = localizedUrl(defaultLocale, path);
  return languages;
}

export function withXDefault(
  languages: Record<string, string>,
  defaultHref?: string,
) {
  return {
    ...languages,
    "x-default": defaultHref || languages[defaultLocale] || languages.en,
  };
}

type PageImage =
  | string
  | {
      url: string;
      width?: number;
      height?: number;
      alt?: string;
    };

export type BuildPageMetadataOptions = {
  locale?: string;
  path: string;
  title: string;
  description: string;
  absoluteTitle?: boolean;
  image?: PageImage;
  imageAlt?: string;
  type?: "website" | "article" | "profile" | "video.other";
  keywords?: string[];
  noIndex?: boolean;
  follow?: boolean;
  canonical?: string | false;
  languages?: Record<string, string> | false;
};

export function buildPageMetadata({
  locale,
  path,
  title,
  description,
  absoluteTitle = false,
  image,
  imageAlt,
  type = "website",
  keywords,
  noIndex = false,
  follow,
  canonical,
  languages,
}: BuildPageMetadataOptions): Metadata {
  const lang = safeLocale(locale);
  const resolvedCanonical =
    canonical === false
      ? undefined
      : typeof canonical === "string"
        ? absoluteUrl(canonical)
        : localizedUrl(lang, path);

  const resolvedLanguages =
    languages === false
      ? undefined
      : languages ?? localizedAlternates(path);

  const resolvedImage =
    typeof image === "string"
      ? {
          url: absoluteUrl(image),
          width: 1200,
          height: 630,
          alt: imageAlt || title,
        }
      : image
        ? {
            url: absoluteUrl(image.url),
            width: image.width ?? 1200,
            height: image.height ?? 630,
            alt: image.alt || imageAlt || title,
          }
        : {
            url: DEFAULT_OG_IMAGE,
            width: 1200,
            height: 630,
            alt: imageAlt || "Murika Live",
          };

  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    ...(keywords && keywords.length > 0 ? { keywords } : {}),
    alternates: {
      ...(resolvedCanonical ? { canonical: resolvedCanonical } : {}),
      ...(resolvedLanguages ? { languages: resolvedLanguages } : {}),
    },
    robots: noIndex
      ? { index: false, follow: follow ?? true }
      : { index: true, follow: follow ?? true },
    openGraph: {
      title,
      description,
      ...(resolvedCanonical ? { url: resolvedCanonical } : {}),
      siteName: SITE_NAME,
      type,
      locale: OG_LOCALES[lang] || lang,
      images: [resolvedImage],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [resolvedImage.url],
    },
  };
}

export function organizationJsonLd() {
  return {
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: SITE_NAME,
    alternateName: ["Murika", "Murika by Cybase Labs"],
    url: SITE_URL,
    logo: {
      "@type": "ImageObject",
      url: DEFAULT_LOGO,
      width: 512,
      height: 512,
    },
    sameAs: SOCIAL_PROFILES,
  };
}

export function websiteJsonLd(locale?: string) {
  const lang = safeLocale(locale);
  return {
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    name: SITE_NAME,
    alternateName: "Murika",
    url: SITE_URL,
    inLanguage: lang,
    publisher: { "@id": `${SITE_URL}/#organization` },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${SITE_URL}/${lang}/browse/search?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export function siteJsonLd(locale?: string) {
  return {
    "@context": "https://schema.org",
    "@graph": [organizationJsonLd(), websiteJsonLd(locale)],
  };
}

export function webPageJsonLd({
  locale,
  path,
  name,
  description,
  type = "WebPage",
}: {
  locale?: string;
  path: string;
  name: string;
  description: string;
  type?: string;
}) {
  const lang = safeLocale(locale);
  const url = localizedUrl(lang, path);
  return {
    "@type": type,
    "@id": `${url}#webpage`,
    url,
    name,
    description,
    isPartOf: { "@id": `${SITE_URL}/#website` },
    about: { "@id": `${SITE_URL}/#organization` },
    inLanguage: lang,
  };
}

export function breadcrumbJsonLd(
  items: Array<{ name: string; path?: string; url?: string }>,
) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url || absoluteUrl(item.path || "/"),
    })),
  };
}

export function truncateText(value: string | null | undefined, maxLength = 160) {
  if (!value) return "";
  const clean = String(value).replace(/\s+/g, " ").trim();
  if (clean.length <= maxLength) return clean;
  return `${clean.slice(0, Math.max(0, maxLength - 1)).trimEnd()}…`;
}
