import type { Metadata } from "next";
import BrowsePageClient from "./browse/BrowsePageClient";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;

  const title = "Murika – Rwanda's Creative Marketplace & Talent Network";
  const description =
    "Murika connects Rwanda's creatives with real opportunities. Hire designers, photographers, videographers, musicians and creative supporters across Rwanda.";
  const url = `https://murika.rw/${locale}`;

  return {
    title,
    description,
    alternates: { canonical: url },
    robots: { index: true, follow: true },
    openGraph: {
      title: "Murika – Rwanda's Creative Marketplace",
      description: "Discover, hire and connect with Rwanda's creative talent.",
      url,
      siteName: "Murika",
      type: "website",
      images: [{
        url: "https://murika.rw/images/fc385047272e93c3.png",
        width: 1200,
        height: 630,
        alt: "Murika"
      }],
    },
    twitter: {
      card: "summary_large_image",
      title: "Murika – Rwanda's Creative Marketplace",
      description: "Connect with creatives and opportunities in Rwanda.",
      images: ["https://murika.rw/images/fc385047272e93c3.png"],
    },
  };
}

export default async function Home(props: Props) {
  const { locale } = await props.params;
  return <BrowsePageClient locale={locale} />
}