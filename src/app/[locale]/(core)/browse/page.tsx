import type { Metadata } from "next";
import BrowsePageClient from "./BrowsePageClient";
import {
  DEFAULT_DESCRIPTION,
  DEFAULT_TITLE,
  buildPageMetadata,
} from "@/lib/seo";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;

  return buildPageMetadata({
    locale,
    path: "",
    canonical: undefined,
    title: DEFAULT_TITLE,
    absoluteTitle: true,
    description: DEFAULT_DESCRIPTION,
  });
}

export default async function BrowsePage({ params }: Props) {
  const { locale } = await params;
  return <BrowsePageClient locale={locale} />;
}
