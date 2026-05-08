'use client';

import React from 'react';
import Image from 'next/image';
import { PortfolioItemType, PortfolioItem } from '@/services/profile';

interface PortfolioMediaPreviewProps {
  item: PortfolioItem;
  className?: string;
  showBadge?: boolean;
  showPlayButton?: boolean;
}

/**
 * Helper function to get YouTube video thumbnail
 */
export const getYouTubeThumbnail = (url: string): string | null => {
  if (!url) return null;
  try {
    const urlObj = new URL(url);
    let videoId = '';
    
    if (urlObj.hostname.includes('youtu.be')) {
      videoId = urlObj.pathname.slice(1);
    } else if (urlObj.hostname.includes('youtube.com')) {
      if (urlObj.pathname.includes('/embed/')) {
        videoId = urlObj.pathname.split('/embed/')[1];
      } else if (urlObj.pathname.includes('/shorts/')) {
        videoId = urlObj.pathname.split('/shorts/')[1];
      } else {
        videoId = urlObj.searchParams.get('v') || '';
      }
    }

    videoId = videoId.split('/')[0].split('?')[0].split('&')[0];

    if (videoId) {
      return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
    }
  } catch (error) {
    console.error('Error parsing YouTube URL:', error);
  }
  return null;
};

/**
 * Helper function to get Vimeo video thumbnail
 */
export const getVimeoThumbnail = (url: string): string | null => {
  if (!url) return null;
  try {
    const urlObj = new URL(url);
    const videoId = urlObj.pathname.split('/').filter(Boolean).pop();
    if (videoId && !isNaN(Number(videoId))) {
      return `https://vumbnail.com/${videoId}.jpg`;
    }
  } catch (error) {
    console.error('Error parsing Vimeo URL:', error);
  }
  return null;
};

/**
 * Get preview image URL for external URLs (YouTube, Vimeo, etc.)
 */
export const getExternalUrlPreview = (url: string): string | null => {
  if (!url) return null;
  
  try {
    const urlObj = new URL(url);
    const hostname = urlObj.hostname.toLowerCase();
    
    // YouTube thumbnail
    if (hostname.includes('youtube.com') || hostname.includes('youtu.be')) {
      return getYouTubeThumbnail(url);
    }
    
    // Vimeo thumbnail
    if (hostname.includes('vimeo.com')) {
      return getVimeoThumbnail(url);
    }
  } catch (error) {
    console.error('Error getting external URL preview:', error);
  }
  
  return null;
};

/**
 * PortfolioMediaPreview Component
 * 
 * Displays preview images for video embed and external link items in portfolio
 * Features:
 * - Shows YouTube thumbnail for YouTube videos
 * - Shows Vimeo thumbnail for Vimeo videos
 * - Shows external link cover images
 * - Optional play button overlay for video items
 * - Optional badge showing media type
 * 
 * @example
 * // Usage in portfolio grid
 * <PortfolioMediaPreview 
 *   item={portfolioItem}
 *   showBadge={true}
 *   showPlayButton={true}
 *   className="rounded-lg"
 * />
 */
export default function PortfolioMediaPreview({ 
  item, 
  className = '', 
  showBadge = true,
  showPlayButton = true 
}: PortfolioMediaPreviewProps) {

  // For IMAGE and AUDIO types, they already have their media files displayed elsewhere
  if (item.item_type === PortfolioItemType.IMAGE || item.item_type === PortfolioItemType.AUDIO) {
    return null;
  }

  // For VIDEO_EMBED and EXTERNAL_LINK, get the external URL
  const externalUrl = (item as any).external_url || (item as any).external_link?.url;
  const externalLink = (item as any).external_link;
  const { getEmbedUrl, isEmbeddable, getStreamUrl } = require('@/utils/portfolioHelpers');

  // If the URL is embeddable, show iframe preview
  const embedUrl = externalUrl && isEmbeddable(externalUrl) ? getEmbedUrl(externalUrl) : null;
  if (embedUrl) {
    return (
      <div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent opacity-90">
          <iframe
            src={embedUrl}
            className="absolute top-0 left-0 w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            title="Video embed preview"
          />
        </div>
      </div>
    );
  }

  // Try to use audio_cover_id from external_link if available
  let previewImageUrl: string | null = null;
  if (externalLink && externalLink.audio_cover_id) {
    previewImageUrl = getStreamUrl(externalLink.audio_cover_id);
  }
  // Fallback to preview from URL
  if (!previewImageUrl && externalUrl) {
    previewImageUrl = getExternalUrlPreview(externalUrl);
  }
  if (!previewImageUrl) {
    return null;
  }
  const isVideo = item.item_type === PortfolioItemType.VIDEO_EMBED;
  const mediaType = isVideo ? 'Video' : 'Link';
  const mediaEmoji = isVideo ? '🎬' : '🔗';
  return (
    <div className={`relative w-full h-full overflow-hidden bg-gray-900 ${className}`}>
      <Image
        src={previewImageUrl}
        alt={item.title}
        fill
        className="object-cover"
        unoptimized
        onError={(e) => {
          const img = e.target as HTMLImageElement;
          if (img) {
            img.style.display = 'none';
          }
        }}
      />
      {showPlayButton && isVideo && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 hover:opacity-100 transition-opacity group-hover:opacity-100">
          <div className="w-16 h-16 sm:w-20 sm:h-20 bg-white/90 rounded-full flex items-center justify-center shadow-lg">
            <svg className="w-8 h-8 sm:w-10 sm:h-10 text-primary ml-1" fill="currentColor" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z" />
            </svg>
          </div>
        </div>
      )}
      {showBadge && (
        <div className="absolute top-2 right-2 bg-black/60 text-white text-xs sm:text-sm px-2 sm:px-3 py-1 sm:py-1.5 rounded-full backdrop-blur-sm z-10 flex items-center gap-1">
          <span>{mediaEmoji}</span>
          <span>{mediaType}</span>
        </div>
      )}
    </div>
  );
}
