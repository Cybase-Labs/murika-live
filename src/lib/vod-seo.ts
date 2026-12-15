import {
  DEFAULT_OG_IMAGE,
  SITE_NAME,
  SITE_URL,
  breadcrumbJsonLd,
  buildPageMetadata,
  localizedUrl,
  truncateText,
} from "@/lib/seo";

function getPlaybackId(video: any) {
  if (video?.publicPlaybackId) return video.publicPlaybackId;
  if (typeof video?.playbackIds?.public === "string") return video.playbackIds.public;
  const playbackIds = Array.isArray(video?.playbackIds) ? video.playbackIds : [];
  const publicPlayback = playbackIds.find((item: any) => item?.policy === "public");
  return publicPlayback?.id || null;
}

export function getVodImageUrl(video: any) {
  const playbackId = getPlaybackId(video);
  if (playbackId) {
    return `https://image.mux.com/${playbackId}/thumbnail.jpg?time=2&width=1200&height=630&fit_mode=smartcrop`;
  }
  return DEFAULT_OG_IMAGE;
}

export function buildVodMetadata({
  video,
  locale,
  videoId,
}: {
  video: any;
  locale: string;
  videoId: string;
}) {
  const path = `/browse/videos/${encodeURIComponent(videoId)}`;

  if (!video) {
    return buildPageMetadata({
      locale,
      path,
      title: "Video Not Found | Murika Live",
      absoluteTitle: true,
      description: "This video doesn't exist or is no longer available on Murika Live.",
      noIndex: true,
      follow: true,
    });
  }

  const title = String(video.title || "Watch Video on Demand");
  const description =
    truncateText(video.description, 155) ||
    `Watch ${title} on demand on Murika Live — free and premium videos from Rwanda's creative community.`;
  const tags = Array.isArray(video.tags) ? video.tags.filter(Boolean).map(String) : [];

  return buildPageMetadata({
    locale,
    path,
    title: `${title} | ${SITE_NAME}`,
    absoluteTitle: true,
    description,
    image: {
      url: getVodImageUrl(video),
      width: 1200,
      height: 630,
      alt: title,
    },
    imageAlt: title,
    type: "video.other",
    keywords: [title, ...tags, "Murika Live video", "Rwanda video on demand"],
  });
}

export function vodJsonLd({
  video,
  locale,
  videoId,
}: {
  video: any;
  locale: string;
  videoId: string;
}) {
  const path = `/browse/videos/${encodeURIComponent(videoId)}`;
  const url = localizedUrl(locale, path);
  const title = String(video.title || "Video on Demand");
  const description = truncateText(video.description, 300);
  const tags = Array.isArray(video.tags) ? video.tags.filter(Boolean).map(String) : [];

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "VideoObject",
        "@id": `${url}#video`,
        name: title,
        description:
          description ||
          `Watch ${title} on demand on Murika Live.`,
        thumbnailUrl: [getVodImageUrl(video)],
        uploadDate: video.createdAt || video.updatedAt,
        url,
        mainEntityOfPage: url,
        inLanguage: locale,
        isFamilyFriendly: true,
        ...(tags.length > 0 ? { keywords: tags.join(", ") } : {}),
        publisher: { "@id": `${SITE_URL}/#organization` },
        potentialAction: {
          "@type": "WatchAction",
          target: url,
        },
      },
      breadcrumbJsonLd([
        { name: "Murika Live", url: localizedUrl(locale, "") },
        { name: "Videos on Demand", url: localizedUrl(locale, "/browse/videos") },
        { name: title, url },
      ]),
    ],
  };
}
