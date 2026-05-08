import axios, { AxiosError } from 'axios';
import { parsePhoneNumberFromString } from 'libphonenumber-js';
import { getAuthToken, clearAllAuthData, getRefreshToken, refreshAccessToken, clearRefreshToken, isRefreshTokenExpired, isLoggingOut } from './auth';
import { shouldRedirectToLogin } from '@/utils/publicRoutes';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;
export const API_FILE_URL = process.env.NEXT_PUBLIC_API_FILE_URL || API_BASE_URL;

export const apiClient = axios.create({
    baseURL: `${API_BASE_URL}/v1`,
});

// Username validation response interface
export interface UsernameValidationResponse {
    statusCode: number;
    message: string;
    data: {
        available: boolean;
        message: string;
    };
}

// Phone validation response interface
export interface PhoneValidationResponse {
    statusCode: number;
    message: string;
    data: {
        available: boolean;
        message: string;
    };
}

// Validate username availability
export const validateUsername = async (username: string): Promise<UsernameValidationResponse> => {
    const response = await apiClient.get<UsernameValidationResponse>(`/profiles/validate-username/${encodeURIComponent(username)}`);
    return response.data;
};

// Normalize any international phone number to E.164 format.
// Bare local numbers (e.g. 0789...) are treated as Rwandan by default.
export const normalizePhone = (phone: string): string => {
    const cleaned = phone.replace(/\s|-|\(|\)/g, '').trim();
    if (!cleaned) return cleaned;
    const parsed = parsePhoneNumberFromString(cleaned, 'RW');
    return parsed?.format('E.164') ?? cleaned;
};

/** @deprecated use normalizePhone */
export const normalizeRwandaPhone = normalizePhone;

// Validate a phone number for any country.
// Bare local numbers (e.g. 0789...) are treated as Rwandan by default.
export const isValidPhone = (phone: string): boolean => {
    const cleaned = phone.replace(/\s|-|\(|\)/g, '').trim();
    if (!cleaned) return false;
    return parsePhoneNumberFromString(cleaned, 'RW')?.isValid() ?? false;
};

// Validate phone number availability
export const validatePhone = async (phone: string): Promise<PhoneValidationResponse> => {
    const normalized = normalizePhone(phone);
    const response = await apiClient.get<PhoneValidationResponse>(`/profiles/validate-phone/${encodeURIComponent(normalized)}`);
    return response.data;
};

// File upload client (uses different base URL)
export const fileUploadClient = axios.create({
    baseURL: `${API_FILE_URL}/v1`,
});


// Add auth token to requests
apiClient.interceptors.request.use(
    (config) => {
        // Skip auth during logout to prevent race conditions
        if (isLoggingOut()) return config;

        const token = getAuthToken();
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Add auth token to file upload requests
fileUploadClient.interceptors.request.use((config) => {
    if (isLoggingOut()) return config; // Skip auth during logout
    const token = getAuthToken();
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Helper function to get locale from pathname, cookies, or localStorage
const getLocaleFromPath = (): string => {
    if (typeof window === 'undefined') return 'en';

    const validLocales = ['en', 'fr', 'rw'];
    const defaultLocale = 'en';

    // First, try to get locale from current pathname
    const pathname = window.location.pathname;
    // Match locale pattern: /en/, /fr/, /rw/, etc. (with or without trailing slash)
    // Also handle cases like /en/login, /fr/profile, etc.
    const localeMatch = pathname.match(/^\/([a-z]{2})(?:\/|$)/);
    if (localeMatch && localeMatch[1] && validLocales.includes(localeMatch[1])) {
        // Store it in localStorage for future use
        localStorage.setItem('locale', localeMatch[1]);
        return localeMatch[1];
    }

    // If no locale in path (e.g., /login), check localStorage first
    const savedLocale = localStorage.getItem('locale');
    if (savedLocale && validLocales.includes(savedLocale)) {
        return savedLocale;
    }

    // Check cookies for locale (Next.js might store it there)
    try {
        const cookies = document.cookie.split(';');
        for (const cookie of cookies) {
            const [name, value] = cookie.trim().split('=');
            if (name === 'NEXT_LOCALE' || name === 'locale') {
                const cookieLocale = value?.trim();
                if (cookieLocale && validLocales.includes(cookieLocale)) {
                    localStorage.setItem('locale', cookieLocale);
                    return cookieLocale;
                }
            }
        }
    } catch (e) {
        // Ignore cookie parsing errors
    }

    // Check if there's a locale in the URL hash or query params (unlikely but possible)
    try {
        const urlParams = new URLSearchParams(window.location.search);
        const urlLocale = urlParams.get('locale');
        if (urlLocale && validLocales.includes(urlLocale)) {
            localStorage.setItem('locale', urlLocale);
            return urlLocale;
        }
    } catch (e) {
        // Ignore URL parsing errors
    }

    // Default to 'en' if nothing found - always ensure we have a valid locale
    localStorage.setItem('locale', defaultLocale);
    return defaultLocale;
};

// Track if we're currently refreshing to avoid multiple simultaneous refresh attempts (shared with auth.ts logic)
// Note: This is module-level, so it's shared across all instances
let isRefreshingProfile = false;
let failedQueueProfile: Array<{
    resolve: (value?: any) => void;
    reject: (error?: any) => void;
}> = [];

const processQueueProfile = (error: any, token: string | null = null) => {
    failedQueueProfile.forEach((prom) => {
        if (error) {
            prom.reject(error);
        } else {
            prom.resolve(token);
        }
    });
    failedQueueProfile = [];
};

// Handle 401 Unauthorized errors - try refresh token first, then redirect to login
apiClient.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
        const originalRequest = error.config as any;

        // Skip all 401 handling during logout to prevent token refresh race conditions
        if (isLoggingOut()) {
            return Promise.reject(error);
        }

        // Only handle 401 errors
        if (error.response?.status === 401) {
            // If we're already refreshing, queue this request
            if (isRefreshingProfile) {
                return new Promise((resolve, reject) => {
                    failedQueueProfile.push({ resolve, reject });
                })
                    .then((token) => {
                        if (originalRequest) {
                            originalRequest.headers.Authorization = `Bearer ${token}`;
                            return apiClient(originalRequest);
                        }
                    })
                    .catch((err) => {
                        return Promise.reject(err);
                    });
            }

            // Check if we have a refresh token
            const refreshToken = getRefreshToken();

            if (refreshToken && originalRequest && !originalRequest._retry) {
                // Check if refresh token is expired before attempting refresh
                if (isRefreshTokenExpired()) {
                    // Refresh token expired, redirect to login
                    if (typeof window !== 'undefined') {
                        const pathname = window.location.pathname;
                        if (shouldRedirectToLogin(pathname)) {
                            clearAllAuthData();
                            clearRefreshToken();
                            const locale = getLocaleFromPath();
                            const validLocale = locale && ['en', 'fr', 'rw'].includes(locale) ? locale : 'en';
                            const loginUrl = `/${validLocale}/signin`;
                            window.location.replace(loginUrl);
                        }
                    }
                    return Promise.reject(new Error('Refresh token expired'));
                }

                isRefreshingProfile = true;
                originalRequest._retry = true;

                try {
                    // Try to refresh the token
                    const newToken = await refreshAccessToken();

                    if (newToken) {
                        // Token refresh successful - update the original request and retry
                        originalRequest.headers.Authorization = `Bearer ${newToken}`;

                        // Process queued requests
                        processQueueProfile(null, newToken);
                        isRefreshingProfile = false;

                        // Retry the original request
                        return apiClient(originalRequest);
                    } else {
                        // Refresh token is also expired or invalid
                        throw new Error('Refresh token expired');
                    }
                } catch (refreshError) {
                    // Refresh failed - clear auth and redirect to login
                    processQueueProfile(refreshError, null);
                    isRefreshingProfile = false;

                    if (typeof window !== 'undefined') {
                        const pathname = window.location.pathname;
                        if (shouldRedirectToLogin(pathname)) {
                            // Clear all auth data including refresh token
                            clearAllAuthData();
                            clearRefreshToken();

                            // Get current locale and redirect to login page with locale
                            const locale = getLocaleFromPath();
                            const validLocale = locale && ['en', 'fr', 'rw'].includes(locale) ? locale : 'en';
                            const loginUrl = `/${validLocale}/signin`;
                            window.location.replace(loginUrl);
                        }
                    }
                    return Promise.reject(refreshError);
                }
            } else {
                // No refresh token or request already retried - redirect to login
                if (typeof window !== 'undefined') {
                    const pathname = window.location.pathname;
                    if (shouldRedirectToLogin(pathname)) {
                        // Clear all auth data
                        clearAllAuthData();
                        clearRefreshToken();

                        // Get current locale and redirect to login page with locale
                        const locale = getLocaleFromPath();
                        const validLocale = locale && ['en', 'fr', 'rw'].includes(locale) ? locale : 'en';
                        const loginUrl = `/${validLocale}/signin`;
                        window.location.replace(loginUrl);
                    }
                }
            }
        }
        return Promise.reject(error);
    }
);

// Handle 401 Unauthorized errors for file upload client - try refresh token first, then redirect to login
fileUploadClient.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
        const originalRequest = error.config as any;

        // Only handle 401 errors
        if (error.response?.status === 401) {
            // If we're already refreshing, queue this request
            if (isRefreshingProfile) {
                return new Promise((resolve, reject) => {
                    failedQueueProfile.push({ resolve, reject });
                })
                    .then((token) => {
                        if (originalRequest) {
                            originalRequest.headers.Authorization = `Bearer ${token}`;
                            return fileUploadClient(originalRequest);
                        }
                    })
                    .catch((err) => {
                        return Promise.reject(err);
                    });
            }

            // Check if we have a refresh token
            const refreshToken = getRefreshToken();

            if (refreshToken && originalRequest && !originalRequest._retry) {
                // Check if refresh token is expired before attempting refresh
                if (isRefreshTokenExpired()) {
                    // Refresh token expired, redirect to login
                    if (typeof window !== 'undefined') {
                        const pathname = window.location.pathname;
                        if (shouldRedirectToLogin(pathname)) {
                            clearAllAuthData();
                            clearRefreshToken();
                            const locale = getLocaleFromPath();
                            const validLocale = locale && ['en', 'fr', 'rw'].includes(locale) ? locale : 'en';
                            const loginUrl = `/${validLocale}/signin`;
                            window.location.replace(loginUrl);
                        }
                    }
                    return Promise.reject(new Error('Refresh token expired'));
                }

                isRefreshingProfile = true;
                originalRequest._retry = true;

                try {
                    // Try to refresh the token
                    const newToken = await refreshAccessToken();

                    if (newToken) {
                        // Token refresh successful - update the original request and retry
                        originalRequest.headers.Authorization = `Bearer ${newToken}`;

                        // Process queued requests
                        processQueueProfile(null, newToken);
                        isRefreshingProfile = false;

                        // Retry the original request
                        return fileUploadClient(originalRequest);
                    } else {
                        // Refresh token is also expired or invalid
                        throw new Error('Refresh token expired');
                    }
                } catch (refreshError) {
                    // Refresh failed - clear auth and redirect to login
                    processQueueProfile(refreshError, null);
                    isRefreshingProfile = false;

                    if (typeof window !== 'undefined') {
                        const pathname = window.location.pathname;
                        if (shouldRedirectToLogin(pathname)) {
                            // Clear all auth data including refresh token
                            clearAllAuthData();
                            clearRefreshToken();

                            // Get current locale and redirect to login page with locale
                            const locale = getLocaleFromPath();
                            const validLocale = locale && ['en', 'fr', 'rw'].includes(locale) ? locale : 'en';
                            const loginUrl = `/${validLocale}/signin`;
                            window.location.replace(loginUrl);
                        }
                    }
                    return Promise.reject(refreshError);
                }
            } else {
                // No refresh token or request already retried - redirect to login
                if (typeof window !== 'undefined') {
                    const pathname = window.location.pathname;
                    if (shouldRedirectToLogin(pathname)) {
                        // Clear all auth data
                        clearAllAuthData();
                        clearRefreshToken();

                        // Get current locale and redirect to login page with locale
                        const locale = getLocaleFromPath();
                        const validLocale = locale && ['en', 'fr', 'rw'].includes(locale) ? locale : 'en';
                        const loginUrl = `/${validLocale}/signin`;
                        window.location.replace(loginUrl);
                    }
                }
            }
        }
        return Promise.reject(error);
    }
);

export enum UserType {
    CREATIVE_ARTIST = 'CREATIVE_ARTIST',
    CREATIVE_HUB = 'CREATIVE_HUB',
    CLIENT = 'CLIENT',
    MODERATOR = 'MODERATOR',
    CREATIVE_SUPPORTER = 'CREATIVE_SUPPORTER',
    CREATIVE_SUPPORTER_COMPANY = 'CREATIVE_SUPPORTER_COMPANY',
    GUEST_USER = 'GUEST_USER',
}

export interface CreateProfileDto {
    user_type: UserType;
    username: string;
    email: string;
    official_name: string;
    representative_name?: string;
    tin_number?: string;
    stage_name?: string;
    title?: string[];
    short_bio: string;
    phone?: string;
    isEmailPublic?: boolean;
    isPhonePublic?: boolean;
    location?: string;
    profile_image_url?: string;
    banner_image_url?: string;
    profile_image_file_id?: string;
    banner_image_file_id?: string;
    company_name?: string;
    company_website?: string;
    work_experience?: WorkExperienceDto[];
    visibility?: 'PUBLIC' | 'HIDDEN';
}

export interface CreateProfileResponse {
    id: string;
    [key: string]: any;
}

export interface GetProfileResponse {
    statusCode: number;
    message: string;
    data: {
        id: string;
        user_id: string;
        username: string;
        email: string;
        official_name: string;
        [key: string]: any;
    };
}

export interface SkillItem {
    skill_id?: string;
    skill_name?: string;
    isPortfolio?: boolean;
}

export interface TagItem {
    tag_name: string;
}

export interface InformalEducationDto {
    course_name: string;
    provider?: string;
    completion_date?: string;
    is_public?: boolean;
}

export interface CertificateDto {
    certificate_name: string;
    issuing_organization?: string;
    issue_date?: string;
    expiry_date?: string;
    credential_id?: string;
    is_public?: boolean;
}

export interface WorkExperienceDto {
    job_title: string;
    company: string;
    id?: string;
    start_date: string;
    end_date?: string;
    description?: string;
}

/**
 * Create a new profile
 * 
 * Required fields:
 * - user_type: string[] (e.g., ['creative-artist'], ['creative-hub'], ['client-user'])
 * - username: string
 * - email: string
 * - official_name: string
 * - short_bio: string
 * 
 * Optional fields:
 * - stage_name: string
 * - phone: string
 * - location: string
 * - profile_image_url: string
 * - banner_image_url: string
 * - company_name: string
 * - company_website: string
 */
export const createProfile = async (data: CreateProfileDto): Promise<CreateProfileResponse> => {
    console.log('� [createProfile] Starting profile creation...');
    console.log('📝 [createProfile] Profile data:', data);
    console.log('🔑 [createProfile] Auth token check:', getAuthToken() ? 'EXISTS' : 'MISSING');
    console.log('🔍 [createProfile] localStorage authToken:', typeof window !== 'undefined' ? localStorage.getItem('authToken') ? 'EXISTS' : 'MISSING' : 'SERVER');

    try {
        const response = await apiClient.post<CreateProfileResponse>('/profiles', data);
        console.log('✅ [createProfile] Profile created successfully:', response.data);
        return response.data;
    } catch (error: any) {
        console.error('❌ [createProfile] Error creating profile:', error);
        console.error('❌ [createProfile] Error response:', error.response?.data);
        console.error('❌ [createProfile] Error status:', error.response?.status);
        console.error('❌ [createProfile] Error headers:', error.response?.headers);
        throw error;
    }
};

/**
 * Get current user's profile
 * @returns Profile data including profile ID
 */
export const getCurrentUserProfile = async (): Promise<GetProfileResponse> => {
    const response = await apiClient.get<GetProfileResponse>('/profiles/me');
    return response.data;
};

/**
 * Public profile response interface
 */
export interface PublicProfileData {
    id: string;
    username: string;
    official_name?: string;
    stage_name?: string;
    short_bio?: string;
    location?: string;
    profile_image_url?: string;
    banner_image_url?: string;
    profile_image_file_id?: string;
    banner_image_file_id?: string;
    company_name?: string;
    company_website?: string;
    user_type?: string;
    [key: string]: any;
}

export interface GetPublicProfileResponse {
    statusCode: number;
    message: string;
    data: PublicProfileData;
}

/**
 * Get public profile by username
 * @param username - Username to fetch profile for
 * @returns Profile data
 */
export const getProfileByUsername = async (username: string): Promise<GetProfileResponse> => {
    const response = await apiClient.get<GetProfileResponse>(`/profiles/public/${username}`);
    return response.data;
};

/**
 * Get public profile by username (typed response)
 * @param username - Username to fetch profile for
 * @returns Public profile data including file IDs
 */
export const getPublicProfile = async (username: string): Promise<GetPublicProfileResponse> => {
    const response = await apiClient.get<GetPublicProfileResponse>(`/profiles/${username}`);
    return response.data;
};

/**
 * Fetch file stream and return blob URL for displaying images
 * Makes API request to the file service using fileUploadClient
 * @param fileId - File ID
 * @returns Promise that resolves to a blob URL for the image
 */
export const fetchFileStream = async (fileId: string): Promise<string> => {
    try {
        const response = await fileUploadClient.get(`/files/stream/id/${fileId}`, {
            responseType: 'blob',
        });

        // Ensure contentType is a string or undefined
        let contentType: string | undefined = undefined;
        const header = response.headers['content-type'];
        if (typeof header === 'string') {
            contentType = header;
        }
        // Create a blob URL from the response
        const blob = new Blob([response.data], { type: contentType || 'image/jpeg' });
        return URL.createObjectURL(blob);
    } catch (error) {
        console.error('Error fetching file stream:', error);
        throw error;
    }
};

/**
 * Get file stream URL (direct URL construction - use when CORS is enabled)
 * @param fileId - File ID
 * @returns Direct URL to stream the file from the server
 */
export const getFileStreamUrl = (fileId: string): string => {
    return `${API_FILE_URL}/v1/files/stream/id/${fileId}`;
};

/**
 * Update profile
 * @param profileId - Profile ID
 * @param data - Profile update data
 */
export interface UpdateProfileDto {
    official_name?: string;
    stage_name?: string;
    title?: string | string[];
    short_bio?: string;
    user_type?: UserType;
    phone?: string;
    isEmailPublic?: boolean;
    isPhonePublic?: boolean;
    location?: string;
    profile_image_url?: string;
    banner_image_url?: string;
    profile_image_file_id?: string;
    banner_image_file_id?: string;
    company_name?: string;
    company_website?: string;
    representative_name?: string;
    tin_number?: string;
    work_experience?: WorkExperienceDto[];
    email?: string; // Email to match user account
    visibility?: 'PUBLIC' | 'HIDDEN';
}

export const updateProfile = async (
    profileId: string,
    data: UpdateProfileDto
): Promise<any> => {
    const response = await apiClient.put(`/profiles/${profileId}`, data);
    return response.data;
};
export const getProfileById = async (
    profileId: string,
): Promise<any> => {
    const response = await apiClient.get(`/profiles/${profileId}`);
    return response.data;
};

/**
 * Get profile completeness score
 * @param profileId - Profile ID
 * @returns Completeness score data
 */
export interface ProfileCompletenessResponse {
    statusCode: number;
    message: string;
    data: {
        score: number;
    };
}

export const getProfileCompleteness = async (profileId: string): Promise<ProfileCompletenessResponse> => {
    const response = await apiClient.get<ProfileCompletenessResponse>(`/profiles/${profileId}/completeness`);
    return response.data;
};

/**
 * Get paginated predefined skills
 * @param page - Page number (default: 1)
 * @param limit - Items per page (default: 10)
 * @param search - Search by name, category, or description
 * @param status - Filter by status (ACTIVE, INACTIVE)
 * @param is_active - Filter by active status (boolean)
 */
export interface PredefinedSkill {
    id: string;
    skill_name: string;
    skill_slug?: string;
    category_id?: string | null;
    category?: {
        id: string;
        category_name: string;
        [key: string]: any;
    } | null;
    description?: string | null;
    is_active: boolean;
    skill_status: string;
    created_at?: string;
    [key: string]: any;
}

export interface GetPredefinedSkillsResponse {
    statusCode: number;
    message: string;
    data: PredefinedSkill[]; // Direct array, not wrapped in items
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
}

export const getPredefinedSkills = async (
    search?: string
): Promise<{ statusCode: number; message: string; data: PredefinedSkill[] }> => {
    const params = new URLSearchParams();
    if (search) params.append('search', search);

    const url = search
        ? `/skills/predefined?${params.toString()}`
        : '/skills/predefined';

    const response = await apiClient.get<{ statusCode: number; message: string; data: PredefinedSkill[] }>(url);
    return response.data;
};

/**
 * Get predefined skills with pagination and filters
 * GET /api/v1/skills/predefined/paginated
 */
export const getPredefinedSkillsPaginated = async (
    page: number = 1,
    limit: number = 10,
    search?: string,
    isActive?: boolean,
    status?: string
): Promise<GetPredefinedSkillsResponse> => {
    const params: any = { page, limit };
    if (search) params.search = search;
    if (isActive !== undefined) params.is_active = isActive;
    if (status) params.status = status;

    const response = await apiClient.get<GetPredefinedSkillsResponse>('/skills/predefined/paginated', { params });
    return response.data;
};

/**
 * Professional Title interface (from /api/v1/professional-titles)
 */
export interface ProfessionalTitle {
    id: string;
    title_name: string;
    description?: string | null;
    category_id?: string;
    is_active: boolean;
    created_at: string;
    updated_at: string;
    category?: ProfessionalCategory;
}

export interface GetProfessionalTitlesResponse {
    statusCode: number;
    message: string;
    data: ProfessionalTitle[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
}

export interface GetAllProfessionalTitlesResponse {
    statusCode: number;
    message: string;
    data: ProfessionalTitle[];
}

/**
 * Get all professional titles (non-paginated, includes category data)
 * GET /api/v1/professional-titles
 */
export const getProfessionalTitles = async (
    search?: string,
    isActive?: boolean
): Promise<GetAllProfessionalTitlesResponse> => {
    const params: Record<string, string | boolean> = {};
    if (search) params.search = search;
    if (isActive !== undefined) params.is_active = isActive;

    const response = await apiClient.get<GetAllProfessionalTitlesResponse>('/professional-titles', { params });
    return response.data;
};

/**
 * Get professional titles with pagination and filters
 * GET /api/v1/professional-titles/paginated
 */
export const getProfessionalTitlesPaginated = async (
    page: number = 1,
    limit: number = 10,
    search?: string,
    isActive?: boolean
): Promise<GetProfessionalTitlesResponse> => {
    const params: any = { page, limit };
    if (search) params.search = search;
    if (isActive !== undefined) params.is_active = isActive;

    const response = await apiClient.get<GetProfessionalTitlesResponse>('/professional-titles/paginated', { params });
    return response.data;
};

/**
 * Get all predefined skills (non-paginated) - alias for getPredefinedSkills
 */
export const getAllPredefinedSkills = async (): Promise<{ statusCode: number; message: string; data: PredefinedSkill[] }> => {
    return getPredefinedSkills();
};

/**
 * Get profile skills
 * @param profileId - Profile ID
 * @returns Array of profile skills
 */
export interface ProfileSkill {
    id: string;
    creative_profile_id: string;
    skill_id?: string;
    skill_name?: string; // For backward compatibility
    skill?: {
        id: string;
        skill_name: string;
        skill_slug?: string;
        category?: string;
        description?: string;
        is_active?: boolean;
        skill_status?: string;
        [key: string]: any;
    };
    proficiency_level?: string;
    years_of_experience?: number | null;
    created_at: string;
    [key: string]: any;
}

export interface GetProfileSkillsResponse {
    statusCode: number;
    message: string;
    data: ProfileSkill[];
}

export const getProfileSkills = async (
    profileId: string
): Promise<GetProfileSkillsResponse> => {
    const response = await apiClient.get<GetProfileSkillsResponse>(
        `/skills/profile/${profileId}`
    );
    return response.data;
};

/**
 * Remove a skill from profile
 * @param profileId - Profile ID
 * @param creativeSkillId - Creative Skill ID
 */
export const deleteProfileSkill = async (
    profileId: string,
    creativeSkillId: string
): Promise<any> => {
    const response = await apiClient.delete(
        `/skills/profile/${profileId}/skill/${creativeSkillId}`
    );
    return response.data;
};

/**
 * Add multiple skills to profile at once with optional resume file ID
 * @param profileId - Profile ID
 * @param skills - Array of skills (can use skill_id OR skill_name)
 * @param resumeFileId - Optional resume file ID
 */
export const addSkillsBulk = async (
    profileId: string,
    skills: SkillItem[],
    resumeFileId?: string,
    isPortfolio?: boolean
): Promise<any> => {
    // Attach isPortfolio to each skill if provided
    const skillsWithPortfolio = isPortfolio !== undefined
        ? skills.map(skill => ({ ...skill, isPortfolio }))
        : skills;

    const payload: {
        skills: SkillItem[];
        resume_file_id?: string;
    } = {
        skills: skillsWithPortfolio
    };

    if (resumeFileId) {
        payload.resume_file_id = resumeFileId;
    }

    const response = await apiClient.post(
        `/skills/profile/${profileId}/skills/bulk`,
        payload,
        {
            headers: {
                'Content-Type': 'application/json'
            }
        }
    );
    return response.data;
};

/**
 * Add a single skill to profile
 * @param profileId - Profile ID
 * @param skillId - Skill ID (optional, if provided uses skill_id)
 * @param skillName - Skill name (optional, if provided and no skill_id, creates new skill)
 * @param resumeFileId - Optional resume file ID
 */
export const addSkillToProfile = async (
    profileId: string,
    skillId?: string,
    skillName?: string,
    resumeFileId?: string
): Promise<any> => {
    const payload: any = {};
    if (skillId) {
        payload.skill_id = skillId;
    } else if (skillName) {
        payload.skill_name = skillName;
    }
    if (resumeFileId) {
        payload.resume_file_id = resumeFileId;
    }

    const response = await apiClient.post(
        `/skills/profile/${profileId}`,
        payload
    );
    return response.data;
};

/**
 * Get tags for a profile
 * @param profileId - Profile ID
 * @returns Array of tag objects
 */
export interface GetTagsResponse {
    statusCode: number;
    message: string;
    data: Array<{
        id: string;
        creative_profile_id: string;
        tag_name: string;
        created_at: string;
    }>;
}

export const getProfileTags = async (
    profileId: string
): Promise<GetTagsResponse> => {
    const response = await apiClient.get<GetTagsResponse>(
        `/skills/profile/${profileId}/tags`
    );
    return response.data;
};

/**
 * Remove a tag from profile
 * @param profileId - Profile ID
 * @param tagId - Tag ID
 */
export const deleteProfileTag = async (
    profileId: string,
    tagId: string
): Promise<any> => {
    const response = await apiClient.delete(
        `/skills/profile/${profileId}/tags/${tagId}`
    );
    return response.data;
};

/**
 * Add multiple custom tags to profile at once
 * Maximum 5 tags per profile
 * Adds tags one by one since there's no bulk endpoint
 * @param profileId - Profile ID
 * @param tags - Array of tag objects
 */
export const addTagsBulk = async (
    profileId: string,
    tags: TagItem[]
): Promise<any> => {
    // Add tags one by one using the single tag endpoint
    // POST /api/v1/skills/profile/{profileId}/tags
    const results = [];
    for (const tag of tags) {
        try {
            const response = await apiClient.post(
                `/skills/profile/${profileId}/tags`,
                { tag_name: tag.tag_name }
            );
            results.push(response.data);
        } catch (error: any) {
            // Log error but continue with other tags
            console.error(`Error adding tag ${tag.tag_name}:`, error);
            throw error; // Re-throw to let caller handle it
        }
    }
    return { data: results };
};

/**
 * File type options for file upload
 */
export enum FileType {
    PROFILE_IMAGE = 'profile_image',
    BANNER_IMAGE = 'banner_image',
    PORTFOLIO_IMAGE = 'portfolio_image',
    PORTFOLIO_AUDIO = 'portfolio_audio',
    LEGAL_DOCUMENT = 'legal_document',
    CERTIFICATE = 'certificate',
    RESUME = 'resume',
    OTHER = 'other',
}

/**
 * Upload a file to the file service
 * @param file - File to upload
 * @param fileType - Type of file (must be one of the FileType enum values)
 * @param description - Optional description of the file
 * @returns File ID
 */
export interface FileUploadResponse {
    id: string;
    originalName: string;
    filename: string;
    filePath: string;
    fileSize: number;
    mimeType: string;
    fileType: string;
    url: string;
    uploadedAt: string;
    // Support both response structures
    statusCode?: number;
    message?: string;
    data?: {
        id: string;
        file_name: string;
        file_type: string;
        file_size: number;
        file_url: string;
        [key: string]: any;
    };
}

export const uploadFile = async (
    file: File,
    fileType: FileType | string,
    description?: string
): Promise<FileUploadResponse> => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('fileType', fileType);
    if (description) {
        formData.append('description', description);
    }

    const response = await fileUploadClient.post<FileUploadResponse>(
        '/files/upload',
        formData,
        {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        }
    );
    return response.data;
};

/**
 * Get file information by ID
 * @param fileId - File ID
 */
export interface FileInfo {
    id: string;
    originalName: string;
    filename: string;
    filePath: string;
    fileSize: number;
    mimeType: string;
    fileType: string;
    url: string;
    uploadedAt: string;
    [key: string]: any;
}

export const getFileInfo = async (
    fileId: string
): Promise<FileInfo> => {
    const response = await fileUploadClient.get<FileInfo>(
        `/files/info/${fileId}`
    );
    return response.data;
};

/**
 * Get multiple files information by IDs (batch)
 * @param fileIds - Array of file IDs
 * @returns Array of file info objects
 */
export const getFilesInfoBatch = async (
    fileIds: string[]
): Promise<FileInfo[]> => {
    if (!fileIds || fileIds.length === 0) return [];
    const response = await fileUploadClient.post<FileInfo[]>(
        '/files/info/batch',
        { fileIds }
    );
    // Handle both direct array response and wrapped { data: [...] } response
    return Array.isArray(response.data) ? response.data : (response.data as any)?.data || [];
};

/**
 * Delete a file by ID from the file service
 * @param fileId - File ID to delete
 */
export const deleteFile = async (
    fileId: string
): Promise<any> => {
    const response = await fileUploadClient.delete(
        `/files/${fileId}`
    );
    return response.data;
};

/**
 * Upload or update resume for profile using file ID
 * @param profileId - Profile ID
 * @param fileId - File ID from file upload service
 */
export interface UploadResumeDto {
    fileId: string;
    isPortfolio?: boolean;
}

export const uploadResume = async (
    profileId: string, fileId: string, isPortfolio?: boolean): Promise<any> => {
    const response = await apiClient.post(
        `/skills/profile/${profileId}/resume`,
        { fileId, isPortfolio } as UploadResumeDto
    );
    return response.data;
};

/**
 * Delete resume from profile
 * @param profileId - Profile ID
 */
export const deleteResume = async (
    profileId: string
): Promise<any> => {
    const response = await apiClient.delete(
        `/skills/profile/${profileId}/resume`
    );
    return response.data;
};

/**
 * Get all education & certificates for profile
 * @param profileId - Profile ID
 */
export interface GetEducationResponse {
    statusCode: number;
    message: string;
    data: {
        formal_education?: {
            id: string;
            institution_name: string;
            degree_type: string;
            field_of_study: string;
            start_date: string;
            end_date: string;
            is_public: boolean;
            [key: string]: any;
        };
        informal_education: Array<{
            id: string;
            course_name: string;
            provider: string;
            completion_date: string;
            description?: string;
            is_public: boolean;
            [key: string]: any;
        }>;
        certificates: Array<{
            id: string;
            certificate_name: string;
            issuing_organization: string;
            issue_date: string;
            expiry_date?: string;
            credential_id?: string;
            credential_url?: string;
            is_public: boolean;
            [key: string]: any;
        }>;
    };
}

export const getProfileEducation = async (
    profileId: string
): Promise<GetEducationResponse> => {
    const response = await apiClient.get<GetEducationResponse>(
        `/education/profile/${profileId}`
    );
    return response.data;
};

/**
 * Create/Update formal education
 * @param profileId - Profile ID
 * @param data - Formal education data
 */
export interface FormalEducationDto {
    institution_name: string;
    degree_type: string;
    field_of_study: string;
    start_date: string;
    end_date: string;
    is_public?: boolean;
}

export const updateFormalEducation = async (
    profileId: string,
    data: FormalEducationDto
): Promise<any> => {
    // POST is used for both create and update according to API docs
    const response = await apiClient.post(
        `/education/profile/${profileId}/formal`,
        data
    );
    return response.data;
};

/**
 * Delete formal education
 * @param profileId - Profile ID
 */
export const deleteFormalEducation = async (
    profileId: string
): Promise<any> => {
    const response = await apiClient.delete(
        `/education/profile/${profileId}/formal`
    );
    return response.data;
};

/**
 * Add informal education
 * @param profileId - Profile ID
 * @param data - Informal education data
 */
export interface InformalEducationDto {
    course_name: string;
    provider?: string;
    completion_date?: string;
    description?: string;
    is_public?: boolean;
}

export const addInformalEducation = async (
    profileId: string,
    data: InformalEducationDto
): Promise<any> => {
    const response = await apiClient.post(
        `/education/profile/${profileId}/informal`,
        data
    );
    return response.data;
};

/**
 * Delete informal education
 * @param profileId - Profile ID
 * @param educationId - Education record ID
 */
export const deleteInformalEducation = async (
    profileId: string,
    educationId: string
): Promise<any> => {
    const response = await apiClient.delete(
        `/education/profile/${profileId}/informal/${educationId}`
    );
    return response.data;
};

/**
 * Add multiple informal education entries at once
 * @param profileId - Profile ID
 * @param entries - Array of informal education entries
 */
export const addInformalEducationBulk = async (
    profileId: string,
    entries: InformalEducationDto[]
): Promise<any> => {
    const response = await apiClient.post(
        `/education/profile/${profileId}/informal/bulk`,
        { entries }
    );
    return response.data;
};

/**
 * Add certificate
 * @param profileId - Profile ID
 * @param data - Certificate data
 */

export const addCertificate = async (
    profileId: string,
    data: CertificateDto
): Promise<any> => {
    const response = await apiClient.post(
        `/education/profile/${profileId}/certificates`,
        data
    );
    return response.data;
};

/**
 * Update certificate
 * @param profileId - Profile ID
 * @param certificateId - Certificate ID
 * @param data - Certificate data
 */
export const updateCertificate = async (
    profileId: string,
    certificateId: string,
    data: CertificateDto
): Promise<any> => {
    const response = await apiClient.put(
        `/education/profile/${profileId}/certificates/${certificateId}`,
        data
    );
    return response.data;
};

/**
 * Delete certificate
 * @param profileId - Profile ID
 * @param certificateId - Certificate ID
 */
export const deleteCertificate = async (
    profileId: string,
    certificateId: string
): Promise<any> => {
    const response = await apiClient.delete(
        `/education/profile/${profileId}/certificates/${certificateId}`
    );
    return response.data;
};

/**
 * Add multiple certificates at once
 * @param profileId - Profile ID
 * @param entries - Array of certificate entries
 */
export const addCertificatesBulk = async (
    profileId: string,
    entries: CertificateDto[]
): Promise<any> => {
    const response = await apiClient.post(
        `/education/profile/${profileId}/certificates/bulk`,
        { entries }
    );
    return response.data;
};

// ==================== Legal Documents APIs ====================

export interface LegalDocumentType {
    id: string;
    document_type_name: string;
    description?: string;
    is_active: boolean;
}

export interface LegalDocument {
    id: string;
    profile_id: string;
    document_type_id: string;
    document_type?: LegalDocumentType;
    file_id: string;
    verification_status: 'PENDING' | 'VERIFIED' | 'REJECTED';
    verified_at?: string;
    verified_by?: string;
    rejection_reason?: string;
    created_at: string;
    updated_at: string;
}

export interface CreateLegalDocumentDto {
    document_type_id: string;
    file_id: string;
}

/**
 * Get all legal document types
 */
export const getLegalDocumentTypes = async (
    includeInactive?: boolean
): Promise<{ data: LegalDocumentType[] }> => {
    const params = includeInactive ? { includeInactive: 'true' } : {};
    const response = await apiClient.get<{ data: LegalDocumentType[] }>(
        '/legal-documents/types',
        { params }
    );
    return response.data;
};

/**
 * Upload legal document for a profile
 */
export const uploadLegalDocument = async (
    profileId: string,
    document: CreateLegalDocumentDto
): Promise<any> => {
    const response = await apiClient.post(
        `/legal-documents/profile/${profileId}/upload`,
        document
    );
    return response.data;
};

/**
 * Get all legal documents for a profile
 */
export const getProfileLegalDocuments = async (
    profileId: string
): Promise<{ data: LegalDocument[] }> => {
    const response = await apiClient.get<{ data: LegalDocument[] }>(
        `/legal-documents/profile/${profileId}`
    );
    return response.data;
};

/**
 * Delete legal document
 */
export const deleteLegalDocument = async (
    documentId: string
): Promise<any> => {
    const response = await apiClient.delete(
        `/legal-documents/${documentId}`
    );
    return response.data;
};

// ==================== Portfolio APIs ====================

export enum PortfolioItemType {
    IMAGE = 'IMAGE',
    AUDIO = 'AUDIO',
    VIDEO_EMBED = 'VIDEO_EMBED',
    EXTERNAL_LINK = 'EXTERNAL_LINK',
    PDF = 'PDF',
}

export interface PortfolioMediaFile {
    id: string;
    creative_profile_id: string;
    portfolio_item_id: string;
    file_id: string;
    file_path: string;
    file_name: string;
    file_type: string;
    file_size_bytes: number;
    mime_type: string;
    cdn_url: string;
    uploaded_at: string;
    is_primary: boolean;
    display_order: number;
    width?: number | null;
    height?: number | null;
    duration_seconds?: number | null;
    thumbnail_path?: string | null;
    audio_cover_id?: string | null; // Cover image ID for audio/image items
    audio_cover_url?: string | null; // Cover image URL for audio/image items
    created_at: string;
}

export interface PortfolioItem {
    id: string;
    profile_id?: string;
    creative_profile_id?: string;
    title: string;

    description?: string;
    item_type: PortfolioItemType | string;
    file_id?: string; // Legacy - for backward compatibility
    file_ids?: string[]; // New - array of file IDs for multiple images
    external_url?: string;
    audio_cover_id?: string; // Cover image for audio items
    category_id?: string;
    category?: ProfessionalCategory;
    skill_ids?: string[];
    skills?: PredefinedSkill[]; // Array of associated skills
    is_featured: boolean;
    visibility?: 'PUBLIC' | 'PRIVATE';
    display_order?: number;
    views_count?: number;
    created_at: string;
    updated_at: string;
    media_file?: PortfolioMediaFile;
    media_files?: PortfolioMediaFile[]; // Array of media files for multiple images
    external_link?: {
        id: string;
        portfolio_item_id: string;
        url: string;
        platform?: string | null;
        embed_code?: string | null;
        thumbnail_url?: string | null;
        created_at: string;
        [key: string]: any;
    };
}

export interface CreatePortfolioItemDto {
    title: string;
    description?: string;
    item_type: PortfolioItemType;
    file_ids?: string[]; // Array of file IDs (for multiple images, max 6)
    audio_cover_id?: string; // Cover image for audio items
    external_url?: string;
    category_id?: string;
    skill_ids?: string[]; // Array of skill IDs for multiselect
    visibility?: 'PUBLIC' | 'PRIVATE';
}

export interface UpdatePortfolioItemDto {
    title?: string;
    description?: string;
    item_type?: PortfolioItemType;
    file_ids?: string[]; // Array of file IDs (for multiple images, max 6)
    audio_cover_id?: string; // Cover image for audio items
    external_url?: string;
    category_id?: string;
    skill_ids?: string[]; // Array of skill IDs for multiselect
    is_featured?: boolean;
    visibility?: 'PUBLIC' | 'PRIVATE';
}

export interface AddExternalLinkDto {
    external_url: string;
}

/**
 * Create portfolio item
 */
export const createPortfolioItem = async (
    profileId: string,
    item: CreatePortfolioItemDto
): Promise<any> => {
    const response = await apiClient.post(
        `/portfolio/${profileId}/items/upload`,
        item
    );
    return response.data;
};

/**
 * Get portfolio items for a profile
 */
export interface ProfilePortfolioParams {
    page?: number;
    limit?: number;
    is_published?: boolean;
}

export interface ProfilePortfolioResponse {
    data: PortfolioItem[];
    total?: number;
    page?: number;
    limit?: number;
    totalPages?: number;
    hasNextPage?: boolean;
    hasPrevPage?: boolean;
}

export const getProfilePortfolioItems = async (
    profileId: string,
    params?: ProfilePortfolioParams
): Promise<ProfilePortfolioResponse> => {
    const response = await apiClient.get<ProfilePortfolioResponse>(
        `/portfolio/${profileId}/items`,
        { params }
    );
    // Map external_link to external_url if needed (API might return external_link as object with url property or as string)
    const mappedData = (response.data.data || []).map((item: any) => {
        // Handle external_link - it can be an object with url property or a string
        let externalUrl = item.external_url;
        if (!externalUrl && item.external_link) {
            if (typeof item.external_link === 'string') {
                externalUrl = item.external_link;
            } else if (item.external_link && typeof item.external_link === 'object' && item.external_link.url) {
                externalUrl = item.external_link.url;
            }
        }
        return {
            ...item,
            external_url: externalUrl || undefined,
        };
    });
    return {
        ...response.data,
        data: mappedData,
    };
};

/**
 * Get single portfolio item by ID
 */
export const getPortfolioItemById = async (
    itemId: string
): Promise<{ data: PortfolioItem }> => {
    const response = await apiClient.get<{ data: any }>(
        `/portfolio/items/${itemId}`
    );
    const raw = response.data.data;

    // Normalize external_link into external_url while preserving original object
    let externalUrl = raw.external_url;
    if (!externalUrl && raw.external_link) {
        if (typeof raw.external_link === 'string') {
            externalUrl = raw.external_link;
        } else if (raw.external_link && typeof raw.external_link === 'object' && raw.external_link.url) {
            externalUrl = raw.external_link.url;
        }
    }

    return {
        data: {
            ...raw,
            external_url: externalUrl || undefined,
        },
    };
};

/**
 * Update portfolio item
 */
export const updatePortfolioItem = async (
    profileId: string,
    itemId: string,
    updates: UpdatePortfolioItemDto
): Promise<any> => {
    const response = await apiClient.put(
        `/portfolio/${profileId}/items/${itemId}`,
        updates
    );
    return response.data;
};

/**
 * Delete portfolio item
 */
export const deletePortfolioItem = async (
    profileId: string,
    itemId: string
): Promise<any> => {
    const response = await apiClient.delete(
        `/portfolio/${profileId}/items/${itemId}`
    );
    return response.data;
};

/**
 * Add external link to portfolio item
 */
export const addPortfolioExternalLink = async (
    profileId: string,
    itemId: string,
    externalLink: AddExternalLinkDto
): Promise<any> => {
    const response = await apiClient.post(
        `/portfolio/${profileId}/items/${itemId}/external-link`,
        externalLink
    );
    return response.data;
};

// Alias for consistency
export const addExternalLinkToPortfolioItem = addPortfolioExternalLink;

// ========== Portfolio Favorites API ==========

export interface PortfolioFavoritesResponse {
    data?: PortfolioItem[];
    total?: number;
    totalPages?: number;
    page?: number;
    limit?: number;
    hasNextPage?: boolean;
    hasPrevPage?: boolean;
}

/**
 * Add portfolio item to current user's favorites.
 * POST /api/v1/portfolio/favorites/add/{itemId}
 * Users cannot favorite their own items (403).
 */
export const addPortfolioFavorite = async (itemId: string): Promise<{ message?: string }> => {
    const response = await apiClient.post(`/portfolio/favorites/add/${itemId}`);
    return response.data;
};

/**
 * Remove portfolio item from current user's favorites.
 * DELETE /api/v1/portfolio/favorites/remove/{itemId}
 */
export const removePortfolioFavorite = async (itemId: string): Promise<{ message?: string }> => {
    const response = await apiClient.delete(`/portfolio/favorites/remove/${itemId}`);
    return response.data;
};

/**
 * Get current user's favorite portfolio items (paginated).
 * GET /api/v1/portfolio/favorites?page=&limit=
 */
export const getPortfolioFavorites = async (
    page: number = 1,
    limit: number = 50
): Promise<PortfolioFavoritesResponse & { data: PortfolioItem[] }> => {
    const response = await apiClient.get<PortfolioFavoritesResponse & { data: PortfolioItem[] }>(
        '/portfolio/favorites',
        { params: { page, limit } }
    );
    return response.data;
};

/**
 * Get single favorite item details by itemId.
 * GET /api/v1/portfolio/favorites/item/{itemId}
 * 404 if not in favorites.
 */
export const getPortfolioFavoriteItem = async (
    itemId: string
): Promise<{ data: PortfolioItem }> => {
    const response = await apiClient.get<{ data: PortfolioItem }>(
        `/portfolio/favorites/item/${itemId}`
    );
    return response.data;
};

// ========== Project Inquiry Messages API ==========

export type ProjectInquiryDuration =
    | 'ONE_WEEK'
    | 'TWO_WEEKS'
    | 'THREE_WEEKS'
    | 'ONE_MONTH'
    | 'TWO_MONTHS'
    | 'THREE_MONTHS'
    | 'SIX_MONTHS'
    | 'ONE_YEAR'
    | 'OVER_ONE_YEAR'
    | 'FLEXIBLE';

export interface ProjectInquiryMessageDto {
    senderProfileId?: string;
    senderName?: string;
    senderEmail?: string;
    senderPhone?: string;
    receiverProfileId: string;
    details: string;
    duration: ProjectInquiryDuration;
    availableBudget: number;
    budgetCurrency?: 'RWF' | 'USD' | 'EUR' | 'GBP' | string;
    isBudgetNegotiable: boolean;
}

export interface ProjectInquiryMessageResponse {
    statusCode: number;
    message: string;
    data?: unknown;
}

/**
 * Send a project inquiry message to a profile.
 * POST /api/v1/messages/project-inquiry
 */
export const sendProjectInquiryMessage = async (
    payload: ProjectInquiryMessageDto
): Promise<ProjectInquiryMessageResponse> => {
    const response = await apiClient.post<ProjectInquiryMessageResponse>(
        '/messages/project-inquiry',
        payload
    );
    return response.data;
};

/**
 * Social Links APIs
 */

export interface SocialMediaPlatform {
    id: string;
    platform_name: string;
    platform_slug: string;
    base_url?: string;
    icon_name?: string;
    display_order: number;
    is_active: boolean;
    created_at: string;
    updated_at: string;
}

export interface SocialLink {
    id: string;
    creative_profile_id: string;
    platform_id: string;
    profile_url: string;
    created_at: string;
    updated_at: string;
    platform?: SocialMediaPlatform;
}

export interface GetSocialPlatformsResponse {
    statusCode: number;
    message: string;
    data: SocialMediaPlatform[];
}

export interface GetProfileSocialLinksResponse {
    statusCode: number;
    message: string;
    data: SocialLink[];
}

export interface AddSocialLinkDto {
    profile_url: string;
}

export interface UpdateSocialLinkDto {
    profile_url: string;
}

export interface BulkAddSocialLinksDto {
    links: Array<{ profile_url: string }>;
}

/**
 * Get all active social media platforms
 */
export const getSocialMediaPlatforms = async (): Promise<GetSocialPlatformsResponse> => {
    const response = await apiClient.get<GetSocialPlatformsResponse>('/social-links/platforms');
    return response.data;
};

/**
 * Get profile social links
 */
export const getProfileSocialLinks = async (profileId: string): Promise<GetProfileSocialLinksResponse> => {
    const response = await apiClient.get<GetProfileSocialLinksResponse>(`/social-links/profile/${profileId}`);
    return response.data;
};

/**
 * Add social link to profile
 */
export const addProfileSocialLink = async (
    profileId: string,
    link: AddSocialLinkDto
): Promise<any> => {
    const response = await apiClient.post(`/social-links/profile/${profileId}`, link);
    return response.data;
};

/**
 * Update social link
 */
export const updateProfileSocialLink = async (
    profileId: string,
    linkId: string,
    link: UpdateSocialLinkDto
): Promise<any> => {
    const response = await apiClient.put(`/social-links/profile/${profileId}/${linkId}`, link);
    return response.data;
};

/**
 * Delete social link
 */
export const deleteProfileSocialLink = async (
    profileId: string,
    linkId: string
): Promise<any> => {
    const response = await apiClient.delete(`/social-links/profile/${profileId}/${linkId}`);
    return response.data;
};

/**
 * Add multiple social links to profile at once
 */
export const addProfileSocialLinksBulk = async (
    profileId: string,
    links: BulkAddSocialLinksDto
): Promise<any> => {
    const response = await apiClient.post(`/social-links/profile/${profileId}/bulk`, links);
    return response.data;
};

/**
 * Professional Categories APIs
 */

export interface ProfessionalCategory {
    id: string;
    category_name: string;
    category_slug: string;
    description?: string;
    icon_name?: string;
    display_order: number;
    is_active: boolean;
    created_at: string;
    updated_at: string;
}

export interface ProfileCategory {
    id: string;
    creative_profile_id?: string;
    professional_category_id?: string;
    is_primary?: boolean;
    created_at?: string;
    updated_at?: string;
    category?: ProfessionalCategory;
    // Direct category fields (when API returns category data directly)
    category_name?: string;
    category_slug?: string;
    description?: string;
    display_order?: number;
    category_status?: string;
    is_active?: boolean;
}

export interface GetCategoriesResponse {
    statusCode: number;
    message: string;
    data: ProfessionalCategory[];
}

export interface GetProfileCategoriesResponse {
    statusCode: number;
    message: string;
    data: ProfileCategory[];
}

export interface AssignCategoryDto {
    professional_category_id: string;
}

export interface BulkAssignCategoriesDto {
    categories: Array<{
        professional_category_id: string;
    }>;
}

/**
 * Get all active professional categories
 * @param search Optional search query to filter categories by name
 */
export const getCategories = async (search?: string): Promise<GetCategoriesResponse> => {
    const params = search ? { search } : {};
    const response = await apiClient.get<GetCategoriesResponse>('/categories', { params });
    return response.data;
};

/**
 * Get categories with pagination and filters
 */
export const getCategoriesPaginated = async (
    page: number = 1,
    limit: number = 10,
    search?: string,
    isActive?: boolean,
    status?: string
): Promise<any> => {
    const params: any = { page, limit };
    if (search) params.search = search;
    if (isActive !== undefined) params.is_active = isActive;
    if (status) params.status = status;
    const response = await apiClient.get('/categories/paginated', { params });
    return response.data;
};

/**
 * Assign category to profile
 */
export const assignCategoryToProfile = async (
    profileId: string,
    category: AssignCategoryDto
): Promise<any> => {
    const response = await apiClient.post(`/categories/profile/${profileId}`, category);
    return response.data;
};

/**
 * Get profile categories
 */
export const getProfileCategories = async (profileId: string): Promise<GetProfileCategoriesResponse> => {
    const response = await apiClient.get<GetProfileCategoriesResponse>(`/categories/profile/${profileId}`);
    return response.data;
};

/**
 * Assign multiple categories to profile at once
 */
export const assignCategoriesBulk = async (
    profileId: string,
    categories: BulkAssignCategoriesDto
): Promise<any> => {
    const response = await apiClient.post(`/categories/profile/${profileId}/bulk`, categories);
    return response.data;
};

/**
 * Remove category from profile
 */
export const removeCategoryFromProfile = async (
    profileId: string,
    categoryId: string
): Promise<any> => {
    const response = await apiClient.delete(`/categories/profile/${profileId}/category/${categoryId}`);
    return response.data;
};

/**
 * Application types and interfaces
 */
export type ApplicationStatus = 'SUBMITTED' | 'SHORTLISTED' | 'HIRED' | 'REJECTED' | 'WITHDRAWN';

export interface Application {
    id: string;
    job_id?: string;
    job_title?: string;
    job_description?: string;
    status: ApplicationStatus;
    submitted_at?: string;
    updated_at?: string;
    contact_information?: string;
    location?: string;
    created_at?: string;
    [key: string]: any; // Allow for additional fields
}
export interface IApplicantDetails {
    id?: string;
    email?: string;
    official_name?: string;
    stage_name?: string;
    phone?: string;
    resume_url?: string;
    resume_file_id?: string;
    linkedin_url?: string;
    [key: string]: any;


}
export interface Applicants {
    id: string;
    opportunity_id?: string;
    creative_profile_id?: string;
    cover_note?: string;
    expected_budget?: string;
    availability_start_date?: string;
    status: ApplicationStatus;
    created_at?: string;
    updated_at?: string;
    status_changed_at?: string;
    status_changed_by?: string;
    applicant_details?: IApplicantDetails;
    [key: string]: any; // Allow for additional fields
}

export interface GetApplicationsResponse {
    statusCode: number;
    message: string;
    data: Application[];
    total?: number;
    page?: number;
    limit?: number;
    totalPages?: number;
    hasNextPage?: boolean;
    hasPrevPage?: boolean;
}
export interface GetApplicantsResponse {
    statusCode: number;
    message: string;
    data: Application[];
    total?: number;
    page?: number;
    limit?: number;
    totalPages?: number;
    hasNextPage?: boolean;
    hasPrevPage?: boolean;
}

export interface GetExternalApplicantsResponse {
    statusCode: number;
    message: string;
    data: Application[];
    total?: number;
    page?: number;
    limit?: number;
    totalPages?: number;
    hasNextPage?: boolean;
    hasPrevPage?: boolean;
}

/**
 * Get applications submitted by current user
 */
export const getMyApplications = async (
    page: number = 1,
    limit: number = 20,
    status?: ApplicationStatus
): Promise<GetApplicationsResponse> => {
    const params = new URLSearchParams();
    params.append('page', page.toString());
    params.append('limit', limit.toString());
    if (status) {
        params.append('status', status);
    }

    const response = await apiClient.get<GetApplicationsResponse>(
        `/applications/my/applications?${params.toString()}`
    );
    return response.data;
};
/**
 * Get all applicants submitted on jobs posted by current user
 */
export const getApplicants = async (
    opportunityId: string,
    page: number = 1,
    limit: number = 20,
    status?: ApplicationStatus
): Promise<GetApplicantsResponse> => {
    const params = new URLSearchParams();
    params.append('page', page.toString());
    params.append('limit', limit.toString());
    if (status) {
        params.append('status', status);
    }

    const response = await apiClient.get<GetApplicantsResponse>(
        `/applications/opportunities/${opportunityId}`,
        {
            params: {
                page,
                limit,
                status
            }
        }
    );
    return response.data;
};

/**
 * Get external applicants for one posted opportunity.
 */
export const getExternalApplicants = async (
    opportunityId: string,
    page: number = 1,
    limit: number = 20
): Promise<GetExternalApplicantsResponse> => {
    const response = await apiClient.get<GetExternalApplicantsResponse>(
        `/applications/external/${opportunityId}`,
        {
            params: {
                page,
                limit,
            },
        }
    );
    return response.data;
};

// ============ SERVICES API ============

export interface ProfileService {
    id: string;
    service_name: string;
    description?: string;
    service_image_id?: string;
    price: number;
    currency: string;
    visibility?: 'PUBLIC' | 'PRIVATE';
    created_at?: string;
    updated_at?: string;
    [key: string]: any;
}

export interface CreateServiceDto {
    service_name: string;
    description?: string;
    service_image_id?: string;
    price: number;
    currency: string;
    visibility?: 'PUBLIC' | 'PRIVATE';
}

export interface UpdateServiceDto {
    service_name?: string;
    description?: string;
    service_image_id?: string;
    price?: number;
    currency?: string;
    visibility?: 'PUBLIC' | 'PRIVATE';
}

/**
 * Get all services for a profile
 * GET /api/v1/profiles/{profileId}/services
 */
export const getProfileServices = async (
    profileId: string
): Promise<{ statusCode: number; message: string; data: ProfileService[] }> => {
    const response = await apiClient.get(`/profiles/${profileId}/services`);
    return response.data;
};

/**
 * Get a specific service by ID
 * GET /api/v1/profiles/{profileId}/services/{serviceId}
 */
export const getProfileService = async (
    profileId: string,
    serviceId: string
): Promise<{ statusCode: number; message: string; data: ProfileService }> => {
    const response = await apiClient.get(`/profiles/${profileId}/services/${serviceId}`);
    return response.data;
};

/**
 * Add a service to profile
 * POST /api/v1/profiles/{profileId}/services
 */
export const addProfileService = async (
    profileId: string,
    data: CreateServiceDto
): Promise<{ statusCode: number; message: string; data: ProfileService }> => {
    const response = await apiClient.post(`/profiles/${profileId}/services`, data);
    return response.data;
};

/**
 * Update a service
 * PUT /api/v1/profiles/{profileId}/services/{serviceId}
 */
export const updateProfileService = async (
    profileId: string,
    serviceId: string,
    data: UpdateServiceDto
): Promise<{ statusCode: number; message: string; data: ProfileService }> => {
    const response = await apiClient.put(`/profiles/${profileId}/services/${serviceId}`, data);
    return response.data;
};

/**
 * Remove a service from profile
 * DELETE /api/v1/profiles/{profileId}/services/{serviceId}
 */
export const deleteProfileService = async (
    profileId: string,
    serviceId: string
): Promise<any> => {
    const response = await apiClient.delete(`/profiles/${profileId}/services/${serviceId}`);
    return response.data;
};

/**
 * Creative Supporter Title interface (from /api/v1/creative-supporter-titles)
 */
export interface CreativeSupporterTitle {
    id: string;
    title_name: string;
    description?: string | null;
    category_id: string;
    is_active: boolean;
    created_at: string;
    updated_at: string;
    category: ProfessionalCategory;
}

export interface GetCreativeSupporterTitlesResponse {
    statusCode: number;
    message: string;
    data: CreativeSupporterTitle[];
}

/**
 * Get creative supporter titles with optional category filter
 * GET /api/v1/creative-supporter-titles
 * @param categoryId - Optional category ID to filter titles
 * @param search - Optional search query
 * @param isActive - Optional filter for active titles only
 */
export const getCreativeSupporterTitles = async (
    categoryId?: string,
    search?: string,
    isActive?: boolean
): Promise<GetCreativeSupporterTitlesResponse> => {
    const params: Record<string, string | boolean> = {};
    if (categoryId) params.category_id = categoryId;
    if (search) params.search = search;
    if (isActive !== undefined) params.is_active = isActive;

    const response = await apiClient.get<GetCreativeSupporterTitlesResponse>('/creative-supporter-titles', { params });
    return response.data;
};

/**
 * Assign creative supporter titles to a profile
 */
export const assignCreativeSupporterTitles = async (
    profileId: string,
    titleIds: string[]
): Promise<any> => {
    const response = await apiClient.post(`/creative-supporter-titles/profile/${profileId}/assign`, {
        title_ids: titleIds,
    });
    return response.data;
};

/**
 * Assign creative supporter categories to a profile
 */
export const assignCreativeSupporterCategories = async (
    profileId: string,
    categoryIds: string[]
): Promise<any> => {
    const response = await apiClient.post(`/creative-supporter-categories/profile/${profileId}/assign`, {
        category_ids: categoryIds,
    });
    return response.data;
};

