/**
 * Utility to determine if a route is public (doesn't require authentication)
 * 
 * All routes are public by default except:
 * - Dashboard routes (/dashboard/*)
 * - Auth-protected pages in (auth) folder (profile, complete-profile)
 * 
 * Public routes include:
 * - Home page (/)
 * - Knowledge Hub (/knowledge-hub)
 * - Market Place (/marketplace)
 * - Resources (/resources)
 * - Creative profiles (/creative/*)
 */

/**
 * Check if a pathname is a public route
 * @param pathname - The current pathname
 * @returns true if the route is public, false if it requires authentication
 */
export const isPublicRoute = (pathname: string): boolean => {
  if (!pathname) return true;

  // Remove locale prefix if present (e.g., /en/... or /fr/...)
  const pathWithoutLocale = pathname.replace(/^\/(en|fr|rw)/, '') || '/';

  // Protected routes that require authentication
  const protectedRoutes = [
    '/dashboard', // All dashboard routes
    // Home page (/) is now public - removed from protected routes
  ];

  // Auth-protected pages (these are in the (auth) folder but should still require auth for API calls)
  const authProtectedRoutes = [
    '/profile', // User profile page
    '/complete-profile', // Complete profile page (but allow during signup flow)
  ];

  // Check if path matches any protected route
  const isProtected = protectedRoutes.some(route => {
    if (route === '/') {
      // Exact match for root
      return pathWithoutLocale === '/';
    }
    // Check if path starts with protected route
    return pathWithoutLocale.startsWith(route);
  });

  // Check if path matches auth-protected routes
  const isAuthProtected = authProtectedRoutes.some(route => 
    pathWithoutLocale.startsWith(route)
  );

  // Special case: complete-profile should be public during signup flow
  // but we'll handle this in the interceptor logic
  if (pathWithoutLocale.includes('/complete-profile')) {
    return true; // Allow during signup flow
  }

  // If it's a protected route or auth-protected route, it's not public
  if (isProtected || isAuthProtected) {
    return false;
  }

  // All other routes are public
  return true;
};

/**
 * Check if a pathname should redirect to login on 401 errors
 * This is used by API interceptors to determine if they should redirect
 * @param pathname - The current pathname
 * @returns true if should redirect to login, false if should not redirect
 */
export const shouldRedirectToLogin = (pathname: string): boolean => {
  if (!pathname) return true;

  // Remove locale prefix if present (e.g., /en/knowledge-hub -> /knowledge-hub)
  let pathWithoutLocale = pathname.replace(/^\/(en|fr|rw)/, '') || '/';

  // Normalize path - remove trailing slashes (except for root) and ensure it starts with /
  pathWithoutLocale = pathWithoutLocale.trim();
  if (!pathWithoutLocale.startsWith('/')) {
    pathWithoutLocale = `/${pathWithoutLocale}`;
  }
  // Remove trailing slash except for root
  if (pathWithoutLocale !== '/' && pathWithoutLocale.endsWith('/')) {
    pathWithoutLocale = pathWithoutLocale.slice(0, -1);
  }

  // Routes that should NOT redirect to login (public routes + signup flow)
  // Check these FIRST before checking protected routes
  const noRedirectRoutes = [
    '/', // Home page (root) - public
    '/login',
    '/signup',
    '/signin',
    '/verify',
    '/complete-profile', // Allow during signup flow
    '/creative', // Public profile pages (includes /creative/*)
    '/resource-learning', // Public knowledge hub (includes /knowledge-hub/*)
    '/resources', // Public resources pages (includes /resources/*)
    '/jobs-and-opportunities', // Public market place (includes /marketplace/*)
  ];

  // Check if current path matches any no-redirect route FIRST
  // This takes priority over protected routes
  const shouldNotRedirect = noRedirectRoutes.some(route => {
    // Exact match for root
    if (route === '/' && pathWithoutLocale === '/') {
      return true;
    }
    // For other routes, check if path exactly matches or is a sub-route
    // e.g., /knowledge-hub matches /knowledge-hub, /knowledge-hub/article, etc.
    if (pathWithoutLocale === route) {
      return true;
    }
    // Check if path is a sub-route (e.g., /knowledge-hub/article)
    if (pathWithoutLocale.startsWith(`${route}/`)) {
      return true;
    }
    return false;
  });

  // If it's a no-redirect route, don't redirect
  if (shouldNotRedirect) {
    return false;
  }

  // Protected routes that SHOULD redirect to login on 401
  // Only check these if it's not a public route
  const protectedRoutes = [
    '/dashboard', // All dashboard routes (when created)
    '/profile', // User profile page (requires auth)
  ];

  // Check if it's a protected route
  const isProtected = protectedRoutes.some(route => {
    if (pathWithoutLocale === route) {
      return true;
    }
    if (pathWithoutLocale.startsWith(`${route}/`)) {
      return true;
    }
    return false;
  });

  // If it's a protected route, redirect to login
  if (isProtected) {
    return true;
  }

  // For all other routes, don't redirect by default (they're public)
  // This is safer - only redirect if explicitly protected
  return false;
};

