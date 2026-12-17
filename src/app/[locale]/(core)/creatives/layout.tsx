import type { Metadata } from "next";
import React from "react";
import { JsonLd } from "@/components/seo/JsonLd";
import { staticPageJsonLd } from "@/lib/event-seo";
import { buildPageMetadata } from "@/lib/seo";

type Props = {
  params: Promise<{ locale: string }>;
  children: React.ReactNode;
};

const TITLE = "Find Creatives in Rwanda – Designers, Photographers & More";
const DESCRIPTION =
  "Browse verified creatives in Rwanda. Hire graphic designers, videographers, musicians and photographers through Murika Live.";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;

  return buildPageMetadata({
    locale,
    path: "/creatives",
    title: TITLE,
    description: DESCRIPTION,
    keywords: [
      "Rwanda creatives",
      "hire creatives Rwanda",
      "Rwandan designers",
      "Rwandan artists",
      "Murika Live",
    ],
  });
}

export default async function CreativesLayout({ children, params }: Props) {
  const { locale } = await params;

  return (
    <>
      <JsonLd
        data={staticPageJsonLd({
          locale,
          path: "/creatives",
          name: TITLE,
          description: DESCRIPTION,
        })}
      />
      {children}
    </>
  );
}
