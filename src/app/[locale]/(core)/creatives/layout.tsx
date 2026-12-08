import type { Metadata } from "next";
import React from "react";

type Props = {
  params: Promise<{ locale: string }>;
  children: React.ReactNode;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;

  const title = "Find Creatives in Rwanda | Designers, Photographers & More | Murika";
  const description =
    "Browse verified creatives in Rwanda. Hire graphic designers, videographers, musicians and photographers through Murika.";
  const url = `https://murika.live/${locale}/creatives`;

  return {
    title,
    description,
    alternates: { canonical: url },
    robots: { index: true, follow: true },
    openGraph: {
      title: "Find Creatives in Rwanda | Murika",
      description: "Browse and hire Rwanda's creative talent.",
      url,
      siteName: "Murika",
      type: "website",
      images: [{ 
        url: "https://murika.live/images/fc385047272e93c3.png", 
        width: 1200, 
        height: 630, 
        alt: "Find Creatives" 
      }],
    },
    twitter: {
      card: "summary_large_image",
      title: "Find Creatives in Rwanda | Murika",
      description: "Browse and hire Rwanda's creative talent.",
      images: ["https://murika.live/images/fc385047272e93c3.png"],
    },
  };
}

export default function CreativesLayout({ children }: Props) {
  return <>{children}</>;
}

