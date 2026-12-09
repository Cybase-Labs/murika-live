import { API_BASE_URL } from '@/config/api';
import axios, { AxiosError } from 'axios';
import { isTokenExpired } from '@/utils/tokenUtils';
import { normalizeApiError } from '@/lib/api-error';


// Global flag to prevent interceptors from refreshing tokens during logout
let _isLoggingOut = false;
export const setLoggingOut = (value: boolean) => { _isLoggingOut = value; };
export const isLoggingOut = () => _isLoggingOut;

const apiClient = axios.create({
  baseURL: `${API_BASE_URL}/v1`,
});

/**
 * Retrieve auth token from browser storage
 * CRITICAL: This is client-side only - will return null on server
 * Tries common token keys in localStorage and sessionStorage, then cookies
 */
export const getAuthToken = (): string | null => {
  if (typeof window !== 'undefined') {
    // Return null immediately if logging out
    if (_isLoggingOut) return null;

    for (const storage of [localStorage, sessionStorage]) {
      const token =
        storage.getItem('authToken') ||
        storage.getItem('accessToken') ||
        storage.getItem('access_token') ||
        storage.getItem('token');

      if (token) {
        return token;
      }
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

// A single expired-session notification per burst: concurrent 401s must not
// each trigger a logout.
let sessionExpiredNotifiedAt = 0;

/**
 * Clear the session and let AuthExpiryWatcher move to signin with the SPA
 * router, so an expired token never costs a page refresh.
 */
export const notifySessionExpired = () => {
  if (typeof window === 'undefined') return;
  if (_isLoggingOut) return;

  const now = Date.now();
  if (now - sessionExpiredNotifiedAt < 2000) return;
  sessionExpiredNotifiedAt = now;

  clearAllAuthData();
  clearRefreshToken();
  window.dispatchEvent(new Event('auth:expired'));
};

// Handle 401 Unauthorized errors - the session is gone; log out once per burst.
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (!_isLoggingOut && error.response?.status === 401) {
      notifySessionExpired();
    }

    return Promise.reject(normalizeApiError(error));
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
  const response = await apiClient.post<LoginResponse>('/auth/login', credentials);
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
  try {
    const response = await apiClient.post<LoginResponse>('/auth/google-login', request);
    return response.data;
  } catch (error: any) {
    const status = error?.response?.status;
    const responseData = error?.response?.data;

    console.error('❌ [loginWithGoogle] Google login failed:', {
      status,
      data: responseData,
      message: error?.message,
    });

    throw error;
  }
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

    // Clear dashboard role hints so a previous account cannot leak into the next session
    localStorage.removeItem('selectedProfileType');
    localStorage.removeItem('profileType');
    localStorage.removeItem('creativeProfileStatus');
    localStorage.removeItem('creatorProfileStatus');
    localStorage.removeItem('dashboardUserRole');
    localStorage.removeItem('dashboardMockUser');
    localStorage.removeItem('murikaDashboardMockUser');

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
  names?: string;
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
  names: string;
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
