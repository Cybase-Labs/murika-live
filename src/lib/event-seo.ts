import type { Metadata } from "next";
import { API_FILE_URL } from "@/config/api";
import {
  DEFAULT_DESCRIPTION,
  DEFAULT_OG_IMAGE,
  SITE_NAME,
  SITE_URL,
  absoluteUrl,
  breadcrumbJsonLd,
  buildPageMetadata,
  localizedUrl,
  truncateText,
  webPageJsonLd,
} from "@/lib/seo";

export function unwrapApiData<T = any>(payload: any): T | null {
  if (!payload || typeof payload !== "object") return null;
  if (payload.data && typeof payload.data === "object") {
    const data = payload.data;
    if (data.event && typeof data.event === "object") return data.event as T;
    if (data.data && typeof data.data === "object") return data.data as T;
    return data as T;
  }
  if (payload.event && typeof payload.event === "object") return payload.event as T;
  if (payload.id) return payload as T;
  return null;
}

export function getEventImageUrl(event: any): string {
  const rawUrl = event?.coverImageUrl || event?.coverImageFileUrl;
  if (typeof rawUrl === "string" && rawUrl.trim()) {
    return absoluteUrl(rawUrl.trim());
  }

  const fileId = event?.coverImageFileId || event?.cover_image_file_id;
  if (fileId) {
    return `${API_FILE_URL.replace(/\/+$/, "")}/v1/files/stream/id/${fileId}`;
  }

  return DEFAULT_OG_IMAGE;
}

export function formatEventDateLabel(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(date);
}

function eventDescription(event: any) {
  const description = truncateText(event?.description, 155);
  if (description) return description;

  const title = event?.title || "Creative event";
  const dateLabel = formatEventDateLabel(event?.startAt);
  return dateLabel
    ? `Join ${title} on ${dateLabel} on Murika Live. Watch livestreams, creative events and replays from Rwanda's creative community.`
    : `Join ${title} on Murika Live. Watch livestreams, creative events and replays from Rwanda's creative community.`;
}

function formatOrganizer(event: any, locale: string) {
  const profile = event?.organiserProfile || event?.creativeProfile || event?.owner;
  const name =
    profile?.stage_name ||
    profile?.official_name ||
    profile?.name ||
    event?.creative_names ||
    (Array.isArray(event?.creative_names) ? event.creative_names.join(", ") : "");

  if (!name && !profile?.username) {
    return { "@id": `${SITE_URL}/#organization` };
  }

  const username = profile?.username;
  return {
    "@type": "Person",
    name: String(name || username),
    ...(username
      ? { url: localizedUrl(locale, `/creative/${encodeURIComponent(username)}`) }
      : {}),
  };
}

function buildEventOffers(event: any) {
  const options = Array.isArray(event?.ticketOptions) ? event.ticketOptions : [];
  if (options.length > 0) {
    return options
      .filter((option: any) => option && Number.isFinite(Number(option.price ?? option.amount)))
      .slice(0, 10)
      .map((option: any) => ({
        "@type": "Offer",
        name: option.name || option.title || "Ticket",
        price: Number(option.price ?? option.amount),
        priceCurrency: option.currency || "RWF",
        availability: "https://schema.org/InStock",
      }));
  }

  const streamPrice = Number(event?.streamPrice || 0);
  if (streamPrice > 0) {
    return [
      {
        "@type": "Offer",
        name: "Online stream ticket",
        price: streamPrice,
        priceCurrency: "RWF",
        availability: "https://schema.org/InStock",
      },
    ];
  }

  return undefined;
}

export function eventJsonLd({
  event,
  locale,
  path,
}: {
  event: any;
  locale: string;
  path: string;
}) {
  const url = localizedUrl(locale, path);
  const image = getEventImageUrl(event);
  const title = String(event?.title || "Event");

  const hasVirtual = Boolean(event?.isLivestream);
  const locationName =
    typeof event?.location === "string"
      ? event.location.trim()
      : event?.location?.name || event?.venue || "";
  const hasPhysical = Boolean(locationName);

  const locations: any[] = [];
  if (hasPhysical) {
    locations.push({
      "@type": "Place",
      name: locationName,
      address: {
        "@type": "PostalAddress",
        addressLocality: locationName,
        addressCountry: "RW",
      },
    });
  }
  if (hasVirtual) {
    locations.push({
      "@type": "VirtualLocation",
      url,
      name: "Murika Live",
    });
  }

  const attendanceMode =
    hasPhysical && hasVirtual
      ? "https://schema.org/MixedEventAttendanceMode"
      : hasVirtual
        ? "https://schema.org/OnlineEventAttendanceMode"
        : "https://schema.org/OfflineEventAttendanceMode";

  const offers = buildEventOffers(event);
  const status = String(event?.status || "").toUpperCase();

  const eventSchema: Record<string, unknown> = {
    "@type": "Event",
    "@id": `${url}#event`,
    name: title,
    description: eventDescription(event),
    startDate: event?.startAt,
    ...(event?.endAt ? { endDate: event.endAt } : {}),
    eventStatus:
      status === "CANCELLED"
        ? "https://schema.org/EventCancelled"
        : "https://schema.org/EventScheduled",
    eventAttendanceMode: attendanceMode,
    location:
      locations.length > 0
        ? locations.length === 1
          ? locations[0]
          : locations
        : {
            "@type": "Place",
            name: event?.location || "Rwanda",
            address: {
              "@type": "PostalAddress",
              addressLocality: "Rwanda",
              addressCountry: "RW",
            },
          },
    image: [image],
    url,
    organizer: formatOrganizer(event, locale),
    ...(offers && offers.length > 0 ? { offers } : {}),
  };

  return {
    "@context": "https://schema.org",
    "@graph": [
      eventSchema,
      breadcrumbJsonLd([
        { name: "Murika Live", url: localizedUrl(locale, "") },
        { name: "Events", url: localizedUrl(locale, "/events") },
        { name: title, url },
      ]),
    ],
  };
}

export function buildEventMetadata({
  event,
  locale,
  path,
}: {
  event: any;
  locale: string;
  path: string;
}): Metadata {
  if (!event || !event.id) {
    return {
      ...buildPageMetadata({
        locale,
        path,
        title: "Event Not Found | Murika Live",
        absoluteTitle: true,
        description: "The event you're looking for doesn't exist or is no longer available on Murika Live.",
        noIndex: true,
        follow: true,
      }),
    };
  }

  const title = String(event.title || "Event");
  const dateLabel = formatEventDateLabel(event.startAt);
  const location =
    (typeof event.location === "string" && event.location) ||
    event?.location?.name ||
    (event.isLivestream ? "Online" : "Rwanda");

  const pageTitle = dateLabel
    ? `${title} - ${dateLabel} in ${location}`
    : `${title} - ${location}`;

  return buildPageMetadata({
    locale,
    path,
    title: `${pageTitle} | ${SITE_NAME}`,
    absoluteTitle: true,
    description: eventDescription(event),
    image: {
      url: getEventImageUrl(event),
      width: 1200,
      height: 630,
      alt: title,
    },
    imageAlt: title,
    type: "article",
    keywords: [
      title,
      "Murika Live event",
      "Rwanda events",
      ...(event.isLivestream ? ["Rwanda livestream", "live stream Rwanda"] : []),
    ],
  });
}

export function eventFallbackMetadata({
  locale,
  path,
  title = "Event",
  description = DEFAULT_DESCRIPTION,
}: {
  locale: string;
  path: string;
  title?: string;
  description?: string;
}): Metadata {
  return buildPageMetadata({
    locale,
    path,
    title,
    description,
  });
}

export function staticPageJsonLd({
  locale,
  path,
  name,
  description,
}: {
  locale: string;
  path: string;
  name: string;
  description: string;
}) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      webPageJsonLd({ locale, path, name, description }),
      breadcrumbJsonLd([
        { name: "Murika Live", url: localizedUrl(locale, "") },
        { name, url: localizedUrl(locale, path) },
      ]),
    ],
  };
}
