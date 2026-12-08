/**
 * Component selector for user type-specific personal info forms
 * Exports a function that returns the correct component based on user type
 */

import CreativeArtistPersonalInfo from '@/components/ProfileSteps/CreativeArtistPersonalInfo';
import CreativeHubPersonalInfo from '@/components/ProfileSteps/CreativeHubPersonalInfo';
import ClientPersonalInfo from '@/components/ProfileSteps/ClientPersonalInfo';
import CreativeSupporterPersonalInfo from '@/components/ProfileSteps/CreativeSupporterPersonalInfo';
import CreativeSupporterCompanyDetails from '@/components/ProfileSteps/CreativeSupporterCompanyDetails';
import { UserType } from '@/services/profile';

export type PersonalInfoComponentType =
  | typeof CreativeArtistPersonalInfo
  | typeof CreativeHubPersonalInfo
  | typeof ClientPersonalInfo
  | typeof CreativeSupporterPersonalInfo
  | typeof CreativeSupporterCompanyDetails;

import { CompleteProfileStep } from '@/types/complete-profile';

/**
 * Get the correct personal info component for the given user type
 */
export function getPersonalInfoComponent(userType: UserType | string | null): PersonalInfoComponentType {
  switch (userType) {
    case UserType.CREATIVE_ARTIST:
      return CreativeArtistPersonalInfo;
    case UserType.CREATIVE_HUB:
      return CreativeHubPersonalInfo;
    case UserType.CLIENT:
      return ClientPersonalInfo;
    case UserType.GUEST_USER:
      return ClientPersonalInfo;
    case UserType.CREATIVE_SUPPORTER:
      return CreativeSupporterPersonalInfo;
    case UserType.CREATIVE_SUPPORTER_COMPANY:
      return CreativeSupporterCompanyDetails;
    default:
      return CreativeArtistPersonalInfo; // Default to creative artist
  }
}

/**
 * Check if a user type starts with company details or personal info
 */
export function getFirstStepForUserType(userType: UserType | string | null): 'personal-info' {
  return 'personal-info';
}

/**
 * Get the workflow steps for a given user type
 */
export function getStepsForUserType(userType: UserType | string | null): CompleteProfileStep[] {
  switch (userType) {
    case UserType.CREATIVE_ARTIST:
      return ['personal-info', 'education', 'skills', 'certificates', 'social-links'];
    case UserType.CREATIVE_HUB:
      return ['personal-info', 'social-links'];
    case UserType.CLIENT:
      return ['personal-info'];
    case UserType.GUEST_USER:
      return ['personal-info'];
    case UserType.CREATIVE_SUPPORTER:
      return ['personal-info'];
    case UserType.CREATIVE_SUPPORTER_COMPANY:
      return ['personal-info'];
    default:
      return ['basic-info', 'professional-info', 'categories', 'skills', 'education', 'social-links'];
  }
}
