/**
 * Generate public profile URL based on user type
 * Format: {appUrl}/{profileType}/{username}
 * @param username - Username for the profile
 * @param locale - Optional locale (defaults to 'en')
 * @param userType - User type (CREATIVE_ARTIST, CREATIVE_SUPPORTER, CLIENT, CREATIVE_HUB)
 * @returns Public profile URL
 */
export const getPublicProfileUrl = (username: string, locale: string = 'en', userType?: string): string => {
  if (!username) {
    return '';
  }
  
  // Determine profile path based on user type
  let profilePath = 'creative'; // default
  
  if (userType) {
    switch (userType.toUpperCase()) {
      case 'CREATIVE_ARTIST':
        profilePath = 'creative';
        break;
      case 'CREATIVE_SUPPORTER':
        profilePath = 'creative-supporter';
        break;
      case 'CLIENT':
        profilePath = 'client';
        break;
      case 'CREATIVE_HUB':
        profilePath = 'hub';
        break;
      default:
        profilePath = 'creative';
    }
  }
  
  // Get app URL from environment variable
  const appUrl = process.env.NEXT_PUBLIC_API_APP_URL || '';
  
  // If appUrl is provided, use it with locale
  if (appUrl) {
    const baseUrl = appUrl.replace(/\/$/, '');
    return `${baseUrl}/${locale}/${profilePath}/${encodeURIComponent(username)}`;
  }
  
  // Fallback: use current origin if available (client-side)
  if (typeof window !== 'undefined') {
    return `${window.location.origin}/${locale}/${profilePath}/${encodeURIComponent(username)}`;
  }
  
  // Fallback to relative URL with locale
  return `/${locale}/${profilePath}/${encodeURIComponent(username)}`;
};

/**
 * Get the current app base URL
 * @returns Base URL for the app
 */
export const getAppBaseUrl = (): string => {
  if (typeof window !== 'undefined') {
    // Client-side: use current origin
    return window.location.origin;
  }
  
  // Server-side: use environment variable or default
  const appUrl = process.env.NEXT_PUBLIC_API_APP_URL || '';
  return appUrl.replace(/\/$/, '');
};

