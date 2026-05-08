'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { useLinkPreview } from '@/hooks/useLinkPreview';

interface LinkPreviewCardProps {
  url: string;
  title?: string;
  className?: string;
  bgColor?: string;
}

export const LinkPreviewCard: React.FC<LinkPreviewCardProps> = ({
  url,
  title,
  className = '',
  bgColor,
}) => {
  const { data, isLoading } = useLinkPreview(url);
  const [ogImageFailed, setOgImageFailed] = useState(false);

  const hostname = (() => {
    try { return new URL(url).hostname.replace('www.', ''); }
    catch { return url; }
  })();

  useEffect(() => {
    setOgImageFailed(false);
  }, [url]);

  const fallbackBackgroundMap: Record<string, string> = {
    'bg-murika-deep-purple/10': 'linear-gradient(135deg, #5f2dbd 0%, #7c4dff 100%)',
    'bg-brand-red/10': 'linear-gradient(135deg, #d81440 0%, #f43f5e 100%)',
    'bg-brand-orange/10': 'linear-gradient(135deg, #fc6013 0%, #ff8a3d 100%)',
    'bg-murika-lime/10': 'linear-gradient(135deg, #8dc63f 0%, #b6db61 100%)',
    'bg-orange-50': 'linear-gradient(135deg, #ff9f1a 0%, #fc6013 100%)',
  };

  const fallbackBackground =
    (bgColor && fallbackBackgroundMap[bgColor]) ||
    'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)';

  if (isLoading) {
    return (
      <div
        className={`absolute inset-0 overflow-hidden ${className}`}
        style={{ background: fallbackBackground }}
      >
        {/* Shimmer skeleton */}
        <div
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(90deg, rgba(255,255,255,0.08) 25%, rgba(255,255,255,0.22) 50%, rgba(255,255,255,0.08) 75%)',
            backgroundSize: '200% 100%',
            animation: 'shimmer 1.5s infinite',
          }}
        />
        <style>{`
          @keyframes shimmer {
            0% { background-position: 200% 0; }
            100% { background-position: -200% 0; }
          }
        `}</style>
        {/* Placeholder layout */}
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4">
          <div className="w-12 h-12 rounded-xl bg-white/15" />
          <div className="h-3 w-28 bg-white/20 rounded-full" />
          <div className="h-2 w-20 bg-white/15 rounded-full" />
        </div>
      </div>
    );
  }

  // Has OG image — use it as full card background
  if (data?.image && !ogImageFailed) {
    return (
      <div className={`absolute inset-0 bg-gray-900 ${className}`}>
        <Image
          src={data.image}
          alt={hostname}
          fill
          className="object-cover opacity-90"
          unoptimized
          onError={() => {
            setOgImageFailed(true);
          }}
        />
        {/* Bottom metadata bar */}
        <div className="absolute bottom-0 left-0 right-0 px-3 py-2.5 bg-gradient-to-t from-black/80 via-black/40 to-transparent flex items-center gap-2">
          {data.favicon && (
            <Image
              src={data.favicon}
              alt=""
              width={14}
              height={14}
              className="rounded-sm flex-shrink-0 opacity-90"
              unoptimized
            />
          )}
          <span className="text-white/80 text-[11px] font-medium truncate">
            {data.siteName}
          </span>
        </div>
        {/* Top-right external icon */}
        <div className="absolute top-2.5 right-2.5">
          <svg className="w-4 h-4 text-white/50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
          </svg>
        </div>
      </div>
    );
  }

  // No OG image — styled fallback with favicon + domain
  const faviconSrc =
    data?.favicon ||
    `https://www.google.com/s2/favicons?domain=${encodeURIComponent(url)}&sz=64`;

  return (
    <div
      className={`absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 ${className}`}
      style={{
        background: fallbackBackground,
      }}
    >
      {/* Favicon box */}
      <div className="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/10 flex items-center justify-center overflow-hidden">
        <Image
          src={faviconSrc}
          alt={hostname}
          width={32}
          height={32}
          unoptimized
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = 'none';
          }}
        />
      </div>

      {/* Title + domain */}
      <div className="text-center max-w-[80%]">
        <p className="text-white/40 text-[11px] mt-1 truncate">{hostname}</p>
      </div>

      {/* External link icon */}
      <div className="absolute top-3 right-3">
        <svg className="w-3.5 h-3.5 text-white/30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
        </svg>
      </div>
    </div>
  );
};

export default LinkPreviewCard;