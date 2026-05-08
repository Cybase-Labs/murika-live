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

export interface CreateOpportunityRequest {
  title: string;
  description: string;
  opportunity_type: 'PROJECT' | 'FULL_TIME_JOB' | 'PART_TIME_JOB';
  target_audience: 'INDIVIDUALS' | 'FIRMS';
  work_location: 'REMOTE' | 'ON_SITE' | 'HYBRID';
  employment_type: 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'VOLUNTEER_UNPAID';
  category_ids: string[];
  has_budget: boolean;
  budget_min?: number;
  budget_max?: number;
  budget_currency?: string;
  is_volunteer: boolean;
  city?: string;
  country?: string;
  skill_ids?: string[];
  duration_weeks?: number;
  start_date?: string;
  application_deadline?: string;
  years_of_experience?: number;
  minimum_education_level?: string;
  bonus_skills?: string;
  job_description?: string;
  qualifications?: string;
  average_salary?: number;
}

export interface CreateOpportunityResponse {
  data: {
    id: string;
    title: string;
    status: string;
  };
  message: string;
}

export const createOpportunity = async (data: CreateOpportunityRequest): Promise<CreateOpportunityResponse> => {
  const response = await apiClient.post<CreateOpportunityResponse>('/opportunities', data);
  return response.data;
};

export interface OpportunityFilters {
  page?: number;
  limit?: number;
  opportunity_type?: 'PROJECT' | 'FULL_TIME_JOB' | 'PART_TIME_JOB' | 'CONTRACT' | 'COLLABORATION' | 'INTERNSHIP';
  category_ids?: string[];
  work_location?: 'REMOTE' | 'ON_SITE' | 'HYBRID';
  has_budget?: boolean;
  target_audience?: 'INDIVIDUALS' | 'FIRMS' | 'BOTH';
  employment_type?: 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'FREELANCE' | 'TEMPORARY' | 'VOLUNTEER_UNPAID';
  keyword?: string;
  skills?: string[];
  sort_by?: 'newest' | 'deadline';
  date_from?: string;
  date_to?: string;
  status?: 'DRAFT' | 'PUBLISHED' | 'CLOSED' | 'REMOVED';
  is_volunteer?: boolean;
  country?: string;
  city?: string;
  max_budget?: number;
  min_budget?: number;
}

export const getOpportunities = async (limit?: any, categoryIds?: string[], filters?: OpportunityFilters): Promise<any> => {
  const params: any = { limit };

  // Legacy support for direct categoryIds parameter
  if (categoryIds && categoryIds.length > 0) {
    params.category_ids = categoryIds.join(',');
  }

  // Apply additional filters if provided
  if (filters) {
    if (filters.page) params.page = filters.page;
    if (filters.limit) params.limit = filters.limit;
    if (filters.opportunity_type) params.opportunity_type = filters.opportunity_type;
    if (filters.category_ids && filters.category_ids.length > 0) {
      params.category_ids = filters.category_ids.join(',');
    }
    if (filters.work_location) params.work_location = filters.work_location;
    if (filters.has_budget !== undefined) params.has_budget = filters.has_budget;
    if (filters.target_audience) params.target_audience = filters.target_audience;
    if (filters.employment_type) params.employment_type = filters.employment_type;
    if (filters.keyword) params.keyword = filters.keyword;
    if (filters.skills && filters.skills.length > 0) params.skills = filters.skills.join(',');
    if (filters.sort_by) params.sort_by = filters.sort_by;
    if (filters.date_from) params.date_from = filters.date_from;
    if (filters.date_to) params.date_to = filters.date_to;
    if (filters.status) params.status = filters.status;
    if (filters.is_volunteer !== undefined) params.is_volunteer = filters.is_volunteer;
    if (filters.country) params.country = filters.country;
    if (filters.city) params.city = filters.city;
    if (filters.max_budget) params.max_budget = filters.max_budget;
    if (filters.min_budget) params.min_budget = filters.min_budget;
  }

  const response = await apiClient.get('/opportunities', { params });
  return response.data;
};

export interface PortfolioFilters {
  page?: number;
  limit?: number;
  item_type?: 'IMAGE' | 'AUDIO' | 'VIDEO_EMBED' | 'EXTERNAL_LINK';
  is_featured?: boolean;
  category_ids?: string[];
  skill_ids?: string[];
}

export const getPortfolios = async (limit?: any, categoryIds?: string[], filters?: PortfolioFilters): Promise<any> => {
  const params: any = { limit };

  // Legacy support for direct categoryIds parameter
  if (categoryIds && categoryIds.length > 0) {
    params.category_ids = categoryIds.join(',');
  }

  // Apply additional filters if provided
  if (filters) {
    if (filters.page) params.page = filters.page;
    if (filters.limit) params.limit = filters.limit;
    if (filters.item_type) params.item_type = filters.item_type;
    if (filters.is_featured !== undefined) params.is_featured = filters.is_featured;
    if (filters.category_ids && filters.category_ids.length > 0) {
      params.category_ids = filters.category_ids.join(',');
    }
    if (filters.skill_ids && filters.skill_ids.length > 0) {
      params.skill_ids = filters.skill_ids.join(',');
    }
  }

  const response = await apiClient.get('/portfolio/items/all', { params });
  return response.data;
};

export const publishOpportunity = async (opportunityId: string): Promise<any> => {
  const response = await apiClient.post(`/opportunities/${opportunityId}/publish`);
  return response.data;
};

export const hardDeleteOpportunity = async (opportunityId: string): Promise<any> => {
  const response = await apiClient.delete(`/opportunities/${opportunityId}/hard`);
  return response.data;
};