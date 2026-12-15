import type { Metadata } from "next";
import React from "react";
import { buildPageMetadata } from "@/lib/seo";

type Props = {
  params: Promise<{ locale: string }>;
  children: React.ReactNode;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;

  return buildPageMetadata({
    locale,
    path: "/profile/creative-hub",
    title: "Creative Hubs & Communities in Rwanda",
    description: "Explore creative hubs, associations and collaborative spaces empowering Rwanda's creative industry.",
    noIndex: true,
    follow: true,
  });
}

export default function CreativeHubLayout({ children }: Props) {
  return <>{children}</>;
}
