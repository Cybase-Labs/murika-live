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

export interface FeedbackPayload {
  feedback_text: string;
}

export interface Feedback {
  id: string;
  item_id: string;
  user_id: string;
  feedback_text: string;
  created_at: string;
  updated_at: string;
  user?: {
    id: string;
    username: string;
    profile_image_url?: string;
  };
}

export interface FeedbacksResponse {
  data: Feedback[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
}

/**
 * Create feedback for a portfolio item
 */
export async function createPortfolioItemFeedback(
  itemId: string,
  payload: FeedbackPayload
): Promise<Feedback> {
  const response = await apiClient.post(
    `/portfolio/item-feedbacks/${itemId}`,
    payload
  );
  return response.data;
}

/**
 * Update feedback for a portfolio item
 */
export async function updatePortfolioItemFeedback(
  itemId: string,
  payload: FeedbackPayload
): Promise<Feedback> {
  const response = await apiClient.put(
    `/portfolio/item-feedbacks/${itemId}`,
    payload
  );
  return response.data;
}

/**
 * Delete feedback for a portfolio item
 */
export async function deletePortfolioItemFeedback(itemId: string): Promise<void> {
  await apiClient.delete(`/portfolio/item-feedbacks/${itemId}`);
}

/**
 * Get feedback list for a portfolio item
 */
export async function getPortfolioItemFeedbacks(
  itemId: string,
  page: number = 1,
  limit: number = 20
): Promise<FeedbacksResponse> {
  const response = await apiClient.get(
    `/portfolio/item-feedbacks/${itemId}`,
    {
      params: { page, limit },
    }
  );
  return response.data;
}
