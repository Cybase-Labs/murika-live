import type { Metadata } from "next";
import type { ReactNode } from "react";
import { JsonLd } from "@/components/seo/JsonLd";
import { staticPageJsonLd } from "@/lib/event-seo";
import { buildPageMetadata } from "@/lib/seo";

type Props = {
  children: ReactNode;
  params: Promise<{ locale: string }>;
};

const TITLE = "Videos on Demand – Watch Creative Videos & Tutorials";
const DESCRIPTION =
  "Watch free and premium on-demand videos from Rwanda's creatives: tutorials, performances, behind-the-scenes and more on Murika Live.";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;

  return buildPageMetadata({
    locale,
    path: "/browse/videos",
    title: TITLE,
    description: DESCRIPTION,
    keywords: [
      "Murika Live videos",
      "Rwanda videos on demand",
      "Rwandan creatives",
      "creative tutorials Rwanda",
      "watch videos Rwanda",
    ],
  });
}

export default async function BrowseVideosLayout({ children, params }: Props) {
  const { locale } = await params;

  return (
    <>
      <JsonLd
        data={staticPageJsonLd({
          locale,
          path: "/browse/videos",
          name: TITLE,
          description: DESCRIPTION,
        })}
      />
      {children}
    </>
  );
}
