/**
 * Type-specific profile form interfaces
 * Each user type has its own required and optional fields
 */

// Base interface for all user types
export interface BaseProfileData {
  email: string;
  username: string;
  profileImageFileId?: string;
  bannerImageFileId?: string;
}

// ============ CREATIVE_ARTIST ============
export interface CreativeArtistProfileData extends BaseProfileData {
  // Required fields
  name: string;
  stageName: string;
  bio: string;

  // Optional fields
  phoneNumber?: string;
  isPhonePublic?: boolean;
  location?: string;
  yearsActive?: string;
  title?: string;
  titleObjects?: Array<{ id: string; title_name: string; [key: string]: any }>;
  availabilityStatus?: 'OPEN_TO_WORK' | 'BOOKED' | 'NOT_AVAILABLE';
}

export interface CreativeArtistFormState extends CreativeArtistProfileData {
  // Validation flags
  isValid: boolean;
}

// ============ CREATIVE_HUB ============
export interface CreativeHubProfileData extends BaseProfileData {
  // Required fields
  name: string;
  bio: string;

  // Optional fields
  phoneNumber?: string;
  isPhonePublic?: boolean;
}

export interface CreativeHubFormState extends CreativeHubProfileData {
  // Validation flags
  isValid: boolean;
}

// ============ CLIENT ============
export interface ClientProfileData extends BaseProfileData {
  // Required fields
  name: string;
  bio: string;
  company_name: string;
  company_website: string;
  phoneNumber: string;

  // Optional fields
  isPhonePublic?: boolean;
}

export interface ClientFormState extends ClientProfileData {
  // Validation flags
  isValid: boolean;
}

// ============ CREATIVE_SUPPORTER (Individual) ============
export interface CreativeSupporterProfileData extends BaseProfileData {
  // Required fields
  name: string;
  bio: string;

  // Optional fields
  phoneNumber?: string;
  isPhonePublic?: boolean;
  tinNumber?: string;
  title?: string;
  titleObjects?: Array<{ id: string; title_name: string; [key: string]: any }>;
}

export interface CreativeSupporterFormState extends CreativeSupporterProfileData {
  // Validation flags
  isValid: boolean;
}

// ============ CREATIVE_SUPPORTER_COMPANY ============
export interface CreativeSupporterCompanyData extends BaseProfileData {
  // Required fields
  username: string;
  companyName: string;
  phoneNumber: string;
  bio?: string;

  // Optional fields
  representativeName?: string;
  tinNumber?: string;
  companyWebsite?: string;
  companyAddress?: string;
  isPhonePublic?: boolean;
  title?: string;
  titleObjects?: Array<{ id: string; title_name: string; [key: string]: any }>;
}

export interface CreativeSupporterCompanyFormState extends CreativeSupporterCompanyData {
  // Validation flags
  isValid: boolean;
}

// ============ Unified Type ============
export type UserProfileData =
  | CreativeArtistProfileData
  | CreativeHubProfileData
  | ClientProfileData
  | CreativeSupporterProfileData
  | CreativeSupporterCompanyData;

export type UserFormState =
  | CreativeArtistFormState
  | CreativeHubFormState
  | ClientFormState
  | CreativeSupporterFormState
  | CreativeSupporterCompanyFormState;

// ============ Form Props Interface ============
export interface UserTypePersonalInfoStepProps<T extends UserProfileData> {
  data: T;
  onChange: (data: T) => void;
  onValidationChange: (isValid: boolean) => void;
  onNext: () => Promise<void>;
  onBack: () => void;
  isSubmitting: boolean;
  submitError: string | null;
  onSubmitErrorChange: (error: string | null) => void;
}
