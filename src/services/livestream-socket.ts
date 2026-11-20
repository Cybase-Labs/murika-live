import { API_BASE_URL } from '@/config/api';

export type LivestreamStatusUpdate = {
  streamId: string;
  muxLiveStreamId: string;
  eventId?: string | null;
  status: string;
  appStatus: 'scheduled' | 'live' | 'ended';
  updatedAt: string;
};

export function getLivestreamSocketUrl() {
  const explicitUrl = process.env.NEXT_PUBLIC_LIVESTREAM_SOCKET_URL;

  if (explicitUrl) {
    return explicitUrl;
  }

  const apiUrl = (process.env.NEXT_PUBLIC_API_URL || API_BASE_URL).replace(/\/+$/, '');
  const baseUrl = apiUrl.replace(/\/(?:api\/)?v1\/?$/, '').replace(/\/api\/?$/, '');

  return `${baseUrl}/events-livestream`;
}
