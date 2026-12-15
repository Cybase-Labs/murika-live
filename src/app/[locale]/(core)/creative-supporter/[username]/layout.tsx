import type { Metadata } from "next";
import { getPublicProfileByUsername } from "@/lib/server-api";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  buildProfileMetadata,
  profileJsonLd,
  unwrapProfileResponse,
} from "@/lib/profile-seo";

type Props = {
  params: Promise<{ username: string; locale: string }>;
  children: React.ReactNode;
};

export const dynamic = "force-dynamic";
export const dynamicParams = true;

async function getCreative(username: string) {
  const response = await getPublicProfileByUsername(username);
  return unwrapProfileResponse(response);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username, locale } = await params;
  const creative = await getCreative(username);

  return buildProfileMetadata({
    profile: creative,
    locale,
    username,
    routeBase: "creative-supporter",
  });
}

export default async function PublicProfileLayout({ children, params }: Props) {
  const { username, locale } = await params;
  const creative = await getCreative(username);

  return (
    <div className="min-h-screen bg-gray-100">
      {creative ? (
        <JsonLd
          data={profileJsonLd({
            profile: creative,
            locale,
            username,
            routeBase: "creative-supporter",
          })}
        />
      ) : null}
      <div className="w-full">{children}</div>
    </div>
  );
}
