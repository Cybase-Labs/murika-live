import { API_BASE_URL } from '@/config/api';
import axios, { AxiosError } from 'axios';
import { shouldRedirectToLogin } from '@/utils/publicRoutes';
import { isTokenExpired } from '@/utils/tokenUtils';


// Global flag to prevent interceptors from refreshing tokens during logout
let _isLoggingOut = false;
export const setLoggingOut = (value: boolean) => { _isLoggingOut = value; };
export const isLoggingOut = () => _isLoggingOut;

const apiClient = axios.create({
  baseURL: `${API_BASE_URL}/v1`,
});

/**
 * Retrieve auth token from localStorage
 * CRITICAL: This is client-side only - will return null on server
 * Tries: localStorage → sessionStorage → null
 */
export const getAuthToken = (): string | null => {
  if (typeof window !== 'undefined') {
    // Return null immediately if logging out
    if (_isLoggingOut) return null;

    // Try localStorage first (primary)
    let token = localStorage.getItem('authToken');

    if (token) {
      return token;
    }

    // Fallback to sessionStorage ONLY if localStorage is empty
    token = sessionStorage.getItem('authToken');
    if (token && !_isLoggingOut) {
      return token;
    }

    // Finally try cookies (client-side)
    try {
      const match = document.cookie.match(/(?:^|; )authToken=([^;]*)/);
      if (match) return match[1];
    } catch { }

    return null;
  }

  // Server-side: Try to get from cookies
  try {
    // Dynamic require to avoid bundling next/headers on the client
    const { cookies } = require('next/headers');
    const cookieStore = cookies();
    // In Next.js 15+, cookies() is async, but in various environments it might still match the old sync API.
    // If it's async, this will return a promise, which is problematic for sync callers.
    // However, for standard Server Components, we can't easily await here.
    // We expect this to work for the current version's sync-like cookie access if possible,
    // or provide the best-effort token retrieval.
    return cookieStore.get('authToken')?.value || null;
  } catch (error) {
    return null;
  }
};

/**
 * Retrieve refresh token from localStorage
 */
export const getRefreshToken = (): string | null => {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('refreshToken');
  }
  return null;
};

/**
 * Store refresh token in localStorage
 */
export const storeRefreshToken = (refreshToken: string, refreshTokenExpiry?: string) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem('refreshToken', refreshToken);
    if (refreshTokenExpiry) {
      localStorage.setItem('refreshTokenExpiry', refreshTokenExpiry);
    }
  }
};

/**
 * Get refresh token expiry from localStorage
 */
export const getRefreshTokenExpiry = (): string | null => {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('refreshTokenExpiry');
  }
  return null;
};

/**
 * Clear refresh token from localStorage
 */
export const clearRefreshToken = () => {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('refreshTokenExpiry');
  }
};

// Add auth token to requests
apiClient.interceptors.request.use((config) => {
  if (_isLoggingOut) return config; // Skip auth during logout
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Helper function to get locale from pathname, cookies, or localStorage
const getLocaleFromPath = (): string => {
  if (typeof window === 'undefined') return 'en';

  const validLocales = ['en', 'fr', 'rw'];
  const defaultLocale = 'en';

  // First, try to get locale from current pathname
  const pathname = window.location.pathname;
  // Match locale pattern: /en/, /fr/, /rw/, etc. (with or without trailing slash)
  // Also handle cases like /en/login, /fr/profile, etc.
  const localeMatch = pathname.match(/^\/([a-z]{2})(?:\/|$)/);
  if (localeMatch && localeMatch[1] && validLocales.includes(localeMatch[1])) {
    // Store it in localStorage for future use
    localStorage.setItem('locale', localeMatch[1]);
    return localeMatch[1];
  }

  // If no locale in path (e.g., /login), check localStorage first
  const savedLocale = localStorage.getItem('locale');
  if (savedLocale && validLocales.includes(savedLocale)) {
    return savedLocale;
  }

  // Check cookies for locale (Next.js might store it there)
  try {
    const cookies = document.cookie.split(';');
    for (const cookie of cookies) {
      const [name, value] = cookie.trim().split('=');
      if (name === 'NEXT_LOCALE' || name === 'locale') {
        const cookieLocale = value?.trim();
        if (cookieLocale && validLocales.includes(cookieLocale)) {
          localStorage.setItem('locale', cookieLocale);
          return cookieLocale;
        }
      }
    }
  } catch (e) {
    // Ignore cookie parsing errors
  }

  // Check if there's a locale in the URL hash or query params (unlikely but possible)
  try {
    const urlParams = new URLSearchParams(window.location.search);
    const urlLocale = urlParams.get('locale');
    if (urlLocale && validLocales.includes(urlLocale)) {
      localStorage.setItem('locale', urlLocale);
      return urlLocale;
    }
  } catch (e) {
    // Ignore URL parsing errors
  }

  // Default to 'en' if nothing found - always ensure we have a valid locale
  localStorage.setItem('locale', defaultLocale);
  return defaultLocale;
};

// Track if we're currently refreshing to avoid multiple simultaneous refresh attempts
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value?: any) => void;
  reject: (error?: any) => void;
}> = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// Handle 401 Unauthorized errors - try refresh token first, then redirect to login
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as any;

    // Skip all 401 handling during logout to prevent token refresh race conditions
    if (_isLoggingOut) {
      return Promise.reject(error);
    }

    // Only handle 401 errors
    if (error.response?.status === 401) {
      // If we're already refreshing, queue this request
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            if (originalRequest) {
              originalRequest.headers.Authorization = `Bearer ${token}`;
              return apiClient(originalRequest);
            }
          })
          .catch((err) => {
            return Promise.reject(err);
          });
      }

      // Check if we have a refresh token
      const refreshToken = getRefreshToken();

      if (refreshToken && originalRequest && !originalRequest._retry) {
        // Check if refresh token is expired before attempting refresh
        if (isRefreshTokenExpired()) {
          // Refresh token expired, redirect to login
          if (typeof window !== 'undefined') {
            const pathname = window.location.pathname;
            if (shouldRedirectToLogin(pathname)) {
              // Clear data (hoisted in JS, but defined below. In modules, this might be issue. 
              // But usually function declarations are hoisted. 
              // To be safe, we rely on clearAllAuthData being available or use simple clear logic here if fails, 
              // but better to move clearAllAuthData up or rely on hoisting)
              clearAllAuthData();
              clearRefreshToken();
              const locale = getLocaleFromPath();
              const validLocale = locale && ['en', 'fr', 'rw'].includes(locale) ? locale : 'en';
              const loginUrl = `/${validLocale}/signin`;
              window.location.replace(loginUrl);
            }
          }
          return Promise.reject(new Error('Refresh token expired'));
        }

        isRefreshing = true;
        originalRequest._retry = true;

        try {
          // Try to refresh the token
          const newToken = await refreshAccessToken();

          if (newToken) {
            // Token refresh successful - update the original request and retry
            originalRequest.headers.Authorization = `Bearer ${newToken}`;

            // Process queued requests
            processQueue(null, newToken);
            isRefreshing = false;

            // Retry the original request
            return apiClient(originalRequest);
          } else {
            // Refresh token is also expired or invalid
            throw new Error('Refresh token expired');
          }
        } catch (refreshError) {
          // Refresh failed - clear auth and redirect to login
          processQueue(refreshError, null);
          isRefreshing = false;

          if (typeof window !== 'undefined') {
            const pathname = window.location.pathname;
            if (shouldRedirectToLogin(pathname)) {
              // Clear all auth data including refresh token
              clearAllAuthData();
              clearRefreshToken();

              // Get current locale and redirect to login page with locale
              const locale = getLocaleFromPath();
              const validLocale = locale && ['en', 'fr', 'rw'].includes(locale) ? locale : 'en';
              const loginUrl = `/${validLocale}/signin`;
              window.location.replace(loginUrl);
            }
          }
          return Promise.reject(refreshError);
        }
      } else {
        // No refresh token or request already retried - redirect to login
        if (typeof window !== 'undefined') {
          const pathname = window.location.pathname;
          if (shouldRedirectToLogin(pathname)) {
            // Clear all auth data
            clearAllAuthData();
            clearRefreshToken();

            // Get current locale and redirect to login page with locale
            const locale = getLocaleFromPath();
            const validLocale = locale && ['en', 'fr', 'rw'].includes(locale) ? locale : 'en';
            const loginUrl = `/${validLocale}/signin`;
            window.location.replace(loginUrl);
          }
        }
      }
    }
    return Promise.reject(error);
  }
);

export interface LoginRequest {
  username: string;
  password?: string;
}

export interface LoginResponse {
  statusCode?: number;
  message?: string;
  data?: {
    token?: string;
    refreshToken?: string;
    refreshTokenExpiry?: string;
    sessionId?: string;
    user?: {
      id: string;
      email: string;
      role?: string;
      [key: string]: any;
    };
    [key: string]: any;
  };
  user?: {
    id: string;
    email: string;
    name?: string;
    role?: string;
    [key: string]: any;
  };
}

export interface GoogleLoginRequest {
  token: string;
}

/**
 * Login with email/signin or passwordless (email only)
 */
export const loginUser = async (credentials: LoginRequest): Promise<LoginResponse> => {
  console.log('🔐 [loginUser] Calling /auth/login with credentials:', credentials.username);
  const response = await apiClient.post<LoginResponse>('/auth/login', credentials);
  console.log('✅ [loginUser] Response received:', response.data);
  return response.data;
};

export const loginWithEmail = async (credentials: LoginRequest): Promise<LoginResponse> => {
  const response = await apiClient.post<LoginResponse>('/auth/login-by-username', credentials);
  return response.data;
};

/**
 * Verify a one-time code (PIN) sent to email
 */
export const verifyCode = async (credentials: any): Promise<LoginResponse> => {
  const response = await apiClient.post<LoginResponse>('/auth/verify-login-otp', credentials);
  return response.data;
};


/**
 * Login with Google OAuth token
 */
export const loginWithGoogle = async (request: GoogleLoginRequest): Promise<LoginResponse> => {
  const response = await apiClient.post<LoginResponse>('/auth/google-login', request);
  return response.data;
};

/**
 * Store auth token in localStorage, sessionStorage, and sync to cookie
 * CRITICAL: Store in both localStorage and sessionStorage for maximum persistence
 */
export const storeAuthToken = (token: string) => {
  if (typeof window !== 'undefined') {
    // Don't store tokens if we're in the middle of logging out
    if (_isLoggingOut) return;

    // RESET the logging out flag here since we're storing a new token (new login)
    // This prevents the flag from blocking subsequent logins after logout
    _isLoggingOut = false;

    // Store in BOTH localStorage and sessionStorage for redundancy
    localStorage.setItem('authToken', token);
    sessionStorage.setItem('authToken', token);

    // Also set in cookie for server-side API routes
    document.cookie = `authToken=${token}; path=/; max-age=86400; SameSite=Lax`;

    // Notify same-tab listeners immediately (storage events do not fire in the same tab).
    window.dispatchEvent(new Event('auth:changed'));
  }
};

/**
 * Store both access token and refresh token
 */
export const storeTokens = (token: string, refreshToken?: string, refreshTokenExpiry?: string) => {
  storeAuthToken(token);
  if (refreshToken) {
    storeRefreshToken(refreshToken, refreshTokenExpiry);
  }
};

// Store user role in localStorage
export const storeUserRole = (role: string) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem('userRole', role);
  }
};

// Retrieve user role from localStorage
export const getUserRole = (): string | null => {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('userRole');
  }
  return null;
};

//store profile data in localStorage
export const storeProfileData = (profile: any) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem('fullProfile', JSON.stringify(profile));
  }
};

//retrieve profile data from localStorage
export const getProfileData = (): any => {
  if (typeof window !== 'undefined') {
    const profile = localStorage.getItem('fullProfile');
    if (!profile) return null;
    try {
      return JSON.parse(profile);
    } catch {
      return null;
    }
  }
  return null;
}

/**
 * Clear auth token from localStorage, sessionStorage, and cookies
 */
export const clearAuthToken = () => {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('authToken');
    sessionStorage.removeItem('authToken');

    // Clear cookie with various path/domain combinations to be safe
    document.cookie = 'authToken=; path=/; max-age=0; SameSite=Lax';
    document.cookie = 'authToken=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    document.cookie = `authToken=; path=${window.location.pathname}; max-age=0`;

    // Keep auth-dependent UI in sync immediately after explicit token clears.
    window.dispatchEvent(new Event('auth:changed'));
  }
};


/**
 * Refresh access token using refresh token
 */
export interface RefreshTokenResponse {
  statusCode?: number;
  message?: string;
  data?: {
    token?: string;
    refreshToken?: string;
    refreshTokenExpiry?: string;
    [key: string]: any;
  };
  token?: string;
  refreshToken?: string;
  refreshTokenExpiry?: string;
}

/**
 * Check if refresh token is expired
 * Checks both JWT expiration (if it's a JWT) and stored expiry date
 */
export const isRefreshTokenExpired = (): boolean => {
  const refreshToken = getRefreshToken();

  if (!refreshToken) {
    return true; // No token means expired
  }

  // First, check if refresh token is a JWT and if it's expired
  if (isTokenExpired(refreshToken)) {
    return true;
  }

  // Also check the stored expiry date if available
  const expiryDate = getRefreshTokenExpiry();
  if (expiryDate) {
    try {
      const expiryTime = new Date(expiryDate).getTime();
      const currentTime = Date.now();
      // Add 60 second buffer to be safe
      if (currentTime + 60000 >= expiryTime) {
        return true;
      }
    } catch (error) {
      console.error('Failed to parse refresh token expiry date:', error);
      // If we can't parse the date, don't consider it expired based on this check
    }
  }

  return false;
};

export const refreshAccessToken = async (): Promise<string | null> => {
  // Don't attempt token refresh during logout
  if (_isLoggingOut) return null;

  const refreshToken = getRefreshToken();

  if (!refreshToken) {
    return null;
  }

  // Check if refresh token is expired before attempting refresh
  if (isRefreshTokenExpired()) {
    console.warn('Refresh token is expired, cannot refresh access token');
    return null;
  }

  try {
    // Create a separate axios instance without interceptors to avoid infinite loop
    const refreshClient = axios.create({
      baseURL: `${API_BASE_URL}/v1`,
    });

    const response = await refreshClient.put<RefreshTokenResponse>(
      '/auth/refreshToken',
      {},
      {
        headers: {
          'Refresh-Token': refreshToken,
        },
      }
    );

    // Extract token from response (handle different response structures)
    const newToken = response.data?.data?.token || response.data?.token;
    const newRefreshToken = response.data?.data?.refreshToken || response.data?.refreshToken;
    const newRefreshTokenExpiry = response.data?.data?.refreshTokenExpiry || response.data?.refreshTokenExpiry;

    if (newToken) {
      // Store new tokens
      storeAuthToken(newToken);
      if (newRefreshToken) {
        storeRefreshToken(newRefreshToken, newRefreshTokenExpiry);
      }
      return newToken;
    }

    return null;
  } catch (error) {
    console.error('Token refresh failed:', error);
    return null;
  }
};

/**
 * Clear all authentication-related data from localStorage
 * Call this when token expires or user logs out
 * Preserves: locale and murika_preview_unlocked
 */
export const clearAllAuthData = () => {
  if (typeof window !== 'undefined') {
    // Clear auth token from localStorage, sessionStorage, and cookie
    clearAuthToken();
    // Clear refresh token
    clearRefreshToken();

    // Clear auth tokens explicitly
    localStorage.removeItem('authToken');
    sessionStorage.removeItem('authToken');

    // Clear profile-related data from localStorage
    localStorage.removeItem('profileId');
    localStorage.removeItem('profileType');
    localStorage.removeItem('personalInfo');
    localStorage.removeItem('fullProfile');

    // Clear session-related data from localStorage
    localStorage.removeItem('sessionId');
    localStorage.removeItem('userEmail');
    localStorage.removeItem('pendingEmail');

    // Clear signup/reset flow data from localStorage
    localStorage.removeItem('signupEmail');
    localStorage.removeItem('resetEmail');

    // Clear profile completion data from localStorage
    localStorage.removeItem('tags');
    localStorage.removeItem('newTags');
    localStorage.removeItem('skills');
    localStorage.removeItem('userRole');

    // Clear any job application redirects
    localStorage.removeItem('applyJobRedirect');

    // Clear sessionStorage items
    sessionStorage.removeItem('selectedProfileType');
    sessionStorage.removeItem('profileId');
    sessionStorage.removeItem('userEmail');
    sessionStorage.removeItem('signupEmail');
    sessionStorage.removeItem('userRole');
    sessionStorage.removeItem('fullProfile');
    sessionStorage.removeItem('cachedProfile');
    sessionStorage.removeItem('signupName');
    sessionStorage.removeItem('signupPhone');
    // Note: 'locale' is intentionally NOT cleared to preserve user's language preference
    // Note: 'murika_preview_unlocked' is intentionally NOT cleared to preserve preview settings
  }
};

/**
 * Logout user and invalidate session
 */
export const logoutUser = async (): Promise<void> => {
  // Set flag immediately
  setLoggingOut(true);

  try {
    // Clear local data FIRST before API call to ensure UI updates immediately
    clearAllAuthData();

    await apiClient.post('/auth/logout');
  } catch (error) {
    console.error('Logout API call failed:', error);
  } finally {
    // Always clear all auth data again to be sure
    clearAllAuthData();
  }
};

/**
 * Request password reset
 */
export const requestPasswordReset = async (username: string): Promise<any> => {
  const response = await apiClient.post('/auth/reset-password', { username });
  return response.data;
};

/**
 * Confirm password reset with OTP and new password
 */
export const confirmPasswordReset = async (data: {
  token?: string;
  otp?: string;
  newPassword: string;
}): Promise<any> => {
  const response = await apiClient.put('/auth/confirm-reset-password', data);
  return response.data;
};

export interface RegisterRequest {
  email: string;
  phone?: string;
  firstName?: string;
  lastName?: string;
  password: string;
  role: 'ADMIN' | 'USER' | 'MODERATOR';
}

export const registerUser = async (
  credentials: RegisterRequest
): Promise<LoginResponse> => {
  const response = await apiClient.post<LoginResponse>('/auth/register', credentials);
  return response.data;
};

export interface UpdateAuthUserRequest {
  email: string;
  phone: string;
  firstName: string;
  lastName: string;
  role: 'ADMIN' | 'USER' | 'MODERATOR';
}

export const getAuthUserById = async (id: string) => {
  const response = await apiClient.get(`/auth/${id}`);
  return response.data;
};

export const updateAuthUserById = async (
  id: string,
  payload: UpdateAuthUserRequest
) => {
  const response = await apiClient.put(`/auth/${id}`, payload);
  return response.data;
};