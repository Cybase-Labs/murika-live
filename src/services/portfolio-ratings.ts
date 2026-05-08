import axios from 'axios';
import { getAuthToken } from './auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

const apiClient = axios.create({
  baseURL: `${API_BASE_URL}/v1`,
});

// Add auth token to requests
apiClient.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export interface RatingPayload {
  rating_value: number; // 1-5
}

export interface Rating {
  id: string;
  item_id: string;
  user_id: string;
  rating_value: number;
  created_at: string;
  updated_at: string;
  user?: {
    id: string;
    username: string;
    profile_image_url?: string;
  };
}

export interface RatingSummary {
  average_rating: number;
  total_ratings: number;
  rating_distribution: {
    1: number;
    2: number;
    3: number;
    4: number;
    5: number;
  };
}

export interface RatingsResponse {
  data: Rating[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
}

/**
 * Create or update a rating for a portfolio item
 */
export async function createPortfolioItemRating(
  itemId: string,
  payload: RatingPayload
): Promise<Rating> {
  const response = await apiClient.post(
    `/portfolio/item-ratings/${itemId}`,
    payload
  );
  return response.data;
}

/**
 * Delete a rating for a portfolio item
 */
export async function deletePortfolioItemRating(itemId: string): Promise<void> {
  await apiClient.delete(`/portfolio/item-ratings/${itemId}`);
}

/**
 * Get ratings list for a portfolio item
 */
export async function getPortfolioItemRatings(
  itemId: string,
  page: number = 1,
  limit: number = 20
): Promise<RatingsResponse> {
  const response = await apiClient.get(
    `/portfolio/item-ratings/${itemId}`,
    {
      params: { page, limit },
    }
  );
  return response.data;
}

/**
 * Get average rating and rating count for a portfolio item
 */
export async function getPortfolioItemRatingSummary(
  itemId: string
): Promise<RatingSummary> {
  const response = await apiClient.get(
    `/portfolio/item-ratings/${itemId}/summary`
  );
  return response.data;
}
