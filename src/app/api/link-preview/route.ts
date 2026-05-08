import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

// Simple in-memory cache for the server process lifetime
const serverCache = new Map<string, { data: LinkPreviewData; cachedAt: number }>();
const CACHE_TTL_MS = 1000 * 60 * 60; // 1 hour

export interface LinkPreviewData {
  url: string;
  title?: string;
  description?: string;
  image?: string;
  siteName?: string;
  favicon?: string;
}

function isValidUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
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

  const response = await fetch(url, {
    headers: {
      // Mimic a real browser so sites don't block us
      'User-Agent':
        'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.5',
    },
    // Only fetch the first 200KB — enough for <head> tags
    signal: AbortSignal.timeout(8000),
  });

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

  if (!url || !isValidUrl(url)) {
    return NextResponse.json(
      { error: 'Missing or invalid url parameter' },
      { status: 400 }
    );
  }

  // Check server-side cache
  const cached = serverCache.get(url);
  if (cached && Date.now() - cached.cachedAt < CACHE_TTL_MS) {
    return NextResponse.json(cached.data, {
      headers: {
        'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
        'X-Cache': 'HIT',
      },
    });
  }

  try {
    const data = await fetchOgMetadata(url);
    serverCache.set(url, { data, cachedAt: Date.now() });

    return NextResponse.json(data, {
      headers: {
        'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
        'X-Cache': 'MISS',
      },
    });
  } catch (err: any) {
    // Return a minimal fallback — never a hard error to the client
    const hostname = (() => {
      try { return new URL(url).hostname.replace('www.', ''); }
      catch { return url; }
    })();

    const fallback: LinkPreviewData = {
      url,
      siteName: hostname,
      favicon: `https://www.google.com/s2/favicons?domain=${encodeURIComponent(url)}&sz=64`,
    };

    return NextResponse.json(fallback, {
      status: 200, // Always 200 — client just gets a favicon-only card
      headers: { 'Cache-Control': 'public, max-age=300' },
    });
  }
}