import axios, { AxiosError } from 'axios';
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

// ========== Types/Interfaces ==========

export interface ResourceCategory {
  id: string;
  name: string;
  description: string;
  iconFileId?: string;
  iconFileUrl?: string;
  iconFileType?: string;
  iconFileName?: string;
  parentId?: string;
  parent?: string;
  children?: ResourceCategory[];
  resources?: Resource[];
  status?: 'ACTIVE' | 'INACTIVE' | 'DELETED';
  category_color?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ResourceAttachment {
  id: string;
  fileId: string;
  fileName: string;
  fileUrl: string;
  fileMimeType: string;
  resourceId: string;
}

export interface ResourceAuthor {
  id: string;
  name: string;
  profileImageId?: string;
  profileImageUrl?: string;
}

export interface ResourceTag {
  id?: string;
  name: string;
  slug?: string;
  status?: string;
}

export interface Resource {
  id: string;
  title: string;
  subtitle?: string;
  content: string;
  tags: {
    id: string;
    name: string;
    description?: string;
    status?: string;
    createdAt: string;
    updatedAt: string;
  }[];
  downloads: number;
  coverImageId?: string;
  coverImageUrl?: string;
  coverImageMimeType?: string;
  isPublished: boolean;
  status: 'ACTIVE' | 'INACTIVE';
  categories: ResourceCategory[];
  attachments: ResourceAttachment[];
  author?: ResourceAuthor;
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateResourceDto {
  title: string;
  subtitle?: string;
  content: string;
  tags: string[];
  coverImageId?: string;
  categoryIds: string[];
  fileAttachmentIds: string[];
}

export interface UpdateResourceDto {
  title?: string;
  subtitle?: string;
  content?: string;
  tags?: string[];
  coverImageId?: string;
  categoryIds?: string[];
  fileAttachmentIds?: string[];
}

export interface CreateResourceCategoryDto {
  name: string;
  description: string;
  iconFileId?: string;
  parentId?: string;
}

export interface UpdateResourceCategoryDto {
  name?: string;
  description?: string;
  iconFileId?: string;
  parentId?: string;
}

export interface PaginatedResourcesResponse {
  statusCode: number;
  message: string;
  data: Resource[];
  total?: number;
  totalPages?: number;
  page?: number;
  limit?: number;
  hasNextPage?: boolean;
  hasPrevPage?: boolean;
}

export interface PaginatedCategoriesResponse {
  statusCode: number;
  message: string;
  data: {
    items: ResourceCategory[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface ApiResponse<T> {
  statusCode: number;
  message: string;
  data: T;
}

// ========== Resource API Functions ==========

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Returns true if the value is a valid UUID (resources API expects UUIDs for categoryIds). */
export const isResourceCategoryId = (id: string | undefined): id is string =>
  !!id && UUID_REGEX.test(id);

/** Build a valid categoryIds array: only include UUIDs. */
export const toResourceCategoryIds = (ids: (string | undefined)[] | undefined): string[] | undefined => {
  if (!ids?.length) return undefined;
  const valid = ids.filter((id): id is string => isResourceCategoryId(id));
  return valid.length > 0 ? valid : undefined;
};

export interface GetResourcesParams {
  page: number;
  limit: number;
  categoryIds?: string[];
  tags?: string[];
  search?: string;
  isPublished?: boolean;
  status?: string;
}

/**
 * List all resources with optional filters.
 * GET /api/v1/resources
 * categoryIds must be an array of resource category UUIDs (from resource-categories API).
 */
export const getResources = async (
  page: number = 1,
  limit: number = 10,
  _categoryIdLegacy?: string,
  search?: string,
  tags?: string[],
  categoryIds?: string[],
  isPublished?: boolean,
  status?: string
): Promise<PaginatedResourcesResponse> => {
  const params = new URLSearchParams();
  params.append('page', page.toString());
  params.append('limit', limit.toString());

  // Always use categoryIds as array; only send valid UUIDs (backend expects UUID type)
  const ids = toResourceCategoryIds(categoryIds) ?? (_categoryIdLegacy && isResourceCategoryId(_categoryIdLegacy) ? [_categoryIdLegacy] : undefined);
  if (ids && ids.length > 0) {
    ids.forEach((id) => params.append('categoryIds', id));
  }

  if (search) params.append('search', search);
  if (tags && tags.length > 0) {
    tags.forEach((tag) => params.append('tags', tag));
  }
  if (isPublished !== undefined) {
    params.append('isPublished', isPublished.toString());
  }
  if (status) {
    params.append('status', status);
  }

  const response = await apiClient.get(`/resources?${params.toString()}`);
  return response.data;
};

/**
 * Get a specific resource by ID
 */
export const getResourceById = async (id: string): Promise<ApiResponse<Resource>> => {
  const response = await apiClient.get(`/resources/${id}`);
  return response.data;
};

/**
 * Create a new resource (Admin)
 */
export const createResource = async (data: CreateResourceDto): Promise<ApiResponse<Resource>> => {
  const response = await apiClient.post('/resources', data);
  return response.data;
};

/**
 * Update a resource (Admin)
 */
export const updateResource = async (
  resourceId: string,
  data: UpdateResourceDto
): Promise<ApiResponse<Resource>> => {
  const response = await apiClient.put(`/resources/${resourceId}`, data);
  return response.data;
};

/**
 * Delete a resource (Admin - soft delete)
 */
export const deleteResource = async (resourceId: string): Promise<ApiResponse<void>> => {
  const response = await apiClient.delete(`/resources/${resourceId}`);
  return response.data;
};

/**
 * Publish a resource (Admin)
 */
export const publishResource = async (resourceId: string): Promise<ApiResponse<Resource>> => {
  const response = await apiClient.put(`/resources/publish/${resourceId}`);
  return response.data;
};

/**
 * Unpublish a resource (Admin)
 */
export const unpublishResource = async (resourceId: string): Promise<ApiResponse<Resource>> => {
  const response = await apiClient.put(`/resources/unpublish/${resourceId}`);
  return response.data;
};

/**
 * Track download of a specific resource attachment
 */
export const trackResourceDownload = async (attachmentId: string): Promise<ApiResponse<void>> => {
  const response = await apiClient.get(`/resources/downloaded/${attachmentId}`);
  return response.data;
};

// ========== Resource Categories API Functions ==========

/**
 * Get all resource categories (non-paginated)
 */
export const getAllResourceCategories = async (): Promise<ApiResponse<ResourceCategory[]>> => {
  const response = await apiClient.get('/resource-categories/all');
  return response.data;
};

/**
 * Get all resource tags
 */
export const getAllResourceTags = async (): Promise<ApiResponse<ResourceTag[]>> => {
  const response = await apiClient.get('/resource-tags/all');
  return response.data;
};

/**
 * Get paginated resource categories
 * GET /api/v1/resource-categories?page=&limit=
 */
export const getResourceCategories = async (
  page: number = 1,
  limit: number = 10,
  parentId?: string,
  search?: string
): Promise<PaginatedCategoriesResponse> => {
  const params = new URLSearchParams();
  params.append('page', page.toString());
  params.append('limit', limit.toString());
  if (parentId) params.append('parentId', parentId);
  if (search) params.append('search', search);
  const response = await apiClient.get(`/resource-categories?${params.toString()}`);
  return response.data;
};

/**
 * Get a single resource category by ID
 * GET /api/v1/resource-categories/by-id/{id}
 */
export const getResourceCategoryById = async (
  id: string
): Promise<ApiResponse<ResourceCategory>> => {
  const response = await apiClient.get(`/resource-categories/by-id/${id}`);
  return response.data;
};

/**
 * Create a new resource category (Admin)
 */
export const createResourceCategory = async (
  data: CreateResourceCategoryDto
): Promise<ApiResponse<ResourceCategory>> => {
  const response = await apiClient.post('/resource-categories', data);
  return response.data;
};

/**
 * Update a resource category (Admin)
 */
export const updateResourceCategory = async (
  id: string,
  data: UpdateResourceCategoryDto
): Promise<ApiResponse<ResourceCategory>> => {
  const response = await apiClient.put(`/resource-categories/${id}`, data);
  return response.data;
};

/**
 * Get latest resources grouped by category
 * GET /api/v1/resources/latest-by-category
 */
export const getLatestResourcesByCategory = async (): Promise<ApiResponse<{
  category: ResourceCategory;
  latestResource: Resource | null;
}[]>> => {
  const response = await apiClient.get('/resources/latest-by-category');
  return response.data;
};
