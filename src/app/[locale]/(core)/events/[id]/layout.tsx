import type { Metadata } from "next";
import { ReactNode } from "react";
import { JsonLd } from "@/components/seo/JsonLd";
import { getEventById } from "@/lib/server-api";
import {
  buildEventMetadata,
  eventJsonLd,
  unwrapApiData,
} from "@/lib/event-seo";

type Props = {
  params: Promise<{ id: string; locale: string }>;
  children: ReactNode;
};

export const dynamic = "force-dynamic";
export const dynamicParams = true;

async function getEvent(id: string) {
  const response = await getEventById(id);
  return unwrapApiData(response);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id, locale } = await params;
  const event = await getEvent(id);

  return buildEventMetadata({
    event,
    locale,
    path: `/events/${id}`,
  });
}

export default async function EventIdLayout({ children, params }: Props) {
  const { id, locale } = await params;
  const event = await getEvent(id);

  return (
    <>
      {event ? (
        <JsonLd
          data={eventJsonLd({
            event,
            locale,
            path: `/events/${id}`,
          })}
        />
      ) : null}
      {children}
    </>
  );
}
