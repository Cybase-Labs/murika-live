"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { getCurrentUser } from "@/lib/dashboard/auth";
import { getCurrentUserProfile } from "@/services/profile";
import { listVodVideos, type VodVideo } from "@/services/vod";

function extractVideos(response: any): VodVideo[] {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.data)) return response.data.data;
  return [];
}

/**
 * Loads on-demand videos owned by the signed-in account.
 * Owner matching uses the authenticated user id from /profiles/me (user_id)
 * and the locally stored session user id, never the profile record id.
 */
export function useMyVodVideos() {
  const [storedUserId, setStoredUserId] = useState<string | null>(null);

  useEffect(() => {
    setStoredUserId(getCurrentUser()?.id ?? null);
  }, []);

  const profileQuery = useQuery({
    queryKey: ["currentUserProfile"],
    queryFn: async () => {
      const response = await getCurrentUserProfile();
      return response.data;
    },
    retry: false,
    staleTime: 60_000,
  });

  const videosQuery = useQuery({
    queryKey: ["vod-videos", "mine"],
    queryFn: () => listVodVideos({ page: 1, limit: 100 }) as Promise<any>,
    staleTime: 30_000,
  });

  const ownerIds = useMemo(() => {
    const profile: any = profileQuery.data;
    const ids = [
      profile?.user_id,
      profile?.userId,
      profile?.user?.id,
      storedUserId,
    ].filter(
      (value): value is string =>
        typeof value === "string" && value.length > 0,
    );

    return Array.from(new Set(ids));
  }, [profileQuery.data, storedUserId]);

  const allVideos = useMemo(
    () => extractVideos(videosQuery.data),
    [videosQuery.data],
  );

  const videos = useMemo(() => {
    if (ownerIds.length === 0) return [];

    return allVideos.filter(
      (video) =>
        typeof video.userId === "string" &&
        ownerIds.includes(video.userId),
    );
  }, [allVideos, ownerIds]);

  const identityResolved = profileQuery.isFetched || storedUserId !== null;

  return {
    profile: profileQuery.data,
    videos,
    isLoading: videosQuery.isPending || !identityResolved,
    isFetching: videosQuery.isFetching || profileQuery.isFetching,
    error: videosQuery.error,
    refetch: () => {
      void videosQuery.refetch();
      void profileQuery.refetch();
    },
  };
}
