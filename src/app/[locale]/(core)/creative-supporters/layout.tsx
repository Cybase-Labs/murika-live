import type { Metadata } from "next";
import React from "react";
import { JsonLd } from "@/components/seo/JsonLd";
import { staticPageJsonLd } from "@/lib/event-seo";
import { buildPageMetadata } from "@/lib/seo";

type Props = {
  params: Promise<{ locale: string }>;
  children: React.ReactNode;
};

const TITLE = "Creative Supporters in Rwanda – Legal & Industry Experts";
const DESCRIPTION =
  "Connect with trusted creative supporters in Rwanda including lawyers, agencies, studios and industry professionals on Murika Live.";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;

  return buildPageMetadata({
    locale,
    path: "/creative-supporters",
    title: TITLE,
    description: DESCRIPTION,
    keywords: [
      "creative supporters Rwanda",
      "creative agencies Rwanda",
      "Rwanda creative industry",
      "Murika Live",
    ],
  });
}

export default async function CreativeSupportersLayout({ children, params }: Props) {
  const { locale } = await params;

  return (
    <>
      <JsonLd
        data={staticPageJsonLd({
          locale,
          path: "/creative-supporters",
          name: TITLE,
          description: DESCRIPTION,
        })}
      />
      {children}
    </>
  );
}
