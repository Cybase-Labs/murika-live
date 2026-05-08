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

export interface ProfileFilters {
    page?: number;
    limit?: number;
    search?: string;
    user_type?: ('CREATIVE_ARTIST' | 'CLIENT' | 'CREATIVE_HUB' | 'MODERATOR')[];
    profile_status?: 'ACTIVE' | 'INACTIVE' | 'DELETED';
    is_verified?: boolean;
    location?: string;
    skills?: string[];
    categories?: string[];
}

export interface CreativeProfile {
    id: string;
    user_id: string;
    username: string;
    title: string | null;
    email: string;
    official_name: string;
    stage_name: string;
    short_bio: string;
    phone: string;
    profile_image_file_id: string | null;
    profile_image_url: string;
    user_type: 'CREATIVE_ARTIST' | 'CLIENT' | 'CREATIVE_HUB' | 'MODERATOR';
    banner_image_file_id: string | null;
    banner_image_url: string;
    location: string | null;
    company_name: string | null;
    company_website: string | null;
    is_verified: boolean;
    isEmailPublic: boolean;
    isPhonePublic: boolean;
    is_deleted: boolean;
    profile_status: 'ACTIVE' | 'INACTIVE' | 'DELETED';
    verification_requested_at: string;
    verified_at: string | null;
    profile_completeness_score: string;
    resume_file_id: string | null;
    resume_url: string | null;
    work_experience: Array<{
        company: string;
        end_date: string;
        job_title: string;
        start_date: string;
        description: string;
    }>;
    tin_number: string | null;
    representative_name: string | null;
    created_at: string;
    updated_at: string;
}

export interface GetProfilesResponse {
    statusCode: number;
    message: string;
    data: CreativeProfile[];
    meta?: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    };
}

/**
 * Get creative profiles with optional filters
 */
export const getCreativeProfiles = async (filters?: ProfileFilters): Promise<GetProfilesResponse> => {
    const params: any = {};

    if (filters) {
        if (filters.page) params.page = filters.page;
        if (filters.limit) params.limit = filters.limit;
        if (filters.search) params.search = filters.search;
        if (filters.user_type && filters.user_type.length > 0) {
            params.user_type = filters.user_type;
        }
        if (filters.profile_status) params.profile_status = filters.profile_status;
        if (filters.is_verified !== undefined) params.is_verified = filters.is_verified;
        if (filters.location) params.location = filters.location;
        if (filters.skills && filters.skills.length > 0) {
            params.skills = filters.skills.join(',');
        }
        if (filters.categories && filters.categories.length > 0) {
            params.categories = filters.categories.join(',');
        }
    }

    const response = await apiClient.get<GetProfilesResponse>('/profiles/seeded', { params });
    return response.data;
};
