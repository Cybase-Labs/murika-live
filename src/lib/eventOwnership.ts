import { getAuthToken, getProfileData } from "@/services/auth";

type EventOwnerFields = {
  organiserUserId?: string | null;
  creative_profile_id?: string | null;
  creativeProfileId?: string | null;
  ownerId?: string | null;
  userId?: string | null;
  speakers?: Array<{ profileUserId?: string | null } | null> | null;
};

function getAuthUserHint(): string {
  const token = getAuthToken();
  if (!token) return "";

  try {
    const [, rawPayload] = token.split(".");
    if (!rawPayload) return "";

    const normalized = rawPayload.replace(/-/g, "+").replace(/_/g, "/");
    const json = JSON.parse(atob(normalized));

    return String(json?.sub || json?.userId || json?.user_id || json?.id || json?.uid || "");
  } catch {
    return "";
  }
}

export function getViewerIdentityIds(): string[] {
  const ids = new Set<string>();
  const authHint = getAuthUserHint();

  if (authHint) ids.add(authHint.toLowerCase());

  try {
    const profile = getProfileData?.();

    for (const candidate of [
      profile?.user_id,
      profile?.userId,
      profile?.id,
      profile?.creative_profile_id,
      profile?.creativeProfileId,
      profile?.profile?.user_id,
    ]) {
      if (typeof candidate === "string" && candidate) ids.add(candidate.toLowerCase());
    }
  } catch {
    // Ignore malformed cached profile data.
  }

  return Array.from(ids);
}

export function isViewerEventOwner(event?: EventOwnerFields | null): boolean {
  if (!event) return false;

  const viewerIds = getViewerIdentityIds();
  if (!viewerIds.length) return false;

  const ownerIds = [
    event.organiserUserId,
    event.creative_profile_id,
    event.creativeProfileId,
    event.ownerId,
    event.userId,
    ...(event.speakers || []).map((speaker) => speaker?.profileUserId),
  ]
    .filter((value): value is string => typeof value === "string" && value.length > 0)
    .map((value) => value.toLowerCase());

  return ownerIds.some((ownerId) => viewerIds.includes(ownerId));
}
