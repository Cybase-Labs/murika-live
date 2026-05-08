import axios, { AxiosError } from 'axios';
import { getAuthToken } from './auth';
import { shouldRedirectToLogin } from '@/utils/publicRoutes';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

const apiClient = axios.create({
  baseURL: `${API_BASE_URL}/v1`,
});

// Add auth token to requests (optional - APIs may work without auth)
apiClient.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 errors - don't redirect on knowledge hub routes (they're public)
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      if (typeof window !== 'undefined') {
        const pathname = window.location.pathname;
        // Only redirect if it's not a public route (knowledge hub is public)
        if (shouldRedirectToLogin(pathname)) {
          // Clear auth token
          localStorage.removeItem('authToken');
          localStorage.removeItem('profileId');
          // Get current locale and redirect to login page with locale
          const locale = pathname.split('/')[1] || 'en';
          const validLocale = ['en', 'fr', 'rw'].includes(locale) ? locale : 'en';
          const loginUrl = `/${validLocale}/signin`;
          // Use replace to avoid adding to history
          window.location.replace(loginUrl);
        }
        // If it's a public route (like knowledge-hub), just reject the promise without redirecting
      }
    }
    return Promise.reject(error);
  }
);

// Types for Knowledge Hub APIs
export interface KnowledgeResource {
  id: string;
  title: string;
  description: string;
  fileId?: string;
  resourceUrl?: string;
  type: 'CONTRACT' | 'TEMPLATE' | 'GUIDE';
  tags: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface KnowledgeResourceResponse {
  statusCode: number;
  message: string;
  data: KnowledgeResource[];
}

export interface KnowledgeResourceDetailResponse {
  statusCode: number;
  message: string;
  data: KnowledgeResource;
}

export interface KnowledgeResourceDownloadResponse {
  statusCode: number;
  message: string;
  data: {
    downloadUrl: string;
    fileId: string;
  };
}

export interface ArticleSection {
  id: string;
  title: string;
  subtitle: string;
  articleId: string;
  content: string;
  coverFileId?: string;
  coverFileMimeType?: string;
  coverFileUrl?: string;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface PulseArticle {
  id: string;
  title: string;
  subtitle?: string;
  content: string;
  authorId: string;
  tags: string[];
  coverFileId?: string;
  coverFileMimeType?: string;
  coverFileUrl?: string;
  isPublished: boolean;
  approvalStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
  status: 'ACTIVE' | 'INACTIVE';
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
  sections?: ArticleSection[];
  author?: {
    id: string;
    name: string;
    email: string;
    profile_picture?: string;
    full_name?: string;
  };
  slug?: string;
  description?: string;
}

export interface PulseResponse {
  statusCode: number;
  message: string;
  data: PulseArticle[];
  total: number;
  totalPages: number;
  page: number;
  limit: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface CreateResourceDto {
  title: string;
  description: string;
  fileId: string; // Required
  resourceUrl?: string; // Optional
  tags: string[];
  categoryIds: string[];
}

export interface CreateArticleSectionDto {
  title: string;
  subtitle: string; // Required in API
  content: string;
  coverFileId?: string;
  order?: number;
}

export interface CreatePulseDto {
  title: string;
  subtitle?: string;
  content?: string; // Optional - can be omitted if sections are provided
  tags: string[];
  coverFileId: string;
  sections?: CreateArticleSectionDto[];
}

/**
 * Get all knowledge resources (Contracts, Templates, Guides)
 * @param params - Query parameters: categoryIds, tags, search, limit, page
 */
export const getKnowledgeResources = async (params?: {
  categoryIds?: string[];
  tags?: string[];
  search?: string;
  limit?: number;
  page?: number;
}): Promise<{
  statusCode: number;
  message: string;
  data: KnowledgeResource[];
  total: number;
  totalPages: number;
  page: number;
  limit: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}> => {
  const queryParams: any = {};
  if (params?.limit) queryParams.limit = params.limit.toString();
  if (params?.page) queryParams.page = params.page.toString();
  if (params?.search) queryParams.search = params.search;
  if (params?.categoryIds && params.categoryIds.length > 0) {
    queryParams.categoryIds = params.categoryIds;
  }
  if (params?.tags && params.tags.length > 0) {
    queryParams.tags = params.tags;
  }
  
  const response = await apiClient.get('/knowledge/resources', { params: queryParams });
  return response.data;
};

/**
 * Get details of a specific resource
 */
export const getKnowledgeResourceById = async (id: string): Promise<KnowledgeResourceDetailResponse> => {
  const response = await apiClient.get<KnowledgeResourceDetailResponse>(`/knowledge/resources/${id}`);
  return response.data;
};

/**
 * Track download of a specific resource
 */
export const trackResourceDownload = async (id: string): Promise<{ statusCode: number; message: string; data: any }> => {
  const response = await apiClient.get(`/knowledge/resources/track-download/${id}`);
  return response.data;
};

/**
 * Track download and get file URL for a resource
 */
export const getKnowledgeResourceDownload = async (id: string): Promise<KnowledgeResourceDownloadResponse> => {
  // Track the download first
  await trackResourceDownload(id);
  // Then get the download URL (if this endpoint exists, otherwise use the track-download response)
  const response = await apiClient.get<KnowledgeResourceDownloadResponse>(`/knowledge/resources/${id}/download`);
  return response.data;
};

/**
 * Get AI-generated context for a resource (Beta)
 */
export const getKnowledgeResourceAISummary = async (id: string): Promise<any> => {
  const response = await apiClient.get(`/knowledge/resources/${id}/ai-summary`);
  return response.data;
};

/**
 * Get the public news feed (Published articles only)
 * @param limit - Number of articles per page (default: 10)
 * @param page - Page number (default: 1)
 * @param search - Optional search query
 * @param categoryIds - Optional category IDs filter
 * @param tags - Optional tags filter
 */
export const getPulseArticles = async (
  limit: number = 10,
  page: number = 1,
  search?: string,
  categoryIds?: string[],
  tags?: string[]
): Promise<PulseResponse> => {
  const params: any = {
    limit: limit.toString(),
    page: page.toString(),
  };
  
  if (search) {
    params.search = search;
  }
  if (categoryIds && categoryIds.length > 0) {
    params.categoryIds = categoryIds;
  }
  if (tags && tags.length > 0) {
    params.tags = tags;
  }
  
  const response = await apiClient.get<PulseResponse>('/knowledge/pulse', { params });
  return response.data;
};

/**
 * Get a single pulse article by ID
 */
export const getPulseArticleById = async (id: string): Promise<{ statusCode: number; message: string; data: PulseArticle }> => {
  const response = await apiClient.get<{ statusCode: number; message: string; data: PulseArticle }>(`/knowledge/pulse/${id}`);
  return response.data;
};

/**
 * Get pulse articles with filters
 */
export const getPulseArticlesWithFilters = async (params?: {
  categoryIds?: string[];
  tags?: string[];
  search?: string;
  limit?: number;
  page?: number;
}): Promise<PulseResponse> => {
  const queryParams: any = {};
  if (params?.limit) queryParams.limit = params.limit.toString();
  if (params?.page) queryParams.page = params.page.toString();
  if (params?.search) queryParams.search = params.search;
  if (params?.categoryIds && params.categoryIds.length > 0) {
    queryParams.categoryIds = params.categoryIds;
  }
  if (params?.tags && params.tags.length > 0) {
    queryParams.tags = params.tags;
  }
  
  const response = await apiClient.get<PulseResponse>('/knowledge/pulse', { params: queryParams });
  return response.data;
};

/**
 * Create a new resource (Admin only)
 */
export const createKnowledgeResource = async (data: CreateResourceDto): Promise<{ statusCode: number; message: string; data: KnowledgeResource }> => {
  const response = await apiClient.post<{ statusCode: number; message: string; data: KnowledgeResource }>('/knowledge/resources', data);
  return response.data;
};

/**
 * Draft a new article
 */
export const createPulseArticle = async (data: CreatePulseDto): Promise<{ statusCode: number; message: string; data: PulseArticle }> => {
  const response = await apiClient.post<{ statusCode: number; message: string; data: PulseArticle }>('/knowledge/pulse', data);
  return response.data;
};

/**
 * Publish an article and trigger notifications
 */
export const publishPulseArticle = async (id: string): Promise<{ statusCode: number; message: string; data: PulseArticle }> => {
  const response = await apiClient.post<{ statusCode: number; message: string; data: PulseArticle }>(`/knowledge/pulse/${id}/publish`);
  return response.data;
};

