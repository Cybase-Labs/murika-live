import type { Metadata } from "next";
import { ReactNode } from 'react';
import { getEventById } from '@/lib/server-api';

type Props = {
  params: Promise<{ id: string; locale: string }>;
  children: ReactNode;
};

// Force dynamic rendering - don't pre-render at build time
// This prevents Next.js from trying to generate static pages for all possible event IDs
export const dynamic = 'force-dynamic';
export const dynamicParams = true;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id, locale } = await params;
  const eventResponse = await getEventById(id);

  if (!eventResponse?.data) {
    return {
      title: "Event Not Found | Murika",
      description: "The event you're looking for doesn't exist.",
    };
  }

  const event = eventResponse.data;
  const title = event.title || "Event";
  const description = event.description 
    ? event.description.slice(0, 155).replace(/\n/g, " ")
    : `Join ${title} - A creative event in Rwanda. Discover more events on Murika.`;
  const location = event.location || event.venue || "Rwanda";
  const eventDate = event.startAt 
    ? new Date(event.startAt).toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      })
    : "";

  const url = `https://murika.live/${locale}/events/${id}`;
  
  // Use event image if available, otherwise fallback
  let image = "https://murika.live/images/fc385047272e93c3.png";
  if (event.coverFileUrl) {
    image = event.coverFileUrl.startsWith('http') 
      ? event.coverFileUrl 
      : `https://murika.live${event.coverFileUrl}`;
  } else if (event.coverFileId) {
    // Could construct stream URL if needed
    image = `https://murika.live/api/v1/files/stream/id/${event.coverFileId}`;
  }

  const metaTitle = eventDate 
    ? `${title} - ${eventDate} | ${location} | Murika`
    : `${title} | ${location} | Murika`;

  return {
    title: metaTitle,
    description,
    alternates: { canonical: url },
    robots: { index: true, follow: true },
    openGraph: {
      title: metaTitle,
      description,
      url,
      siteName: "Murika",
      type: "website",
      images: [{ 
        url: image, 
        width: 1200, 
        height: 630, 
        alt: title 
      }],
    },
    twitter: {
      card: "summary_large_image",
      title: metaTitle,
      description,
      images: [image],
    },
  };
}

export default function EventIdLayout({ children }: Props) {
  return <>{children}</>;
}
