import type { Metadata } from "next";
import type { ReactNode } from "react";
import {
  MIKE_KAYIHURA_EVENT_DESCRIPTION,
  MIKE_KAYIHURA_EVENT_TITLE,
  MIKE_KAYIHURA_ORGANIZER_NAME,
  MIKE_KAYIHURA_PROFILE_IMAGE_URL,
  MIKE_KAYIHURA_STREAM_ID,
} from "@/config/mikeKayihuraStream";
import { buildPageMetadata } from "@/lib/seo";

type Props = {
  children: ReactNode;
  params: Promise<{ locale: string; id: string }>;
};

type MetadataProps = {
  params: Promise<{ locale: string; id: string }>;
};

export async function generateMetadata({ params }: MetadataProps): Promise<Metadata> {
  const { id, locale } = await params;

  if (id !== MIKE_KAYIHURA_STREAM_ID) {
    return buildPageMetadata({
      locale,
      path: `/browse/streams/${encodeURIComponent(id)}/player`,
      title: "Watch Livestream",
      description: "Watch live and recorded creative events on Murika Live.",
      noIndex: true,
      follow: true,
    });
  }

  return buildPageMetadata({
    locale,
    path: `/browse/streams/${encodeURIComponent(id)}/player`,
    title: `${MIKE_KAYIHURA_EVENT_TITLE} by ${MIKE_KAYIHURA_ORGANIZER_NAME}`,
    description: MIKE_KAYIHURA_EVENT_DESCRIPTION,
    image: {
      url: MIKE_KAYIHURA_PROFILE_IMAGE_URL,
      width: 1200,
      height: 630,
      alt: MIKE_KAYIHURA_ORGANIZER_NAME,
    },
    imageAlt: MIKE_KAYIHURA_ORGANIZER_NAME,
    type: "video.other",
    keywords: [
      MIKE_KAYIHURA_EVENT_TITLE,
      MIKE_KAYIHURA_ORGANIZER_NAME,
      "Murika Live",
      "Rwanda livestream",
    ],
  });
}

export default function StreamPlayerLayout({ children }: Props) {
  return children;
}
