import type { Metadata } from "next";
import React from "react";

type Props = {
  params: Promise<{ locale: string }>;
  children: React.ReactNode;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;

  const title = "Creative Hubs & Communities in Rwanda | Murika";
  const description =
    "Explore creative hubs, associations and collaborative spaces empowering Rwanda's creative industry.";
  const url = `https://murika.live/${locale}/profile/creative-hub`;

  return {
    title,
    description,
    alternates: { canonical: url },
    robots: { index: true, follow: true },
    openGraph: {
      title: "Creative Hubs & Communities in Rwanda | Murika",
      description: "Discover hubs and communities supporting Rwanda's creative scene.",
      url,
      siteName: "Murika",
      type: "website",
      images: [{ 
        url: "https://murika.live/images/fc385047272e93c3.png", 
        width: 1200, 
        height: 630, 
        alt: "Creative Hubs" 
      }],
    },
    twitter: {
      card: "summary_large_image",
      title: "Creative Hubs in Rwanda | Murika",
      description: "Discover hubs and communities supporting Rwanda's creative scene.",
      images: ["https://murika.live/images/fc385047272e93c3.png"],
    },
  };
}

export default function CreativeHubLayout({ children }: Props) {
  return <>{children}</>;
}

