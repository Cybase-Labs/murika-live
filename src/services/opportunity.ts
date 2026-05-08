import { apiClient, fileUploadClient } from "./profile";
export enum EOpportunityType {
    PROJECT = "PROJECT",
    FULL_TIME_JOB = "FULL_TIME_JOB",
    PART_TIME_JOB = "PART_TIME_JOB",
    CONTRACT = "CONTRACT",
    COLLABORATION = "COLLABORATION",
    INTERNSHIP = "INTERNSHIP"

}

export enum ETargetAudience {
    INDIVIDUALS = "INDIVIDUALS",
    FIRMS = "FIRMS",
    BOTH = "BOTH"
}

export enum EWorkLocation {
    ON_SITE = "ON_SITE",
    REMOTE = "REMOTE",
    HYBRID = "HYBRID"
}

export enum EEmploymentType {
    FULL_TIME = "FULL_TIME",
    PART_TIME = "PART_TIME",
    CONTRACT = "CONTRACT",
    FREELANCE = "FREELANCE",
    TEMPORARY = "TEMPORARY",
    VOLUNTEER_UNPAID = "VOLUNTEER_UNPAID",
}

export enum EStatus {
    DRAFT = "DRAFT",
    PUBLISHED = "PUBLISHED",
    CLOSED = "CLOSED",
    REMOVED = "REMOVED"

}
export interface IFetchOpportunitiesFilterPayload {
    opportunity_type?: EOpportunityType;
    target_audience?: ETargetAudience;
    category_id?: string;
    category_ids?: string[];
    work_location?: EWorkLocation;
    employment_type?: EEmploymentType;
    min_budget?: number;
    max_budget?: number;
    city?: string;
    country?: string;
    is_volunteer?: boolean;
    page?: number;
    limit?: number;
    status?: EStatus;
    skills?: string; // Comma-separated skills for filtering
    keyword?: string;
    sort_by?: 'newest' | 'deadline';
}

export interface IWorkExperience {
    job_title: string,
    company: string,
    start_date: string,
    end_date?: string,
    is_present?: boolean,
    description?: string
}

export interface IEducationLevel {
    school: string,
    degree: string,
    graduation_year: string
}
export interface IApplyJobDto {
    cover_note: string,
    resume_file_id: string,
    profile_url?: string,
    linkedin_url?: string,
    work_experience: IWorkExperience[],
    education: IEducationLevel[],
    expected_budget?: number,
    availability_start_date: string,
}

export interface IFetchMyOpportunitiesPayload {
    page?: number
    limit?: number
    status?: "DRAFT" | "PUBLISHED" | "CLOSED" | "REMOVED"
    sort_by?: 'newest' | 'deadline'
}
/**
 * Get All Posted opportunities
 * 
 */
// GET
// /api/v1/events/my-events
// Get my events (organizer’s own) with full details


// Parameters
// Try it out
// Name	Description
// page
// number
// (query)
// Page number (1-based)

// page
// limit
// number
// (query)
// Items per page

// limit
// search
// string
// (query)
// Search by title/description

// search
// sortBy
// string
// (query)
// Sort by (startAt, createdAt, viewsCount)

// sortBy
// sortOrder
// string
// (query)
// Sort order (ASC, DESC)

// sortOrder

export const fetchMyEvents = async (page: number = 1, limit: number = 20, search?: string, sortBy?: string, sortOrder?: string) => {
    try {
        const params: any = {
            page,
            limit,
        };
        if (search) {
            params.search = search;
        }
        if (sortBy) {
            params.sortBy = sortBy;
        }
        if (sortOrder) {
            params.sortOrder = sortOrder;
        }
        const response = await apiClient.get('/events/my-events', { params });
        return response.data;
    } catch (error) {
        throw error;
    }
}

export const fetchOpportunities = async (payload: IFetchOpportunitiesFilterPayload) => {
    try {
        const response = await apiClient.get('/opportunities', { params: payload });
        return response.data;
    } catch (error) {
        throw error;
    }
}
/**
 * Get opportunities created by user
 */

export const fetchMyOpportunities = async (payload: IFetchMyOpportunitiesPayload) => {
    try {
        const response = await apiClient.get('/opportunities/my/created', { params: payload });
        return response.data;

    }
    catch (error) {
        throw error
    }
}
/**
 * Get Opportunity by Id
 * @param id 
 * @returns 
 */

export const fetchOpportunityById = async (id: string) => {
    try {
        const response = await apiClient.get(`/opportunities/${id}`);
        return response.data;
    } catch (error) {
        throw error;
    }
}

/**
 * Apply to Job
 * @param {IApplyJobDto} payload
 * @returns {Promise<any>} 
 */

export const applyToJob = async (jobId: string, payload: IApplyJobDto) => {
    try {
        const response = await apiClient.post(`/applications/opportunities/${jobId}`, payload);
        return response.data;
    } catch (error) {
        throw error;
    }
}

/**
 * Track external applicant (call before redirecting user to external application link).
 * POST api/v1/applications/externalApplicants/:applicationId
 */
export const trackExternalApplicant = async (applicationId: string) => {
    const response = await apiClient.post(`/applications/externalApplicants/${applicationId}`);
    return response.data;
}

/**
 * Get opportunities created by current user
 * @param page Page number (default: 1)
 * @param limit Items per page (default: 20)
 * @param status Filter by opportunity status (optional)
 * @returns {Promise<any>}
 */
export const fetchMyCreatedOpportunities = async (
    page: number = 1,
    limit: number = 20,
    status?: EStatus
) => {
    try {
        const params: any = {
            page,
            limit,
        };
        if (status) {
            params.status = status;
        }
        const response = await apiClient.get('/opportunities/my/created', { params });
        return response.data;
    } catch (error) {
        throw error;
    }
}

/**
 * Update opportunity
 * @param id Opportunity ID
 * @param data Update data
 * @returns {Promise<any>}
 */
export const updateOpportunity = async (id: string, data: any) => {
    try {
        const response = await apiClient.put(`/opportunities/${id}`, data);
        return response.data;
    } catch (error) {
        throw error;
    }
}



