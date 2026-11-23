import { apiClient } from './profile';

export type SocialPlatform = 'YOUTUBE' | 'INSTAGRAM' | 'TIKTOK' | 'FACEBOOK' | 'LINKEDIN' | 'X';
export type SocialConnectionStatus = 'NOT_CONNECTED' | 'CONNECTING' | 'CONNECTED' | 'EXPIRED' | 'REVOKED' | 'ERROR';

export interface SocialAccount {
  id: string;
  platform: SocialPlatform;
  username: string | null;
  profileUrl: string;
  platformUserId: string | null;
  connectionStatus: SocialConnectionStatus;
  connectedAt: string | null;
  lastSyncedAt: string | null;
  followerCount: number | null;
  isVerified: boolean;
}

export interface SocialPost {
  id: string;
  platform: SocialPlatform;
  external_post_id: string;
  title: string | null;
  caption: string | null;
  media_type: 'IMAGE' | 'VIDEO' | 'TEXT' | 'CAROUSEL' | null;
  media_url: string | null;
  thumbnail_url: string | null;
  media_items?: Array<{
    type: 'IMAGE' | 'VIDEO';
    url?: string;
    thumbnailUrl?: string;
    width?: number;
    height?: number;
  }> | null;
  permalink: string;
  published_at: string;
  author_name?: string | null;
  author_username?: string | null;
  metadata?: Record<string, unknown> | null;
}

interface ApiResponse<T> { statusCode: number; message: string; data: T }

export async function getSocialAccounts(): Promise<SocialAccount[]> {
  return (await apiClient.get<ApiResponse<SocialAccount[]>>('/social/accounts')).data.data;
}

export async function connectSocialAccount(platform: SocialPlatform): Promise<void> {
  // Open immediately from the click gesture so browsers do not block it after
  // the authorization URL request resolves. Keeping Murika in the original tab
  // also gives the user a reliable way back if a provider delays its callback.
  const width = 560;
  const height = 720;
  const left = Math.max(0, window.screenX + (window.outerWidth - width) / 2);
  const top = Math.max(0, window.screenY + (window.outerHeight - height) / 2);
  const popup = window.open(
    'about:blank',
    `murika-social-${platform.toLowerCase()}`,
    `popup=yes,width=${width},height=${height},left=${Math.round(left)},top=${Math.round(top)}`,
  );

  try {
    const response = await apiClient.post<ApiResponse<{ authorizationUrl: string }>>(`/social/${platform}/connect`);
    const authorizationUrl = response.data.data.authorizationUrl;

    if (popup && !popup.closed) {
      popup.location.replace(authorizationUrl);
      popup.focus();
    } else {
      // Popup blockers should not make connecting impossible.
      window.location.assign(authorizationUrl);
    }
  } catch (error) {
    if (popup && !popup.closed) popup.close();
    throw error;
  }
}

export async function disconnectSocialAccount(platform: SocialPlatform): Promise<void> {
  await apiClient.delete(`/social/${platform}/disconnect`);
}

export async function syncSocialAccount(platform: SocialPlatform): Promise<void> {
  await apiClient.post(`/social/${platform}/sync`);
}

export async function getSocialPosts(): Promise<SocialPost[]> {
  return (await apiClient.get<ApiResponse<SocialPost[]>>('/social/posts')).data.data;
}

export async function getPublicSocialPosts(profileId: string): Promise<SocialPost[]> {
  const response = await apiClient.get<ApiResponse<SocialPost[]> | SocialPost[]>(
    `/social/profiles/${profileId}/posts`
  );
  const payload = response.data;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;

  const nestedPayload = payload?.data as unknown;
  if (nestedPayload && typeof nestedPayload === 'object' && !Array.isArray(nestedPayload)) {
    const posts = (nestedPayload as { posts?: unknown }).posts;
    if (Array.isArray(posts)) return posts as SocialPost[];
  }

  return [];
}
