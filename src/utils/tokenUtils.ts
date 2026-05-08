/**
 * JWT Token Utilities
 * Functions to decode and validate JWT tokens
 */

interface JWTPayload {
  exp?: number;  // Expiration time (Unix timestamp)
  iat?: number;  // Issued at time
  sub?: string;  // Subject (usually user ID)
  [key: string]: unknown;
}

/**
 * Decode a JWT token without verifying signature
 * This is safe for client-side use since we only need to check expiration
 */
export function decodeJWT(token: string): JWTPayload | null {
  try {
    // JWT format: header.payload.signature
    const parts = token.split('.');
    if (parts.length !== 3) {
      return null;
    }

    // Decode the payload (second part)
    const payload = parts[1];
    // Handle base64url encoding
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );

    return JSON.parse(jsonPayload);
  } catch (error) {
    console.error('Failed to decode JWT:', error);
    return null;
  }
}

/**
 * Check if a JWT token is expired
 * @param token - The JWT token string
 * @param bufferSeconds - Optional buffer time in seconds (default: 60)
 *                        Token is considered expired if it will expire within this time
 * @returns true if token is expired or invalid, false if valid
 */
export function isTokenExpired(token: string | null, bufferSeconds: number = 60): boolean {
  if (!token) {
    return true;
  }

  const payload = decodeJWT(token);
  if (!payload || !payload.exp) {
    // If we can't decode or no expiration, consider it expired for safety
    return true;
  }

  // exp is in seconds, Date.now() is in milliseconds
  const expirationTime = payload.exp * 1000;
  const currentTime = Date.now();
  const bufferTime = bufferSeconds * 1000;

  // Token is expired if current time + buffer is past expiration
  return currentTime + bufferTime >= expirationTime;
}

/**
 * Get the expiration date of a JWT token
 * @returns Date object or null if token is invalid
 */
export function getTokenExpiration(token: string | null): Date | null {
  if (!token) {
    return null;
  }

  const payload = decodeJWT(token);
  if (!payload || !payload.exp) {
    return null;
  }

  return new Date(payload.exp * 1000);
}

/**
 * Get remaining time until token expiration in milliseconds
 * @returns milliseconds remaining, or 0 if expired/invalid
 */
export function getTokenRemainingTime(token: string | null): number {
  if (!token) {
    return 0;
  }

  const payload = decodeJWT(token);
  if (!payload || !payload.exp) {
    return 0;
  }

  const expirationTime = payload.exp * 1000;
  const remaining = expirationTime - Date.now();
  
  return Math.max(0, remaining);
}


