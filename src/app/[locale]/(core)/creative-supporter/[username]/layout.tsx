import type { Metadata } from "next";
import { getPublicProfileByUsername } from "@/lib/server-api";

type Props = {
  params: Promise<{ username: string; locale: string }>;
  children: React.ReactNode;
};

// Force dynamic rendering - don't pre-render at build time
// This prevents Next.js from trying to generate static pages for all possible usernames
export const dynamic = 'force-dynamic';
export const dynamicParams = true;

async function getCreative(username: string) {
  const response = await getPublicProfileByUsername(username);
  return response?.data || null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username, locale } = await params;
  const creative = await getCreative(username);

  const name = creative?.stage_name || creative?.official_name || "Creative";
  const role = creative?.title || 
    (creative?.professional_categories?.[0]?.category_name || 
     creative?.professional_categories?.[0]?.category?.category_name) || 
    "Creative Professional";
  const location = creative?.location || "Rwanda";
  const bio = creative?.short_bio || creative?.bio || "";
  
  const title = `${name} – ${role} in ${location} | Murika`;
  
  const description =
    bio.slice(0, 155) ||
    `Hire ${name}, a ${role} in ${location}. View portfolio and connect on Murika.`;

  const url = `https://murika.live/${locale}/creative/${username}`;
  
  // Use profile image if available, otherwise fallback to default
  const image = creative?.profile_image_url 
    ? creative.profile_image_url.startsWith('http') 
      ? creative.profile_image_url 
      : `https://murika.live${creative.profile_image_url}`
    : "https://murika.live/images/fc385047272e93c3.png";

  return {
    title,
    description,
    alternates: { canonical: url },
    robots: { index: true, follow: true },
    openGraph: {
      title,
      description,
      url,
      siteName: "Murika",
      type: "profile",
      images: [{ 
        url: image, 
        width: 1200, 
        height: 630, 
        alt: `${name} on Murika` 
      }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

export default function PublicProfileLayout({ children }: Props) {
  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">{children}</div>
    </div>
  );
}
