import type { Metadata } from "next";
import BrowsePageClient from "./browse/BrowsePageClient";
import {
  DEFAULT_DESCRIPTION,
  DEFAULT_TITLE,
  buildPageMetadata,
  webPageJsonLd,
} from "@/lib/seo";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;

  return buildPageMetadata({
    locale,
    path: "",
    title: DEFAULT_TITLE,
    absoluteTitle: true,
    description: DEFAULT_DESCRIPTION,
  });
}

export default async function Home(props: Props) {
  const { locale } = await props.params;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      webPageJsonLd({
        locale,
        path: "",
        name: DEFAULT_TITLE,
        description: DEFAULT_DESCRIPTION,
      }),
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <BrowsePageClient locale={locale} />
    </>
  );
}
