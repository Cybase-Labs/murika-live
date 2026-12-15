type LivestreamStatusSource = {
  status?: string | null;
  appStatus?: string | null;
};

function normalize(value?: string | null) {
  return String(value || '').trim().toLowerCase();
}

/**
 * appStatus is the backend-reconciled application status (kept in sync with
 * Mux every minute); fall back to the raw Mux status only when it is absent.
 */
export function isLivestreamLive(stream?: LivestreamStatusSource | null): boolean {
  if (!stream) return false;

  const appStatus = normalize(stream.appStatus);
  if (appStatus) return appStatus === 'live';

  return normalize(stream.status) === 'active';
}

export function isLivestreamEnded(stream?: LivestreamStatusSource | null): boolean {
  if (!stream) return false;

  const appStatus = normalize(stream.appStatus);
  if (appStatus) return appStatus === 'ended';

  return normalize(stream.status) === 'idle';
}
