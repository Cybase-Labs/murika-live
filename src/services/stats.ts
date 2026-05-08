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

export interface StatsResponse {
    statusCode: number;
    message: string;
    data: {
        profiles: Array<{
            user_type: string;
            count: number;
        }>;
        opportunities: Array<{
            opportunity_type: string;
            count: number;
        }>;
        totalProfiles: number;
        totalOpportunities: number;
        knowledgeHub: {
            resources: number;
        };
    };
}

/**
 * Get platform statistics
 */
export const getStats = async (): Promise<StatsResponse> => {
    const response = await apiClient.get('/stats');
    return response.data;
};
