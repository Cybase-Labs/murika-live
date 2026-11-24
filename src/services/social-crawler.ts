import { apiClient } from './profile';

export type CrawlPlatform = 'INSTAGRAM' | 'TIKTOK' | 'LINKEDIN' | 'YOUTUBE' | 'FACEBOOK' | 'X';
export type CrawlStatus = 'QUEUED' | 'PROCESSING' | 'COMPLETED' | 'PARTIAL' | 'FAILED';

export interface SocialCrawlResult {
  platform: CrawlPlatform;
  platformAccountId?: string;
  username?: string;
  displayName?: string;
  profileUrl: string;
  avatarUrl?: string;
  bio?: string;
  followerCount?: number;
  followingCount?: number;
  subscriberCount?: number;
  totalLikes?: number;
  postCount?: number;
  videoCount?: number;
  recentContent?: Array<{
    id?: string;
    url?: string;
    caption?: string;
    thumbnailUrl?: string;
    mediaType?: 'VIDEO' | 'IMAGE';
    publishedAt?: string;
    viewCount?: number;
    likeCount?: number;
    commentCount?: number;
  }>;
  linkedProfiles?: Array<{ platform?: string; url: string; username?: string }>;
  extraction: {
    method: 'STRUCTURED_DATA' | 'DOM' | 'NETWORK_RESPONSE' | 'META_TAG' | 'FALLBACK';
    confidence: number;
    crawledAt: string;
    sourceUrl: string;
  };
}

export interface SocialCrawlJob {
  id?: string;
  jobId?: string;
  input?: string;
  normalizedUrl?: string;
  status: CrawlStatus;
  attempts?: number;
  errorCode?: string;
  errorMessage?: string;
  result?: SocialCrawlResult;
  createdAt?: string;
  startedAt?: string;
  completedAt?: string;
}

export async function createSocialCrawl(input: string, platform?: Exclude<CrawlPlatform, 'LINKEDIN'>) {
  const response = await apiClient.post<SocialCrawlJob>('/social-crawler/crawl', {
    input,
    ...(platform ? { platform } : {}),
  });
  return response.data;
}

export async function getSocialCrawl(jobId: string) {
  const response = await apiClient.get<SocialCrawlJob>(`/social-crawler/crawl/${encodeURIComponent(jobId)}`);
  return response.data;
}
