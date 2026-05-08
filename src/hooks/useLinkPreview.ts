import { useState, useEffect, useRef } from 'react';

export interface LinkPreviewData {
  url: string;
  title?: string;
  description?: string;
  image?: string;
  siteName?: string;
  favicon?: string;
}

// Client-side cache — survives re-renders and component remounts
const clientCache = new Map<string, LinkPreviewData | null>();

export function useLinkPreview(url: string | null | undefined) {
  const [data, setData] = useState<LinkPreviewData | null>(() =>
    url ? (clientCache.get(url) ?? null) : null
  );
  const [isLoading, setIsLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!url || !url.startsWith('http')) {
      setData(null);
      setIsLoading(false);
      return;
    }

    // Serve from cache immediately — no loading flash
    if (clientCache.has(url)) {
      setData(clientCache.get(url) ?? null);
      setIsLoading(false);
      return;
    }

    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsLoading(true);

    fetch(`/api/link-preview?url=${encodeURIComponent(url)}`, {
      signal: controller.signal,
    })
      .then((res) => res.json())
      .then((json: LinkPreviewData) => {
        clientCache.set(url, json);
        setData(json);
        setIsLoading(false);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        clientCache.set(url, null);
        setData(null);
        setIsLoading(false);
      });

    return () => controller.abort();
  }, [url]);

  return { data, isLoading };
}