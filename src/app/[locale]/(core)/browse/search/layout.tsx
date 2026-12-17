import type { Metadata } from "next";
import type { ReactNode } from "react";
import { buildPageMetadata } from "@/lib/seo";

type Props = {
  children: ReactNode;
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;

  return buildPageMetadata({
    locale,
    path: "/browse/search",
    title: "Search",
    description: "Search live shows, replays, on-demand videos and creators on Murika Live.",
    noIndex: true,
    follow: true,
  });
}

export default function BrowseSearchLayout({ children }: Props) {
  return <>{children}</>;
}
