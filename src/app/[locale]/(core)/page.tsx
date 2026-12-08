import type { Metadata } from "next";
import BrowsePageClient from "./browse/BrowsePageClient";
import { locales } from "@/i18n/config";

type Props = {
  params: Promise<{ locale: string }>;
};

const SITE_URL = "https://murika.live";
const SOCIAL_IMAGE = `${SITE_URL}/images/fc385047272e93c3.png`;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;

  const title = "Murika Live - Rwanda's Creative Streaming Platform";
  const description =
    "Watch live performances, upcoming creative streams, premieres, and replays from Rwanda's artists, performers, and creative community on Murika Live.";
  const url = `${SITE_URL}/${locale}`;
  const languages = Object.fromEntries(
    locales.map((supportedLocale) => [
      supportedLocale,
      `${SITE_URL}/${supportedLocale}`,
    ]),
  );

  return {
    metadataBase: new URL(SITE_URL),
    title,
    description,
    keywords: [
      "Murika Live",
      "Rwanda live streaming",
      "Rwanda creatives",
      "live performances Rwanda",
      "creative events Rwanda",
      "watch live shows Rwanda",
      "Rwandan artists",
      "Murika replays",
    ],
    alternates: {
      canonical: url,
      languages,
    },
    robots: { index: true, follow: true },
    openGraph: {
      title,
      description,
      url,
      siteName: "Murika",
      type: "website",
      locale,
      images: [{
        url: SOCIAL_IMAGE,
        width: 1200,
        height: 630,
        alt: "Murika Live"
      }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [SOCIAL_IMAGE],
    },
  };
}

export default async function Home(props: Props) {
  const { locale } = await props.params;
  const url = `${SITE_URL}/${locale}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        name: "Murika",
        url: SITE_URL,
        logo: `${SITE_URL}/images/murika_logo_svg.svg`,
        sameAs: [
          "https://www.instagram.com/murika.rw",
          "https://www.tiktok.com/@murika.rw",
          "https://www.youtube.com/@murika",
        ],
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        name: "Murika Live",
        url: SITE_URL,
        publisher: { "@id": `${SITE_URL}/#organization` },
        inLanguage: locale,
      },
      {
        "@type": "WebPage",
        "@id": `${url}#webpage`,
        url,
        name: "Murika Live - Rwanda's Creative Streaming Platform",
        description:
          "Watch live performances, upcoming creative streams, premieres, and replays from Rwanda's artists, performers, and creative community on Murika Live.",
        isPartOf: { "@id": `${SITE_URL}/#website` },
        about: { "@id": `${SITE_URL}/#organization` },
        inLanguage: locale,
      },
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
