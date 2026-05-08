import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

// Server-side API client without interceptors (for metadata generation)
const serverApiClient = axios.create({
  baseURL: `${API_BASE_URL}/v1`,
});

/**
 * Get public profile by username (server-side, no auth required)
 * Returns null if profile not found or invalid (400/404 are expected in some cases)
 */
export async function getPublicProfileByUsername(username: string) {
  try {
    const response = await serverApiClient.get(`/profiles/public/${username}`);
    return response.data;
  } catch (error: any) {
    // 400 and 404 are expected for invalid or non-existent usernames
    // Don't log these as errors during build - just return null gracefully
    if (error?.response?.status === 400 || error?.response?.status === 404) {
      return null;
    }
    // Only log unexpected errors (5xx, network errors, etc.)
    if (error?.response?.status !== 400 && error?.response?.status !== 404) {
      console.error('Error fetching public profile:', error?.response?.status || error?.message);
    }
    return null;
  }
}

/**
 * Get opportunity by ID (server-side, no auth required for public)
 * Returns null if opportunity not found or invalid (400/404 are expected in some cases)
 */
export async function getOpportunityById(id: string) {
  try {
    const response = await serverApiClient.get(`/opportunities/${id}`);
    return response.data;
  } catch (error: any) {
    // 400 and 404 are expected for invalid or non-existent opportunity IDs
    // Don't log these as errors during build - just return null gracefully
    if (error?.response?.status === 400 || error?.response?.status === 404) {
      return null;
    }
    // Only log unexpected errors (5xx, network errors, etc.)
    if (error?.response?.status !== 400 && error?.response?.status !== 404) {
      console.error('Error fetching opportunity:', error?.response?.status || error?.message);
    }
    return null;
  }
}

/**
 * Get public profile by ID (server-side, no auth required)
 * Returns null if profile not found or invalid (400/404 are expected in some cases)
 */
export async function getPublicProfileById(profileId: string) {
  try {
    const response = await serverApiClient.get(`/profiles/${profileId}`);
    return response.data;
  } catch (error: any) {
    // 400 and 404 are expected if profile doesn't exist, is invalid, or isn't publicly accessible
    // Don't log these as errors during build - just return null gracefully
    if (error?.response?.status === 400 || error?.response?.status === 404) {
      return null;
    }
    // Only log unexpected errors (5xx, network errors, etc.)
    if (error?.response?.status !== 400 && error?.response?.status !== 404) {
      console.error('Error fetching public profile by ID:', error?.response?.status || error?.message);
    }
    return null;
  }
}

/**
 * Get event by ID (server-side, no auth required for public events)
 * Returns null if event not found or invalid (400/404 are expected in some cases)
 */
export async function getEventById(id: string) {
  try {
    const response = await serverApiClient.get(`/events/${id}`);
    return response.data;
  } catch (error: any) {
    // 400 and 404 are expected for invalid or non-existent event IDs
    // Don't log these as errors during build - just return null gracefully
    if (error?.response?.status === 400 || error?.response?.status === 404) {
      return null;
    }
    // Only log unexpected errors (5xx, network errors, etc.)
    if (error?.response?.status !== 400 && error?.response?.status !== 404) {
      console.error('Error fetching event:', error?.response?.status || error?.message);
    }
    return null;
  }
}

