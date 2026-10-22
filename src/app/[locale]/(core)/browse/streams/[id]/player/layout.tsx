import type { Metadata } from "next";
import type { ReactNode } from "react";
import {
  MIKE_KAYIHURA_EVENT_DESCRIPTION,
  MIKE_KAYIHURA_EVENT_TITLE,
  MIKE_KAYIHURA_ORGANIZER_NAME,
  MIKE_KAYIHURA_PROFILE_IMAGE_URL,
  MIKE_KAYIHURA_STREAM_ID,
  MIKE_KAYIHURA_STREAM_URL,
} from "@/config/mikeKayihuraStream";

type Props = {
  children: ReactNode;
  params: Promise<{ locale: string; id: string }>;
};

type MetadataProps = {
  params: Promise<{ locale: string; id: string }>;
};

export async function generateMetadata({ params }: MetadataProps): Promise<Metadata> {
  const { id } = await params;

  if (id !== MIKE_KAYIHURA_STREAM_ID) {
    return {
      title: "Watch livestream on Murika",
      description: "Watch live and recorded creative events on Murika.",
    };
  }

  const title = `${MIKE_KAYIHURA_EVENT_TITLE} by ${MIKE_KAYIHURA_ORGANIZER_NAME} | Murika`;

  return {
    title,
    description: MIKE_KAYIHURA_EVENT_DESCRIPTION,
    alternates: {
      canonical: MIKE_KAYIHURA_STREAM_URL,
    },
    openGraph: {
      title,
      description: MIKE_KAYIHURA_EVENT_DESCRIPTION,
      url: MIKE_KAYIHURA_STREAM_URL,
      siteName: "Murika",
      images: [
        {
          url: MIKE_KAYIHURA_PROFILE_IMAGE_URL,
          width: 1200,
          height: 630,
          alt: MIKE_KAYIHURA_ORGANIZER_NAME,
        },
      ],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: MIKE_KAYIHURA_EVENT_DESCRIPTION,
      images: [MIKE_KAYIHURA_PROFILE_IMAGE_URL],
    },
  };
}

export default function StreamPlayerLayout({ children }: Props) {
  return children;
}
