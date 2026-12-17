import type { Metadata } from "next";
import type { ReactNode } from "react";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildVodMetadata, vodJsonLd } from "@/lib/vod-seo";
import { getPublicVodDetails } from "@/lib/server-seo-data";

type Props = {
  params: Promise<{ locale: string; videoId: string }>;
  children: ReactNode;
};

export const dynamic = "force-dynamic";
export const dynamicParams = true;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, videoId } = await params;
  const video = await getPublicVodDetails(videoId);

  return buildVodMetadata({ video, locale, videoId });
}

export default async function VodWatchLayout({ children, params }: Props) {
  const { locale, videoId } = await params;
  const video = await getPublicVodDetails(videoId);

  return (
    <>
      {video ? (
        <JsonLd data={vodJsonLd({ video, locale, videoId })} />
      ) : null}
      {children}
    </>
  );
}
