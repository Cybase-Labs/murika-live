import type { Metadata } from "next";
import React from "react";

type Props = {
  params: Promise<{ locale: string }>;
  children: React.ReactNode;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;

  const title = "Create Your Creative Profile in Rwanda | Join Murika";
  const description =
    "Join Murika and build your professional creative portfolio. Showcase your work, connect with supporters, and access real opportunities in Rwanda.";
  const url = `https://murika.live/${locale}/complete-profile`;

  return {
    title,
    description,
    alternates: { canonical: url },
    robots: { index: true, follow: true },
    openGraph: {
      title: "Create Your Creative Profile in Rwanda | Murika",
      description: "Build your portfolio and connect with opportunities in Rwanda.",
      url,
      siteName: "Murika",
      type: "website",
      images: [{
        url: "https://murika.live/images/fc385047272e93c3.png",
        width: 1200,
        height: 630,
        alt: "Create Profile"
      }],
    },
    twitter: {
      card: "summary_large_image",
      title: "Create Your Creative Profile | Murika",
      description: "Showcase your work and access opportunities in Rwanda.",
      images: ["https://murika.live/images/fc385047272e93c3.png"],
    },
  };
}

export default function CompleteProfileLayout({ children }: Props) {
  return <>{children}</>;
}

