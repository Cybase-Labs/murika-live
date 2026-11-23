import { API_BASE_URL } from '@/config/api';
import axios from 'axios';
import { getAuthToken } from './auth';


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

export interface ReviewPayload {
  rating_value: number; // 1-5
  review_text: string;
}

export interface Review {
  id: string;
  profile_id: string;
  user_id: string;
  rating_value: number;
  review_text: string;
  created_at: string;
  updated_at: string;
  user?: {
    id: string;
    username: string;
    profile_image_url?: string;
  };
}

export interface ReviewsResponse {
  data: Review[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
}

export interface RatingSummary {
  average_rating: number;
  total_reviews: number;
  rating_distribution: {
    1: number;
    2: number;
    3: number;
    4: number;
    5: number;
  };
  badge?: 'top_rated' | 'top_rated_plus' | 'uprising_talent' | null;
}

/**
 * Submit or update a rating and review for a creative profile
 */
export async function submitProfileReview(
  creativeId: string,
  payload: ReviewPayload
): Promise<Review> {
  const response = await apiClient.post(
    `/profiles/${creativeId}/review`,
    payload
  );
  return response.data;
}

/**
 * Delete a review for a creative profile
 */
export async function deleteProfileReview(creativeId: string): Promise<void> {
  await apiClient.delete(`/profiles/${creativeId}/review`);
}

/**
 * Get all reviews for a creative profile
 */
export async function getProfileReviews(
  creativeId: string,
  page: number = 1,
  limit: number = 20
): Promise<ReviewsResponse> {
  const response = await apiClient.get(
    `/profiles/${creativeId}/reviews`,
    {
      params: { page, limit },
    }
  );
  return response.data;
}

export async function getOwnerProfileReviews(creativeId: string): Promise<Review[]> {
  const response = await apiClient.get(`/profiles/${creativeId}/reviews/manage`);
  return response.data?.data || [];
}

export async function moderateProfileReview(creativeId: string, reviewId: string, approve: boolean): Promise<Review> {
  const response = await apiClient.patch(`/profiles/${creativeId}/reviews/${reviewId}/${approve ? 'approve' : 'reject'}`);
  return response.data?.data?.review;
}

/**
 * Get rating summary, distribution, and badge for a creative profile
 */
export async function getProfileRatingSummary(
  creativeId: string
): Promise<RatingSummary> {
  const response = await apiClient.get(
    `/profiles/${creativeId}/rating-summary`
  );
  return response.data;
}
