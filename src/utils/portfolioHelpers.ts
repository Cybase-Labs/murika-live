/**
 * Shared utility functions for portfolio components.
 * Extracted from PortfolioSection.tsx and PortfolioItemViewModal.tsx
 * to reduce file sizes and improve HMR performance.
 */

/** Convert URLs to embedded iframe URLs (YouTube, Vimeo) */
export const getEmbedUrl = (url: string): string | null => {
  if (!url) return null;
  try {
    const urlObj = new URL(url);
    const hostname = urlObj.hostname.toLowerCase();

    // YouTube
    if (hostname.includes('youtube.com') || hostname.includes('youtu.be')) {
      let videoId = '';
      if (hostname.includes('youtu.be')) {
        videoId = urlObj.pathname.slice(1);
      } else if (urlObj.pathname.includes('/embed/')) {
        videoId = urlObj.pathname.split('/embed/')[1];
      } else {
        videoId = urlObj.searchParams.get('v') || '';
      }
      if (videoId) {
        return `https://www.youtube.com/embed/${videoId}`;
      }
    }

    // Vimeo
    if (hostname.includes('vimeo.com')) {
      const videoId = urlObj.pathname.split('/').filter(Boolean).pop();
      if (videoId) {
        return `https://player.vimeo.com/video/${videoId}`;
      }
    }

    // Instagram (post or reel)
    if (hostname.includes('instagram.com')) {
      // Instagram requires the full post/reel URL
      // Example: https://www.instagram.com/p/xxxx/ or /reel/xxxx/
      // Instagram embed: https://www.instagram.com/p/xxxx/embed or /reel/xxxx/embed
      const match = url.match(/instagram.com\/(p|reel|tv)\/([\w-]+)/);
      if (match) {
        return `https://www.instagram.com/${match[1]}/${match[2]}/embed`;
      }
    }

    // TikTok
    if (hostname.includes('tiktok.com')) {
      // Example: https://www.tiktok.com/@user/video/1234567890
      // TikTok embed: https://www.tiktok.com/embed/v2/1234567890
      const match = url.match(/tiktok.com\/@[\w.-]+\/video\/(\d+)/);
      if (match) {
        return `https://www.tiktok.com/embed/v2/${match[1]}`;
      }
    }

    // Twitter/X (video posts)
    if (hostname.includes('twitter.com') || hostname.includes('x.com')) {
      // Twitter/X does not allow direct iframe embedding for all posts, but oEmbed can be used for preview
      return null; // handled by oEmbed fallback
    }

    // Facebook Video
    if (hostname.includes('facebook.com') && url.includes('/videos/')) {
      // Example: https://www.facebook.com/{page}/videos/{videoId}/
      // Facebook embed: https://www.facebook.com/plugins/video.php?href={encodedUrl}
      return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}`;
    }

    // Generic direct video file (mp4, webm, etc.)
    if (url.match(/\.(mp4|webm|ogg)$/i)) {
      return url; // handled as <video> tag elsewhere
    }

    // Fallback: try to use oEmbed or generic iframe
    return null;
  } catch (error) {
    console.error('Error parsing URL for embed:', error);
    return null;
  }
};

/** Check if URL is embeddable (YouTube, Vimeo) */
export const isEmbeddable = (url: string): boolean => {
  if (!url) return false;
  try {
    const urlObj = new URL(url);
    const hostname = urlObj.hostname.toLowerCase();
    return (
      hostname.includes('youtube.com') ||
      hostname.includes('youtu.be') ||
      hostname.includes('vimeo.com') ||
      hostname.includes('instagram.com') ||
      hostname.includes('tiktok.com') ||
      (hostname.includes('facebook.com') && url.includes('/videos/')) ||
      !!url.match(/\.(mp4|webm|ogg)$/i)
    );
  } catch {
    return false;
  }
};

/** Get preview/thumbnail image URL for external links */
export const getPreviewImageUrl = (url: string): string | null => {
  if (!url) return null;

  try {
    const urlObj = new URL(url);
    const hostname = urlObj.hostname.toLowerCase();

    // YouTube thumbnail
    if (hostname.includes('youtube.com') || hostname.includes('youtu.be')) {
      let videoId = '';
      if (hostname.includes('youtu.be')) {
        videoId = urlObj.pathname.slice(1);
      } else if (urlObj.pathname.includes('/embed/')) {
        videoId = urlObj.pathname.split('/embed/')[1];
      } else {
        videoId = urlObj.searchParams.get('v') || '';
      }
      if (videoId) {
        return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
      }
    }

    // Vimeo thumbnail
    if (hostname.includes('vimeo.com')) {
      const videoId = urlObj.pathname.split('/').filter(Boolean).pop();
      if (videoId) {
        return `https://vumbnail.com/${videoId}.jpg`;
      }
    }

    return null;
  } catch (error) {
    console.error('Error getting preview image URL:', error);
    return null;
  }
};

/** Extract filename from a URL path */
export const extractFilenameFromUrl = (url: string): string | null => {
  if (!url) return null;
  try {
    const urlObj = new URL(url);
    const pathParts = urlObj.pathname.split('/').filter(part => part.length > 0);
    const filename = pathParts[pathParts.length - 1];
    return filename || null;
  } catch (error) {
    console.error('Error extracting filename from URL:', error, url);
    return null;
  }
};

// Re-export from fileStreaming for convenience
export { getStreamUrl, extractFileIdFromUrl } from './fileStreaming';

/** Grid layout class for portfolio items (responsive pattern) */
export const getGridClass = (index: number): string => {
  const position = index % 9;

  if (position === 0) return 'col-span-1 md:col-span-2 lg:col-span-2 row-span-1';
  if (position === 1) return 'col-span-1 row-span-1';
  if (position === 2) return 'col-span-1 row-span-1';
  if (position === 3) return 'col-span-1 row-span-1';
  if (position === 4) return 'col-span-1 md:col-span-1 md:row-span-2 lg:col-span-1 lg:row-span-2 row-span-1';
  if (position === 5) return 'col-span-1 md:col-span-2 lg:col-span-2 row-span-1';
  if (position === 6) return 'col-span-1 row-span-1';
  if (position === 7) return 'col-span-1 row-span-1';
  if (position === 8) return 'col-span-1 row-span-1';

  return 'col-span-1 row-span-1';
};
