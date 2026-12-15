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
    path: "/complete-profile",
    title: "Complete Your Creative Profile",
    description: "Finish setting up your Murika Live profile to start streaming, publishing videos and hosting events.",
    noIndex: true,
    follow: true,
  });
}

export default function CompleteProfileLayout({ children }: Props) {
  return <>{children}</>;
}
