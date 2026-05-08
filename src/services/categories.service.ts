import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

const apiClient = axios.create({
    baseURL: `${API_BASE_URL}/v1`,
});

export interface ProfessionalCategory {
    id: string;
    category_name: string;
    category_slug: string;
    category_attachment_id?: string;
    category_attachment_url?: string;
    description?: string;
    icon_name?: string;
    icon_file_id?: string;
    icon_file_name?: string;
    /** Direct icon URL if provided by API */
    icon_file_url?: string;
    display_order: number;
    is_active: boolean;
    created_at: string;
    category_color?:string;
    updated_at: string;
}

export interface GetCategoriesResponse {
    statusCode: number;
    message: string;
    data: ProfessionalCategory[];
}

export interface CategorySkill {
    id: string;
    skill_name: string;
    skill_slug: string;
    category_id: string;
    description?: string | null;
    is_active: boolean;
    skill_status?: string;
    created_at?: string;
}

export interface CategoryWithSkills extends ProfessionalCategory {
    skills: CategorySkill[];
}

export interface GetCategoriesWithSkillsResponse {
    statusCode: number;
    message: string;
    data: CategoryWithSkills[];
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
 * Get all active categories with their active skills
 * API: GET /api/v1/categories/withSkills
 */
export const getCategoriesWithSkills = async (search?: string): Promise<GetCategoriesWithSkillsResponse> => {
    const params = search ? { search } : {};
    const response = await apiClient.get<GetCategoriesWithSkillsResponse>('/categories/withSkills', { params });
    return response.data;
};

/**
 * Get category by slug
 * @param slug Category slug
 */
export const getCategoryBySlug = async (slug: string): Promise<{ data: ProfessionalCategory | null }> => {
    try {
        const response = await getCategories();
        const category = response.data.find(c => c.category_slug === slug);
        return { data: category || null };
    } catch (error) {
        console.error('Error fetching category by slug:', error);
        return { data: null };
    }
};

/**
 * Get categories with pagination and filters
 * API: GET /api/v1/categories/paginated?page=1&limit=6&status=ACTIVE
 */
export const getCategoriesPaginated = async (
    page: number = 1,
    limit: number = 10,
    search?: string,
    isActive: boolean = true,
    status?: 'ACTIVE' | 'INACTIVE'
): Promise<any> => {
    const params: any = { page, limit };
    if (search) params.search = search;
    if (status) params.status = status;
    else if (isActive !== undefined) params.is_active = isActive;
    const response = await apiClient.get('/categories/paginated', { params });
    return response.data;
};

/**
 * [ADMIN ONLY] Create a new professional category
 * API: POST /api/v1/categories
 */
export const createProfessionalCategory = async (data: {
    category_name: string;
    description: string;
    category_attachment_id?: string;
    category_status?: 'ACTIVE' | 'INACTIVE';
}): Promise<any> => {
    const token = typeof window !== 'undefined' 
        ? localStorage.getItem('authToken') || sessionStorage.getItem('authToken')
        : null;
    
    const response = await apiClient.post('/categories', data, {
        headers: {
            Authorization: token ? `Bearer ${token}` : '',
        },
    });
    return response.data;
};

/**
 * [ADMIN ONLY] Update a professional category
 * API: PUT /api/v1/categories/{categoryId}
 */
export const updateProfessionalCategory = async (
    categoryId: string,
    data: {
        category_name?: string;
        description?: string;
        category_attachment_id?: string;
        display_order?: number;
        is_active?: boolean;
        category_status?: 'ACTIVE' | 'INACTIVE';
    }
): Promise<any> => {
    const token = typeof window !== 'undefined' 
        ? localStorage.getItem('authToken') || sessionStorage.getItem('authToken')
        : null;
    
    const response = await apiClient.put(`/categories/${categoryId}`, data, {
        headers: {
            Authorization: token ? `Bearer ${token}` : '',
        },
    });
    return response.data;
};

/**
 * [ADMIN ONLY] Delete a professional category
 * API: DELETE /api/v1/categories/{categoryId}
 */
export const deleteProfessionalCategory = async (categoryId: string): Promise<any> => {
    const token = typeof window !== 'undefined' 
        ? localStorage.getItem('authToken') || sessionStorage.getItem('authToken')
        : null;
    
    const response = await apiClient.delete(`/categories/${categoryId}`, {
        headers: {
            Authorization: token ? `Bearer ${token}` : '',
        },
    });
    return response.data;
};
