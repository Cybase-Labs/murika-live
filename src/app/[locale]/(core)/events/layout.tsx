import type { Metadata } from "next";
import React from "react";
import { JsonLd } from "@/components/seo/JsonLd";
import { staticPageJsonLd } from "@/lib/event-seo";
import { buildPageMetadata } from "@/lib/seo";

type Props = {
  params: Promise<{ locale: string }>;
  children: React.ReactNode;
};

const TITLE = "Events & Workshops in Rwanda – Creative Industry Events";
const DESCRIPTION =
  "Discover and attend creative events, workshops, livestreams and networking opportunities in Rwanda. Connect with the creative community on Murika Live.";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;

  return buildPageMetadata({
    locale,
    path: "/events",
    title: TITLE,
    description: DESCRIPTION,
    keywords: [
      "Rwanda events",
      "creative events Rwanda",
      "workshops Rwanda",
      "Murika Live events",
      "Kigali events",
    ],
  });
}

export default async function EventsLayout({ children, params }: Props) {
  const { locale } = await params;

  return (
    <>
      <JsonLd
        data={staticPageJsonLd({
          locale,
          path: "/events",
          name: TITLE,
          description: DESCRIPTION,
        })}
      />
      {children}
    </>
  );
}
