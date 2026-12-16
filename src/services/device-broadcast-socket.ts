import { API_BASE_URL } from '@/config/api';

export function getDeviceBroadcastSocketUrl() {
  const explicitUrl = process.env.NEXT_PUBLIC_DEVICE_BROADCAST_SOCKET_URL;

  if (explicitUrl) {
    return explicitUrl;
  }

  const apiUrl = (process.env.NEXT_PUBLIC_API_URL || API_BASE_URL).replace(/\/+$/, '');
  const baseUrl = apiUrl.replace(/\/(?:api\/)?v1\/?$/, '').replace(/\/api\/?$/, '');

  return `${baseUrl}/device-broadcast`;
}
