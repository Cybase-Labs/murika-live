import type { Metadata } from "next";
import React from "react";

type Props = {
  params: Promise<{ locale: string }>;
  children: React.ReactNode;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;

  const title = "Creative Supporters in Rwanda | Legal & Industry Experts | Murika";
  const description =
    "Connect with trusted creative supporters in Rwanda including lawyers, agencies, studios and industry professionals on Murika.";
  const url = `https://murika.live/${locale}/creative-supporters`;

  return {
    title,
    description,
    alternates: { canonical: url },
    robots: { index: true, follow: true },
    openGraph: {
      title: "Creative Supporters in Rwanda | Murika",
      description: "Find trusted industry experts supporting Rwanda's creatives.",
      url,
      siteName: "Murika",
      type: "website",
      images: [{ 
        url: "https://murika.live/images/fc385047272e93c3.png", 
        width: 1200, 
        height: 630, 
        alt: "Creative Supporters" 
      }],
    },
    twitter: {
      card: "summary_large_image",
      title: "Creative Supporters in Rwanda | Murika",
      description: "Find trusted experts supporting Rwanda's creatives.",
      images: ["https://murika.live/images/fc385047272e93c3.png"],
    },
  };
}

export default function CreativeSupportersLayout({ children }: Props) {
  return <>{children}</>;
}

