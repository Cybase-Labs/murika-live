import axios from "axios";
import { API_BASE_URL } from "@/config/api";

const api = axios.create({
  baseURL: `${API_BASE_URL.replace(/\/+$/, "")}/v1`,
  timeout: 8000,
  headers: { accept: "application/json" },
});

export type SitemapEntryData = {
  id: string;
  lastModified?: string;
};

export type SitemapProfileData = {
  username: string;
  lastModified?: string;
  routeBase: "creative" | "creative-supporter" | "client";
};

const MAX_PAGES = 30;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchPageWithRetry(
  url: string,
  params: Record<string, unknown>,
  serialize?: (params: Record<string, unknown>) => string,
) {
  let lastError: unknown;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await api.get(url, {
        params,
        ...(serialize ? { paramsSerializer: { serialize } } : {}),
      });
    } catch (error) {
      lastError = error;
      const status = (error as any)?.response?.status;
      const retryable = !status || status === 429 || status >= 500;
      if (!retryable || attempt === 2) break;
      await sleep(400 * (attempt + 1));
    }
  }

  throw lastError;
}

async function fetchPaginated<T>(
  url: string,
  params: Record<string, unknown>,
  mapItems: (payload: any) => any[] | undefined,
  serialize?: (params: Record<string, unknown>) => string,
): Promise<any[]> {
  const results: any[] = [];

  for (let page = 1; page <= MAX_PAGES; page += 1) {
    let response;
    try {
      response = await fetchPageWithRetry(
        url,
        { ...params, page, limit: 100 },
        serialize,
      );
    } catch {
      break;
    }

    const payload = response.data;
    const batch = mapItems(payload) || [];

    if (batch.length === 0) break;

    results.push(...batch);

    const hasNextPage = Boolean(payload?.hasNextPage);
    const totalPages = Number(payload?.totalPages || 0);

    if (!hasNextPage && (!totalPages || page >= totalPages)) {
      break;
    }
  }

  return results;
}

function readDate(...values: unknown[]): string | undefined {
  for (const value of values) {
    if (!value) continue;
    const date = new Date(String(value));
    if (!Number.isNaN(date.getTime())) return date.toISOString();
  }
  return undefined;
}

export async function getPublicEventsForSitemap(): Promise<SitemapEntryData[]> {
  try {
    const rows = await fetchPaginated(
      "/events",
      { statuses: "PUBLISHED", visibilities: "PUBLIC" },
      (payload) => payload?.data || payload?.events,
    );

    const seen = new Set<string>();
    const entries: SitemapEntryData[] = [];

    for (const row of rows) {
      if (!row?.id || seen.has(row.id)) continue;
      if (row.visibility && row.visibility !== "PUBLIC") continue;
      if (row.status && row.status !== "PUBLISHED") continue;
      seen.add(row.id);
      entries.push({
        id: row.id,
        lastModified: readDate(
          row.publishedAt,
          row.updatedAt,
          row.updated_at,
          row.startAt,
          row.createdAt,
        ),
      });
    }

    return entries;
  } catch {
    return [];
  }
}

export async function getPublicVideosForSitemap(): Promise<SitemapEntryData[]> {
  try {
    const rows = await fetchPaginated(
      "/events/videos/all",
      {},
      (payload) => payload?.data,
    );

    const seen = new Set<string>();
    const entries: SitemapEntryData[] = [];

    for (const row of rows) {
      if (!row?.id || seen.has(row.id)) continue;
      if (row.visibility && row.visibility !== "public") continue;
      seen.add(row.id);
      entries.push({
        id: row.id,
        lastModified: readDate(row.updatedAt, row.createdAt),
      });
    }

    return entries;
  } catch {
    return [];
  }
}

function serializeRepeated(key: string, value: unknown) {
  if (Array.isArray(value)) {
    return value
      .map((item) => `${encodeURIComponent(key)}=${encodeURIComponent(String(item))}`)
      .join("&");
  }
  return `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`;
}

async function getProfilesByType(userTypes: string[]): Promise<any[]> {
  try {
    return await fetchPaginated(
      "/profiles/all",
      { user_type: userTypes.length === 1 ? userTypes[0] : userTypes },
      (payload) => payload?.data,
      userTypes.length > 1
        ? (params) =>
            Object.entries(params)
              .filter(([, value]) => value !== undefined && value !== null && value !== "")
              .map(([key, value]) => serializeRepeated(key, value))
              .join("&")
        : undefined,
    );
  } catch {
    return [];
  }
}

function mapProfilesToSitemap(
  rows: any[],
  routeBase: SitemapProfileData["routeBase"],
): SitemapProfileData[] {
  const seen = new Set<string>();
  const entries: SitemapProfileData[] = [];

  for (const row of rows) {
    const username = row?.username;
    if (!username || seen.has(username)) continue;
    if (row.is_deleted) continue;
    if (row.profile_status && row.profile_status !== "ACTIVE") continue;
    if (row.visibility && row.visibility !== "PUBLIC") continue;
    seen.add(username);
    entries.push({
      username,
      routeBase,
      lastModified: readDate(row.updated_at, row.updatedAt, row.created_at, row.createdAt),
    });
  }

  return entries;
}

export async function getPublicProfilesForSitemap(): Promise<SitemapProfileData[]> {
  const [artists, supporters, clients] = await Promise.all([
    getProfilesByType(["CREATIVE_ARTIST"]),
    getProfilesByType(["CREATIVE_SUPPORTER", "CREATIVE_SUPPORTER_COMPANY"]),
    getProfilesByType(["CLIENT"]),
  ]);

  return [
    ...mapProfilesToSitemap(artists, "creative"),
    ...mapProfilesToSitemap(supporters, "creative-supporter"),
    ...mapProfilesToSitemap(clients, "client"),
  ];
}

export async function getPublicVodDetails(videoId: string): Promise<any | null> {
  const [openResult, listResult] = await Promise.allSettled([
    api.get(`/events/videos/open/${encodeURIComponent(videoId)}`),
    fetchPaginated("/events/videos/all", {}, (payload) => payload?.data),
  ]);

  let open: any = null;
  if (openResult.status === "fulfilled") {
    const payload = openResult.value.data;
    open = payload?.data ?? payload;
    if (open?.data && typeof open.data === "object") open = open.data;
  }

  const rows = listResult.status === "fulfilled" ? listResult.value : [];
  const match = rows.find((row) => String(row?.id) === String(videoId)) || null;

  if (!open && !match) return null;

  return {
    ...(match || {}),
    ...(open || {}),
    id: String(videoId),
  };
}

export async function getPublicVodList(): Promise<any[]> {
  try {
    return await fetchPaginated("/events/videos/all", {}, (payload) => payload?.data);
  } catch {
    return [];
  }
}
