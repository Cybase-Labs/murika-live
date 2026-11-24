export type NormalizedSocialPlatform =
  | 'INSTAGRAM'
  | 'TIKTOK'
  | 'LINKEDIN'
  | 'YOUTUBE'
  | 'FACEBOOK'
  | 'X'
  | 'UNKNOWN';

export type SocialPostType =
  | 'REEL'
  | 'SHORT'
  | 'VIDEO'
  | 'IMAGE'
  | 'CAROUSEL'
  | 'TEXT'
  | 'ARTICLE'
  | 'UNKNOWN';

export interface SocialPostAuthor {
  username?: string;
  displayName?: string;
  avatarUrl?: string;
  profileUrl?: string;
}

export interface SocialPostMetrics {
  views?: number;
  likes?: number;
  comments?: number;
  shares?: number;
}

export interface SocialPostMedia {
  type: 'IMAGE' | 'VIDEO';
  url?: string;
  thumbnailUrl?: string;
  width?: number;
  height?: number;
  durationSeconds?: number;
}

export type SocialEmbedMethod = 'OEMBED' | 'IFRAME' | 'PLATFORM_SCRIPT' | 'CUSTOM' | 'NONE' | 'MURIKA_PREVIEW';

export interface SocialPost {
  id: string;
  platform: NormalizedSocialPlatform;
  platformPostId?: string;
  type: SocialPostType;
  url?: string;
  caption?: string;
  thumbnailUrl?: string;
  media: SocialPostMedia[];
  author: SocialPostAuthor;
  metrics: SocialPostMetrics;
  publishedAt?: string;
  embed?: {
    supported?: boolean;
    method?: SocialEmbedMethod;
    embedUrl?: string;
    html?: string;
  };
  source: {
    kind: 'CRAWLER' | 'CONNECTED_ACCOUNT' | 'PROFILE' | 'UNKNOWN';
    crawledAt?: string;
    extractedAt?: string;
  };
}
