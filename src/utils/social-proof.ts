import type { SocialProofAccount, SocialPlatform } from '@/components/profile/SocialProof';
import type { SocialLink } from '@/services/profile';

const SUPPORTED_PLATFORMS: SocialPlatform[] = [
  'tiktok',
  'instagram',
  'facebook',
  'x',
  'linkedin',
  'youtube',
];

export function getSocialPlatformKey(link?: SocialLink | null): string {
  if (!link) return '';
  const platform = link.platform;
  const platformText = `${typeof platform === 'string' ? platform : platform?.platform_slug || ''} ${
    typeof platform === 'string' ? '' : platform?.platform_name || ''
  }`.toLowerCase();
  const source = `${platformText} ${link.provider || ''} ${String(link.profile_url || '').toLowerCase()}`;
  if (source.includes('instagram')) return 'instagram';
  if (source.includes('youtube') || source.includes('youtu.be')) return 'youtube';
  if (source.includes('facebook')) return 'facebook';
  if (source.includes('linkedin')) return 'linkedin';
  if (source.includes('tiktok')) return 'tiktok';
  if (source.includes('twitter') || source.includes('x.com')) return 'x';
  return typeof platform === 'string'
    ? platform.toLowerCase()
    : platform?.platform_slug || platform?.platform_name?.toLowerCase() || 'social';
}

export function getSocialHandle(link: SocialLink): string {
  const storedHandle = link.handle || link.username;
  if (storedHandle) return storedHandle.startsWith('@') ? storedHandle : `@${storedHandle}`;
  try {
    const url = new URL(link.profile_url);
    const pathname = decodeURIComponent(url.pathname).replace(/^\/+|\/+$/g, '');
    const lastSegment = pathname.split('/').filter(Boolean).pop();
    return lastSegment
      ? lastSegment.startsWith('@')
        ? lastSegment
        : `@${lastSegment}`
      : url.hostname.replace(/^www\./, '');
  } catch {
    return link.profile_url;
  }
}

export function toSocialProofAccounts(links: SocialLink[]): SocialProofAccount[] {
  return links.flatMap((link) => {
    const platform = getSocialPlatformKey(link);
    if (!SUPPORTED_PLATFORMS.includes(platform as SocialPlatform)) return [];
    return [
      {
        platform: platform as SocialPlatform,
        handle: getSocialHandle(link),
        url: link.profile_url,
        followers: link.follower_count,
        verified: link.is_verified === true,
      },
    ];
  });
}

export function formatFollowerCount(locale: string, count?: number): string {
  if (!count) return '0';
  return new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(
    count,
  );
}

type SocialTrust = {
  has_verified_social_presence?: boolean;
  verified_platforms?: string[];
  follower_count?: number;
};

export function getVerifiedSocialSummary(links: SocialLink[], socialTrust?: SocialTrust | null) {
  const verifiedLinks = links.filter(
    (link) => Boolean(link?.is_verified || Number(link?.follower_count || 0) > 0),
  );
  const linkedAudience = verifiedLinks.reduce(
    (total, link) => total + Number(link?.follower_count || 0),
    0,
  );
  return {
    verifiedLinks,
    totalAudience: Number(socialTrust?.follower_count || linkedAudience || 0),
    channelCount: Math.max(
      Array.isArray(socialTrust?.verified_platforms) ? socialTrust.verified_platforms.length : 0,
      verifiedLinks.length,
    ),
    hasVerifiedPresence: Boolean(
      socialTrust?.has_verified_social_presence ||
        verifiedLinks.some((link) => link?.is_verified === true),
    ),
  };
}
