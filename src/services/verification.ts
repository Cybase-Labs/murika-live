import axios from 'axios';
import { getAuthToken } from './auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

export const verificationClient = axios.create({
  baseURL: `${API_BASE_URL}/v1`,
  headers: {
    'Authorization': `Bearer ${getAuthToken()}`,
  }
});

export interface LegalDocumentFileDto {
  file_id: string;
  document_type_id: string;
}

export interface SubmitVerificationRequestDto {
  request_notes: string;
  legal_documents: LegalDocumentFileDto[];
}

export interface VerificationRequest {
  id: string;
  profile_id?: string;
  creative_profile_id?: string;
  status: 'PENDING' | 'VERIFIED' | 'REJECTED';
  request_notes?: string;
  admin_notes?: string | null;
  rejection_reason?: string | null;
  verification_document_url?: string | null;
  legal_documents?: Array<LegalDocumentFileDto & {
    id?: string;
    document_file_id?: string;
    document_url?: string;
    uploaded_at?: string;
    document_type?: {
      id: string;
      document_type_name?: string;
      document_category?: string;
      description?: string | null;
    };
  }>;
  requested_at?: string;
  reviewed_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

interface VerificationRequestsApiResponse {
  statusCode: number;
  message: string;
  data: VerificationRequest[];
}

/**
 * Submit a verification request for a profile
 * POST /api/v1/verification/profile/{profileId}/requestVerification
 */
export async function submitVerificationRequest(
  profileId: string,
  data: SubmitVerificationRequestDto
) {
  const client = axios.create({
    baseURL: `${API_BASE_URL}/v1`,
    headers: {
      'Authorization': `Bearer ${getAuthToken()}`,
    }
  });
  
  const response = await client.post(
    `/verification/profile/${profileId}/requestVerification`,
    data
  );
  return response;
}

/**
 * Get a verification request by ID
 * GET /api/v1/verification/requests/{requestId}
 */
export async function getVerificationRequest(requestId: string) {
  const client = axios.create({
    baseURL: `${API_BASE_URL}/v1`,
    headers: {
      'Authorization': `Bearer ${getAuthToken()}`,
    }
  });
  
  const response = await client.get<VerificationRequest>(
    `/verification/requests/${requestId}`
  );
  return response;
}

/**
 * Get all verification requests for a profile
 * GET /api/v1/verification/profile/{profileId}/requests
 */
export async function getVerificationRequests(profileId: string) {
  const client = axios.create({
    baseURL: `${API_BASE_URL}/v1`,
    headers: {
      'Authorization': `Bearer ${getAuthToken()}`,
    }
  });
  
  const response = await client.get<VerificationRequestsApiResponse>(
    `/verification/profile/${profileId}/requests`
  );
  return response.data?.data || [];
}
