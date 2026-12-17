import type { Metadata } from "next";
import type { ReactNode } from "react";
import { buildPageMetadata } from "@/lib/seo";

type Props = {
  children: ReactNode;
  params: Promise<{ locale: string; videoId: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, videoId } = await params;

  return buildPageMetadata({
    locale,
    path: `/browse/videos/${encodeURIComponent(videoId)}/pay`,
    title: "Complete Payment",
    description: "Complete payment to unlock this premium video on Murika Live.",
    noIndex: true,
    follow: true,
    canonical: false,
  });
}

export default function PayLayout({ children }: Props) {
  return <>{children}</>;
}
