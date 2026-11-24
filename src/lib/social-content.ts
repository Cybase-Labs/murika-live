import type { SocialCrawlResult } from '@/services/social-crawler';
import type { SocialPost as PersistedSocialPost } from '@/services/social';
import type {
  NormalizedSocialPlatform,
  SocialEmbedMethod,
  SocialPost,
  SocialPostType,
} from '@/types/social-content';

type LooseRecord = Record<string, unknown>;

const PLATFORM_HOSTS: Partial<Record<NormalizedSocialPlatform, string[]>> = {
  INSTAGRAM: ['instagram.com', 'www.instagram.com'],
  TIKTOK: ['tiktok.com', 'www.tiktok.com', 'm.tiktok.com'],
  LINKEDIN: ['linkedin.com', 'www.linkedin.com'],
};

function optionalString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function optionalNumber(value: unknown): number | undefined {
  const number = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(number) && number >= 0 ? number : undefined;
}

function cleanCaption(platform: NormalizedSocialPlatform, value: unknown): string | undefined {
  const caption = optionalString(value);
  if (!caption) return undefined;
  if (platform === 'X' && /^(?:\d+[hms]|[A-Z][a-z]{2}\s+\d{1,2}|Show this thread)$/i.test(caption)) return undefined;
  if (platform === 'FACEBOOK' && /^(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec|January|February|March|April|June|July|August|September|October|November|December)\s+\d{1,2}(?:\s+at\s+.+)?)$/i.test(caption)) return undefined;
  return caption;
}

export function normalizePlatform(value: unknown, url?: string): NormalizedSocialPlatform {
  const source = `${String(value ?? '')} ${url ?? ''}`.toLowerCase();
  if (source.includes('instagram')) return 'INSTAGRAM';
  if (source.includes('tiktok')) return 'TIKTOK';
  if (source.includes('linkedin')) return 'LINKEDIN';
  if (source.includes('youtube') || source.includes('youtu.be')) return 'YOUTUBE';
  if (source.includes('facebook')) return 'FACEBOOK';
  if (source.includes('twitter') || /(^|\s)x(\.com|\s|$)/.test(source)) return 'X';
  return 'UNKNOWN';
}

export function extractTikTokVideoId(url?: string): string | undefined {
  if (!url) return undefined;
  try {
    const parsed = new URL(url);
    if (!PLATFORM_HOSTS.TIKTOK?.includes(parsed.hostname.toLowerCase())) return undefined;
    return parsed.pathname.match(/\/video\/(\d+)/)?.[1];
  } catch {
    return undefined;
  }
}

export function extractInstagramPostCode(url?: string): string | undefined {
  if (!url) return undefined;
  try {
    const parsed = new URL(url);
    if (!PLATFORM_HOSTS.INSTAGRAM?.includes(parsed.hostname.toLowerCase())) return undefined;
    return parsed.pathname.match(/^\/(?:p|reel|reels|tv)\/([A-Za-z0-9_-]+)/)?.[1];
  } catch {
    return undefined;
  }
}

export function extractLinkedInPostId(url?: string): string | undefined {
  if (!url) return undefined;
  try {
    const parsed = new URL(url);
    if (!PLATFORM_HOSTS.LINKEDIN?.includes(parsed.hostname.toLowerCase())) return undefined;
    return (
      parsed.pathname.match(/\/feed\/update\/(urn:li:(?:activity|share):\d+)/)?.[1] ??
      parsed.pathname.match(/\/posts\/[^/]*?(\d{10,})/)?.[1]
    );
  } catch {
    return undefined;
  }
}

export function isAllowedEmbedUrl(platform: NormalizedSocialPlatform, value?: string): boolean {
  if (!value || !PLATFORM_HOSTS[platform]) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' && PLATFORM_HOSTS[platform]!.includes(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

export function formatSocialMetric(value?: number): string | null {
  if (value === undefined) return null;
  return new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(value);
}

function normalizeType(platform: NormalizedSocialPlatform, value: unknown, url?: string): SocialPostType {
  const type = String(value ?? '').toUpperCase();
  if (type === 'CAROUSEL' || type === 'CAROUSEL_ALBUM') return 'CAROUSEL';
  if (type === 'ARTICLE' || type === 'LINK') return 'ARTICLE';
  if (type === 'TEXT') return 'TEXT';
  if (type === 'IMAGE') return 'IMAGE';
  if (type === 'REEL') return 'REEL';
  if (type === 'SHORT') return 'SHORT';
  if (type === 'VIDEO') return platform === 'INSTAGRAM' && /\/reels?\//.test(url ?? '') ? 'REEL' : 'VIDEO';
  return 'UNKNOWN';
}

export function normalizeCrawlerPost(
  content: NonNullable<SocialCrawlResult['recentContent']>[number],
  profile: SocialCrawlResult,
  index = 0,
): SocialPost {
  const platform = normalizePlatform(profile.platform, content.url ?? profile.profileUrl);
  const type = normalizeType(platform, content.mediaType, content.url);
  const mediaType = type === 'VIDEO' || type === 'REEL' || type === 'SHORT' ? 'VIDEO' : 'IMAGE';
  return {
    id: content.id || content.url || `${platform.toLowerCase()}-${index}`,
    platform,
    platformPostId: content.id,
    type,
    url: content.url,
    caption: content.caption,
    thumbnailUrl: content.thumbnailUrl,
    media: content.thumbnailUrl ? [{ type: mediaType, thumbnailUrl: content.thumbnailUrl }] : [],
    author: {
      username: profile.username?.replace(/^@/, ''),
      displayName: profile.displayName,
      avatarUrl: profile.avatarUrl,
      profileUrl: profile.profileUrl,
    },
    metrics: {
      views: content.viewCount,
      likes: content.likeCount,
      comments: content.commentCount,
    },
    publishedAt: content.publishedAt,
    source: { kind: 'CRAWLER', crawledAt: profile.extraction.crawledAt },
  };
}

export function normalizeCrawlerPosts(profile: SocialCrawlResult): SocialPost[] {
  return (profile.recentContent ?? []).map((content, index) => normalizeCrawlerPost(content, profile, index));
}

export function normalizePersistedPost(post: PersistedSocialPost, account?: LooseRecord): SocialPost {
  const metadata = (post.metadata ?? {}) as LooseRecord;
  const platform = normalizePlatform(post.platform, post.permalink);
  const type = normalizeType(platform, post.media_type, post.permalink);
  const mediaType = type === 'VIDEO' || type === 'REEL' || type === 'SHORT' ? 'VIDEO' : 'IMAGE';
  const mediaUrl = optionalString(post.media_url);
  const thumbnailUrl = optionalString(post.thumbnail_url) ?? optionalString(metadata.thumbnailUrl);
  const metadataMediaSources = [
    metadata.media,
    metadata.media_items,
    metadata.mediaItems,
    metadata.images,
    metadata.carousel,
    metadata.attachments,
  ];
  const metadataMedia = metadataMediaSources.flatMap(source => Array.isArray(source) ? source : []).flatMap(item => {
        if (!item || typeof item !== 'object') return [];
        const value = item as LooseRecord;
        const url = optionalString(
          value.url ??
            value.media_url ??
            value.mediaUrl ??
            value.image_url ??
            value.imageUrl ??
            value.src
        );
        const itemThumbnail = optionalString(value.thumbnailUrl ?? value.thumbnail_url);
        if (!url && !itemThumbnail) return [];
        return [{
          type: String(value.type ?? value.mediaType).toUpperCase() === 'VIDEO' ? 'VIDEO' as const : 'IMAGE' as const,
          url,
          thumbnailUrl: itemThumbnail,
          width: optionalNumber(value.width),
          height: optionalNumber(value.height),
          durationSeconds: optionalNumber(value.durationSeconds ?? value.duration_seconds),
        }];
      });
  return {
    id: post.id,
    platform,
    platformPostId: post.external_post_id,
    type,
    url: post.permalink,
    caption: cleanCaption(
      platform,
      post.caption ??
        post.title ??
        optionalString(metadata.caption) ??
        optionalString(metadata.text) ??
        optionalString(metadata.description)
    ),
    thumbnailUrl,
    media: metadataMedia.length > 0 ? metadataMedia : mediaUrl || thumbnailUrl ? [{ type: mediaType, url: mediaUrl, thumbnailUrl }] : [],
    author: {
      username: optionalString(post.author_username) ?? optionalString(account?.username),
      displayName: optionalString(post.author_name) ?? optionalString(account?.displayName),
      avatarUrl: optionalString(metadata.authorAvatarUrl) ?? optionalString(account?.avatarUrl),
      profileUrl: optionalString(account?.profileUrl),
    },
    metrics: {
      views: optionalNumber(metadata.views ?? metadata.viewCount),
      likes: optionalNumber(metadata.likes ?? metadata.likeCount),
      comments: optionalNumber(metadata.comments ?? metadata.commentCount),
      shares: optionalNumber(metadata.shares ?? metadata.shareCount),
    },
    publishedAt: post.published_at,
    embed: optionalString(metadata.embedUrl)
      ? { supported: true, method: 'IFRAME', embedUrl: optionalString(metadata.embedUrl) }
      : undefined,
    source: { kind: 'CONNECTED_ACCOUNT', extractedAt: optionalString(metadata.extractedAt) },
  };
}

export function normalizeLoosePost(raw: LooseRecord, index = 0): SocialPost {
  const url = optionalString(raw.permalink ?? raw.url ?? raw.platformUrl);
  const platform = normalizePlatform(raw.platform ?? raw.platform_name ?? raw.provider, url);
  const metadata = raw.metadata && typeof raw.metadata === 'object' ? raw.metadata as LooseRecord : {};
  const rawAuthor = raw.author && typeof raw.author === 'object' ? raw.author as LooseRecord : {};
  const rawMetrics = raw.metrics && typeof raw.metrics === 'object' ? raw.metrics as LooseRecord : {};
  const thumbnailUrl = optionalString(raw.thumbnail_url ?? raw.thumbnailUrl ?? raw.image_url ?? raw.thumbnail);
  const mediaUrl = optionalString(raw.media_url ?? raw.mediaUrl);
  const mediaSources = [
    raw.media,
    raw.media_items,
    raw.mediaItems,
    raw.images,
    raw.carousel,
    raw.attachments,
    metadata.media,
    metadata.media_items,
    metadata.mediaItems,
    metadata.images,
    metadata.carousel,
    metadata.attachments,
  ];
  const normalizedMedia = mediaSources.flatMap(source => {
    if (!Array.isArray(source)) return [];
    return source.flatMap(item => {
      const value = typeof item === 'string' ? { url: item } : item && typeof item === 'object' ? item as LooseRecord : null;
      if (!value) return [];
      const itemUrl = optionalString(value.url ?? value.media_url ?? value.mediaUrl ?? value.image_url ?? value.src);
      const itemThumbnail = optionalString(value.thumbnail_url ?? value.thumbnailUrl);
      if (!itemUrl && !itemThumbnail) return [];
      return [{
        type: /video|reel|short/i.test(String(value.type ?? value.media_type ?? value.mediaType ?? '')) ? 'VIDEO' as const : 'IMAGE' as const,
        url: itemUrl,
        thumbnailUrl: itemThumbnail,
        width: optionalNumber(value.width),
        height: optionalNumber(value.height),
        durationSeconds: optionalNumber(value.duration_seconds ?? value.durationSeconds),
      }];
    });
  }).filter((item, itemIndex, all) => {
    const key = item.url || item.thumbnailUrl;
    return key && all.findIndex(candidate => (candidate.url || candidate.thumbnailUrl) === key) === itemIndex;
  });
  const declaredType = normalizeType(platform, raw.media_type ?? raw.mediaType, url);
  const type = normalizedMedia.length > 1 ? 'CAROUSEL' : declaredType;
  return {
    id: optionalString(raw.id) ?? url ?? `social-${index}`,
    platform,
    platformPostId: optionalString(raw.external_post_id ?? raw.platformPostId),
    type,
    url,
    caption: cleanCaption(
      platform,
      raw.caption ??
        raw.title ??
        raw.description ??
        metadata.caption ??
        metadata.text ??
        metadata.description
    ),
    thumbnailUrl,
    media: normalizedMedia.length > 0
      ? normalizedMedia
      : mediaUrl || thumbnailUrl
        ? [{ type: declaredType === 'VIDEO' || declaredType === 'REEL' || declaredType === 'SHORT' ? 'VIDEO' : 'IMAGE', url: mediaUrl, thumbnailUrl }]
        : [],
    author: {
      username: optionalString(raw.author_username ?? raw.username ?? rawAuthor.username),
      displayName: optionalString(raw.author_name ?? raw.displayName ?? rawAuthor.displayName ?? rawAuthor.name),
      avatarUrl: optionalString(raw.avatar_url ?? raw.avatarUrl ?? rawAuthor.avatarUrl ?? rawAuthor.avatar_url),
      profileUrl: optionalString(raw.profileUrl ?? rawAuthor.profileUrl),
    },
    metrics: {
      views: optionalNumber(raw.view_count ?? raw.views ?? rawMetrics.views),
      likes: optionalNumber(raw.like_count ?? raw.likes_count ?? raw.likes ?? rawMetrics.likes),
      comments: optionalNumber(raw.comment_count ?? raw.comments ?? rawMetrics.comments),
      shares: optionalNumber(raw.share_count ?? raw.shares ?? rawMetrics.shares),
    },
    publishedAt: optionalString(raw.published_at ?? raw.publishedAt),
    source: {
      kind: 'PROFILE',
      crawledAt: optionalString(raw.crawledAt ?? raw.crawled_at),
      extractedAt: optionalString(raw.extractedAt ?? raw.extracted_at),
    },
  };
}

export function normalizeInstagramPost(raw: LooseRecord, index = 0): SocialPost {
  return { ...normalizeLoosePost({ ...raw, platform: 'INSTAGRAM' }, index), platform: 'INSTAGRAM' };
}

export function normalizeTikTokPost(raw: LooseRecord, index = 0): SocialPost {
  return { ...normalizeLoosePost({ ...raw, platform: 'TIKTOK' }, index), platform: 'TIKTOK' };
}

export function normalizeLinkedInPost(raw: LooseRecord, index = 0): SocialPost {
  return { ...normalizeLoosePost({ ...raw, platform: 'LINKEDIN' }, index), platform: 'LINKEDIN' };
}

export interface SocialEmbedResolution {
  supported: boolean;
  method: SocialEmbedMethod;
  embedUrl?: string;
}

export interface SocialEmbedResolver {
  resolve(post: SocialPost): Promise<SocialEmbedResolution>;
}

function fallback(): SocialEmbedResolution {
  return { supported: false, method: 'MURIKA_PREVIEW' };
}

function configuredEmbed(post: SocialPost): SocialEmbedResolution | undefined {
  if (!post.embed?.embedUrl || !isAllowedEmbedUrl(post.platform, post.embed.embedUrl)) return undefined;
  return { supported: true, method: post.embed.method ?? 'IFRAME', embedUrl: post.embed.embedUrl };
}

export const InstagramEmbedResolver: SocialEmbedResolver = {
  async resolve(post) {
    const configured = configuredEmbed(post);
    if (configured) return configured;
    if (extractInstagramPostCode(post.url)) {
      const embedUrl = `${post.url!.replace(/\?.*$/, '').replace(/\/$/, '')}/embed/captioned/`;
      return isAllowedEmbedUrl(post.platform, embedUrl)
        ? { supported: true, method: 'IFRAME', embedUrl }
        : fallback();
    }
    return fallback();
  },
};

export const TikTokEmbedResolver: SocialEmbedResolver = {
  async resolve(post) {
    const configured = configuredEmbed(post);
    if (configured) return configured;
    const id = post.platformPostId || extractTikTokVideoId(post.url);
    const embedUrl = id ? `https://www.tiktok.com/player/v1/${encodeURIComponent(id)}?autoplay=0` : undefined;
    return embedUrl && isAllowedEmbedUrl(post.platform, embedUrl)
      ? { supported: true, method: 'IFRAME', embedUrl }
      : fallback();
  },
};

export const LinkedInEmbedResolver: SocialEmbedResolver = {
  async resolve(post) {
    const configured = configuredEmbed(post);
    if (configured) return configured;
    const id = extractLinkedInPostId(post.url);
    const urn = id?.startsWith('urn:li:') ? id : id ? `urn:li:activity:${id}` : undefined;
    const embedUrl = urn ? `https://www.linkedin.com/embed/feed/update/${urn}` : undefined;
    return embedUrl && isAllowedEmbedUrl(post.platform, embedUrl)
      ? { supported: true, method: 'IFRAME', embedUrl }
      : fallback();
  },
};

const embedResolvers: Partial<Record<NormalizedSocialPlatform, SocialEmbedResolver>> = {
  INSTAGRAM: InstagramEmbedResolver,
  TIKTOK: TikTokEmbedResolver,
  LINKEDIN: LinkedInEmbedResolver,
};

export const socialEmbedResolver: SocialEmbedResolver = {
  resolve(post) {
    return (embedResolvers[post.platform] ?? { resolve: async () => fallback() }).resolve(post);
  },
};
