import type { Metadata } from "next";
import type { ReactNode } from "react";
import { buildPageMetadata } from "@/lib/seo";

type Props = {
  children: ReactNode;
  params: Promise<{ locale: string; id: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, id } = await params;

  return buildPageMetadata({
    locale,
    path: `/browse/events/${encodeURIComponent(id)}/player`,
    title: "Event Player",
    description: "Watch this event's livestream or replay on Murika Live.",
    noIndex: true,
    follow: true,
  });
}

export default function BrowseEventPlayerLayout({ children }: Props) {
  return <>{children}</>;
}
