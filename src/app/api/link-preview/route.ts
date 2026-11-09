import { NextRequest, NextResponse } from 'next/server';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';

export const runtime = 'nodejs';

// Simple in-memory cache for the server process lifetime
const serverCache = new Map<string, { data: LinkPreviewData; cachedAt: number }>();
const CACHE_TTL_MS = 1000 * 60 * 60; // 1 hour
const MAX_CACHE_ENTRIES = 500;
const MAX_REDIRECTS = 3;

export interface LinkPreviewData {
  url: string;
  title?: string;
  description?: string;
  image?: string;
  siteName?: string;
  favicon?: string;
}

function isPublicIpv4(address: string): boolean {
  const parts = address.split('.').map(Number);
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) {
    return false;
  }

  const [a, b, c] = parts;
  return !(
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 0 && c === 0) ||
    (a === 192 && b === 0 && c === 2) ||
    (a === 192 && b === 168) ||
    (a === 198 && (b === 18 || b === 19)) ||
    (a === 198 && b === 51 && c === 100) ||
    (a === 203 && b === 0 && c === 113) ||
    a >= 224
  );
}

function isPublicIp(address: string): boolean {
  const version = isIP(address);
  if (version === 4) return isPublicIpv4(address);
  if (version !== 6) return false;

  const normalized = address.toLowerCase().split('%')[0];
  if (normalized.startsWith('::ffff:')) {
    return isPublicIpv4(normalized.slice('::ffff:'.length));
  }

  return !(
    normalized === '::' ||
    normalized === '::1' ||
    normalized.startsWith('fc') ||
    normalized.startsWith('fd') ||
    normalized.startsWith('fe8') ||
    normalized.startsWith('fe9') ||
    normalized.startsWith('fea') ||
    normalized.startsWith('feb') ||
    normalized.startsWith('2001:db8:')
  );
}

async function assertPublicHttpUrl(input: string): Promise<URL> {
  const parsed = new URL(input);
  if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('Unsupported protocol');
  if (parsed.username || parsed.password) throw new Error('Credentials are not allowed in URLs');
  if (parsed.port && !['80', '443'].includes(parsed.port)) throw new Error('Unsupported port');

  const hostname = parsed.hostname.replace(/^\[|\]$/g, '');
  if (!hostname || hostname.toLowerCase() === 'localhost' || hostname.endsWith('.localhost')) {
    throw new Error('Local addresses are not allowed');
  }

  if (isIP(hostname)) {
    if (!isPublicIp(hostname)) throw new Error('Private addresses are not allowed');
    return parsed;
  }

  const addresses = await lookup(hostname, { all: true, verbatim: true });
  if (!addresses.length || addresses.some(({ address }) => !isPublicIp(address))) {
    throw new Error('Private addresses are not allowed');
  }

  return parsed;
}

async function fetchPublicUrl(input: string): Promise<Response> {
  let current = await assertPublicHttpUrl(input);

  for (let redirectCount = 0; redirectCount <= MAX_REDIRECTS; redirectCount += 1) {
    const response = await fetch(current, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; MurikaLinkPreview/1.0)',
        Accept: 'text/html,application/xhtml+xml',
        'Accept-Language': 'en-US,en;q=0.5',
      },
      redirect: 'manual',
      signal: AbortSignal.timeout(8000),
    });

    if (![301, 302, 303, 307, 308].includes(response.status)) return response;
    const location = response.headers.get('location');
    if (!location || redirectCount === MAX_REDIRECTS) throw new Error('Too many redirects');
    current = await assertPublicHttpUrl(new URL(location, current).href);
  }

  throw new Error('Too many redirects');
}

function extractYouTubeVideoId(url: string): string | null {
  try {
    const urlObj = new URL(url);
    // Handle youtube.com/watch?v=ID
    if (urlObj.hostname.includes('youtube.com')) {
      return urlObj.searchParams.get('v');
    }
    // Handle youtu.be/ID
    if (urlObj.hostname.includes('youtu.be')) {
      return urlObj.pathname.slice(1);
    }
  } catch {}
  return null;
}

async function fetchOgMetadata(url: string): Promise<LinkPreviewData> {
  const hostname = new URL(url).hostname.replace('www.', '');
  const favicon = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(url)}&sz=64`;

  // Special handling for YouTube
  const youtubeVideoId = extractYouTubeVideoId(url);
  if (youtubeVideoId) {
    return {
      url,
      title: 'YouTube Video',
      siteName: 'YouTube',
      image: `https://img.youtube.com/vi/${youtubeVideoId}/maxresdefault.jpg`,
      favicon,
    };
  }

  const response = await fetchPublicUrl(url);

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  // Stream just enough of the body to parse <head>
  const reader = response.body?.getReader();
  if (!reader) throw new Error('No response body');

  let html = '';
  const decoder = new TextDecoder();
  let done = false;

  while (!done) {
    const { value, done: streamDone } = await reader.read();
    done = streamDone;
    if (value) {
      html += decoder.decode(value, { stream: !done });
      // Stop reading once we've passed </head> — no need for the full page
      if (html.includes('</head>') || html.length > 200_000) {
        reader.cancel();
        break;
      }
    }
  }

  // --- Parse OG / meta tags ---
  const extract = (patterns: RegExp[]): string | undefined => {
    for (const pattern of patterns) {
      const match = html.match(pattern);
      if (match?.[1]) return decodeHtmlEntities(match[1].trim());
    }
    return undefined;
  };

  const title = extract([
    /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:title["']/i,
    /<meta[^>]+name=["']twitter:title["'][^>]+content=["']([^"']+)["']/i,
    /<title[^>]*>([^<]+)<\/title>/i,
  ]);

  const description = extract([
    /<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:description["']/i,
    /<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']description["']/i,
  ]);

  const rawImage = extract([
    /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i,
    /<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']twitter:image["']/i,
  ]);

  const siteName = extract([
    /<meta[^>]+property=["']og:site_name["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:site_name["']/i,
  ]) || hostname;

  // Resolve relative image URLs
  let image: string | undefined;
  if (rawImage) {
    try {
      image = new URL(rawImage, url).href;
    } catch {
      image = rawImage;
    }
  }

  return { url, title, description, image, siteName, favicon };
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)));
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const url = searchParams.get('url');

  if (!url) {
    return NextResponse.json(
      { error: 'Missing or invalid url parameter' },
      { status: 400 }
    );
  }

  let safeUrl: URL;
  try {
    safeUrl = await assertPublicHttpUrl(url);
  } catch {
    return NextResponse.json(
      { error: 'Missing, invalid, or non-public url parameter' },
      { status: 400 }
    );
  }

  const cacheKey = safeUrl.href;

  // Check server-side cache
  const cached = serverCache.get(cacheKey);
  if (cached && Date.now() - cached.cachedAt < CACHE_TTL_MS) {
    return NextResponse.json(cached.data, {
      headers: {
        'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
        'X-Cache': 'HIT',
      },
    });
  }

  try {
    const data = await fetchOgMetadata(cacheKey);
    if (serverCache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = serverCache.keys().next().value;
      if (oldestKey) serverCache.delete(oldestKey);
    }
    serverCache.set(cacheKey, { data, cachedAt: Date.now() });

    return NextResponse.json(data, {
      headers: {
        'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
        'X-Cache': 'MISS',
      },
    });
  } catch (err: any) {
    // Return a minimal fallback — never a hard error to the client
    const hostname = (() => {
      try { return safeUrl.hostname.replace('www.', ''); }
      catch { return cacheKey; }
    })();

    const fallback: LinkPreviewData = {
      url: cacheKey,
      siteName: hostname,
      favicon: `https://www.google.com/s2/favicons?domain=${encodeURIComponent(cacheKey)}&sz=64`,
    };

    return NextResponse.json(fallback, {
      status: 200, // Always 200 — client just gets a favicon-only card
      headers: { 'Cache-Control': 'public, max-age=300' },
    });
  }
}
