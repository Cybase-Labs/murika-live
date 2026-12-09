import type { Metadata } from "next";
import React from "react";

type Props = {
  params: Promise<{ locale: string }>;
  children: React.ReactNode;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;

  const title = "Events & Workshops in Rwanda | Creative Industry Events | Murika";
  const description =
    "Discover and attend creative events, workshops, and networking opportunities in Rwanda. Connect with the creative community through Murika.";
  const url = `https://murika.live/${locale}/events`;

  return {
    title,
    description,
    alternates: { canonical: url },
    robots: { index: true, follow: true },
    openGraph: {
      title: "Events & Workshops in Rwanda | Murika",
      description: "Discover creative events and networking opportunities in Rwanda.",
      url,
      siteName: "Murika",
      type: "website",
      images: [{ 
        url: "https://murika.live/images/fc385047272e93c3.png", 
        width: 1200, 
        height: 630, 
        alt: "Events & Workshops" 
      }],
    },
    twitter: {
      card: "summary_large_image",
      title: "Events & Workshops in Rwanda | Murika",
      description: "Discover creative events and networking opportunities in Rwanda.",
      images: ["https://murika.live/images/fc385047272e93c3.png"],
    },
  };
}

export default function EventsLayout({ children }: Props) {
  return <>{children}</>;
}

