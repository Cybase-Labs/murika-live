import type { Metadata } from "next";
import type { ReactNode } from "react";
import { buildPageMetadata } from "@/lib/seo";

type Props = {
  children: ReactNode;
  params: Promise<{ locale: string; creatorKey: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, creatorKey } = await params;
  const decoded = decodeURIComponent(creatorKey).replace(/[-_]+/g, " ").trim();
  const creatorName = decoded || "Creator";

  return buildPageMetadata({
    locale,
    path: `/browse/creators/${encodeURIComponent(creatorKey)}/videos`,
    title: `${creatorName} – Videos`,
    description: `Watch videos and on-demand content from ${creatorName} on Murika Live.`,
    keywords: [creatorName, "Murika Live", "Rwanda videos", "Rwandan creators"],
  });
}

export default function CreatorVideosLayout({ children }: Props) {
  return <>{children}</>;
}
