'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  getCurrentUserProfile,
  getProfileCompleteness,
  getProfileTags,
  getProfileSkills,
  getProfileEducation,
  getFileInfo,
  UserType,
} from '@/services/profile';
import { getProfileData, storeProfileData } from '@/services/auth';
import { FormalEducation, InformalEducation, Certificate } from '@/components/EducationStep';

export interface PersonalInfo {
  name: string;
  username: string;
  email: string;
  stageName: string;
  title: string;
  phoneNumber: string;
  bio: string;
  location?: string;
  yearsActive?: string;
  companyName?: string;
  companyWebsite?: string;
  companyEmail?: string;
  companyPhone?: string;
  representativeName?: string;
  companyAddress?: string;
  tinNumber?: string;
  isPhonePublic?: boolean;
  titleObjects?: Array<{ id: string; title_name: string;[key: string]: any }>;
  profileImageFileId?: string;
  bannerImageFileId?: string;
  availabilityStatus?: 'OPEN_TO_WORK' | 'BOOKED' | 'NOT_AVAILABLE';
}

export interface UseProfileDataReturn {
  profileId: string | null;
  profileLoaded: boolean;
  profileCreated: boolean;
  selectedProfileType: UserType | null;
  existingProfile: any | null;
  personalInfo: PersonalInfo;
  originalPersonalInfo: PersonalInfo | null;
  tags: string[];
  existingTags: Array<{ id: string; tag_name: string }>;
  newTags: string[];
  skills: {
    selectedSkills: string[];
    cvFileName: string;
    cvFile: File | null;
    cvFileId: string | null;
  };
  originalSkills: string[];
  existingResumeFileId: string | null;
  resumeFileInfo: { originalName: string; fileSize: number } | null;
  education: {
    formalEducation: FormalEducation | null;
    informalEducations: InformalEducation[];
    certificates: Certificate[];
  };
  originalEducation: {
    formalEducation: FormalEducation | null;
    certificates: Certificate[];
  } | null;
  completionScore: number | null;
  profileImageFileId: string | null;
  bannerImageFileId: string | null;
  setProfileId: (id: string | null) => void;
  setProfileCreated: (created: boolean) => void;
  setSelectedProfileType: (type: UserType | null) => void;
  setPersonalInfo: React.Dispatch<React.SetStateAction<PersonalInfo>>;
  setTags: React.Dispatch<React.SetStateAction<string[]>>;
  setExistingTags: React.Dispatch<React.SetStateAction<Array<{ id: string; tag_name: string }>>>;
  setNewTags: React.Dispatch<React.SetStateAction<string[]>>;
  setSkills: React.Dispatch<React.SetStateAction<{
    selectedSkills: string[];
    cvFileName: string;
    cvFile: File | null;
    cvFileId: string | null;
  }>>;
  setEducation: React.Dispatch<React.SetStateAction<{
    formalEducation: FormalEducation | null;
    informalEducations: InformalEducation[];
    certificates: Certificate[];
  }>>;
  setOriginalEducation: React.Dispatch<React.SetStateAction<{
    formalEducation: FormalEducation | null;
    certificates: Certificate[];
  } | null>>;
  setExistingResumeFileId: (id: string | null) => void;
  setResumeFileInfo: (info: { originalName: string; fileSize: number } | null) => void;
  setOriginalSkills: React.Dispatch<React.SetStateAction<string[]>>;
  setCompletionScore: (score: number | null) => void;
  setProfileImageFileId: (id: string | null) => void;
  setBannerImageFileId: (id: string | null) => void;
  mapApiToProfileType: (apiType: string) => UserType | null;
}

/**
 * Custom hook to manage profile data loading and state
 */
export function useProfileData(): UseProfileDataReturn {
  const [profileId, setProfileId] = useState<string | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [profileCreated, setProfileCreated] = useState(false);
  const [selectedProfileType, setSelectedProfileType] = useState<UserType | null>(null);
  const [existingProfile, setExistingProfile] = useState<any | null>(null);
  const initialEmailLoadedRef = useRef(false);
  const [personalInfo, setPersonalInfo] = useState<PersonalInfo>({
    name: '',
    username: '',
    email: '',
    stageName: '',
    title: '',
    phoneNumber: '',
    bio: '',
    location: '',
    yearsActive: '',
    companyName: '',
    companyWebsite: '',
    companyEmail: '',
    companyPhone: '',
    representativeName: '',
    companyAddress: '',
    tinNumber: '',
    isPhonePublic: false,
    profileImageFileId: '',
    bannerImageFileId: '',
    availabilityStatus: 'OPEN_TO_WORK',
  });
  const [originalPersonalInfo, setOriginalPersonalInfo] = useState<PersonalInfo | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [existingTags, setExistingTags] = useState<Array<{ id: string; tag_name: string }>>([]);
  const [newTags, setNewTags] = useState<string[]>([]);
  const [skills, setSkills] = useState({
    selectedSkills: [] as string[],
    cvFileName: '',
    cvFile: null as File | null,
    cvFileId: null as string | null,
  });
  const [originalSkills, setOriginalSkills] = useState<string[]>([]);
  const [existingResumeFileId, setExistingResumeFileId] = useState<string | null>(null);
  const [resumeFileInfo, setResumeFileInfo] = useState<{ originalName: string; fileSize: number } | null>(null);
  const [education, setEducation] = useState({
    formalEducation: null as FormalEducation | null,
    informalEducations: [] as InformalEducation[],
    certificates: [] as Certificate[],
  });
  const [originalEducation, setOriginalEducation] = useState<{
    formalEducation: FormalEducation | null;
    certificates: Certificate[];
  } | null>(null);
  const [completionScore, setCompletionScore] = useState<number | null>(null);
  const [profileImageFileId, setProfileImageFileId] = useState<string | null>(null);
  const [bannerImageFileId, setBannerImageFileId] = useState<string | null>(null);

  const mapApiToProfileType = useCallback((apiType: string): UserType | null => {
    switch (apiType) {
      case 'GUEST_USER':
        return UserType.GUEST_USER;
      case 'CREATIVE_ARTIST':
        return UserType.CREATIVE_ARTIST;
      case 'CREATIVE_HUB':
        return UserType.CREATIVE_HUB;
      case 'CLIENT':
        return UserType.CLIENT;
      case 'CREATIVE_SUPPORTER':
        return UserType.CREATIVE_SUPPORTER;
      case 'CREATIVE_SUPPORTER_COMPANY':
        return UserType.CREATIVE_SUPPORTER_COMPANY;
      default:
        return null;
    }
  }, []);

  const extractFileIdFromUrl = useCallback((url?: string | null): string => {
    if (!url) return '';

    try {
      const parsed = new URL(url);
      const queryFileId = parsed.searchParams.get('fileId');
      if (queryFileId && /^[a-f0-9-]{36}$/i.test(queryFileId)) {
        return queryFileId;
      }
    } catch {
      // Ignore URL parsing errors and continue with regex extraction.
    }

    // Handles .../stream/id/<uuid> and most path-based UUID URLs.
    const pathMatch = url.match(/([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})/i);
    if (pathMatch?.[1]) return pathMatch[1];

    return '';
  }, []);

  // Load profile data on mount
  useEffect(() => {
    if (profileLoaded) return;

    const loadProfile = async () => {
      if (typeof window === 'undefined') return;

      // Load email from localStorage first (stored during signup or login)
      // This ensures email is available even if profile doesn't exist yet
      if (!initialEmailLoadedRef.current) {
        const signupEmail = localStorage.getItem('signupEmail');
        const userEmail = localStorage.getItem('userEmail');
        const storedEmail = signupEmail || userEmail;
        if (storedEmail) {
          setPersonalInfo(prev => ({
            ...prev,
            email: storedEmail,
          }));
          console.log('✅ Email loaded from localStorage (signup/login) - initial load');
          initialEmailLoadedRef.current = true;
        }
      }

      const savedProfileId = localStorage.getItem('profileId');
      if (savedProfileId && !profileId) {
        setProfileId(savedProfileId);
      }

      try {
        // Try to get cached profile data first
        let profileData = getProfileData();

        // If no cached data or it doesn't match saved ID (if we have one), fetch from API
        if (!profileData || (savedProfileId && profileData.id !== savedProfileId)) {
          console.log('🔄 [useProfileData] No valid cached profile, fetching from API...');
          const profileResponse = await getCurrentUserProfile();
          profileData = profileResponse.data;

          // Cache the fresh data
          storeProfileData(profileData);
        } else {
          console.log('✅ [useProfileData] Using cached profile data from login/storage');
        }

        setExistingProfile(profileData);
        setProfileLoaded(true);

        const resolvedProfileImageFileId =
          profileData.profile_image_file_id || extractFileIdFromUrl(profileData.profile_image_url);
        const resolvedBannerImageFileId =
          profileData.banner_image_file_id || extractFileIdFromUrl(profileData.banner_image_url);

        setProfileId(profileData.id);
        localStorage.setItem('profileId', profileData.id);
        setProfileCreated(true);

        const mappedProfileType = mapApiToProfileType(profileData.user_type);
        if (mappedProfileType) {
          setSelectedProfileType(mappedProfileType);
          localStorage.setItem('profileType', mappedProfileType);
        }

        // Build the original info from API response for tracking what came from server
        const originalInfo: PersonalInfo = {
          name: profileData.official_name || '',
          username: profileData.username || '',
          email: profileData.email || '',
          stageName: profileData.stage_name || '',
          title: Array.isArray(profileData.professional_titles)
            ? profileData.professional_titles.map((t: any) => t.id || t).join(',')
            : (profileData.title || ''),
          // Store the raw title objects for the component to use
          titleObjects: Array.isArray(profileData.professional_titles) ? profileData.professional_titles : undefined,
          phoneNumber: profileData.phone || '',
          bio: profileData.short_bio || '',
          location: profileData.location || '',
          yearsActive: profileData.years_active != null ? String(profileData.years_active) : '',
          companyName: profileData.company_name || '',
          companyWebsite: profileData.company_website || '',
          tinNumber: profileData.tin_number || '',
          representativeName: profileData.representative_name || '',
          companyAddress: profileData.company_address || '',
          companyEmail: profileData.company_email || '',
          companyPhone: profileData.company_phone || '',
          isPhonePublic: profileData.isPhonePublic ?? false,
          profileImageFileId: resolvedProfileImageFileId || '',
          bannerImageFileId: resolvedBannerImageFileId || '',
        };
        setOriginalPersonalInfo(originalInfo);

        // Only update personalInfo fields if the API has values AND the current state doesn't have values
        // This prevents overwriting user input with empty API values
        setPersonalInfo(prev => {
          const updated: PersonalInfo = { ...prev };

          // Only update each field if API has a value OR if current value is empty
          if (profileData.official_name && !prev.name) updated.name = profileData.official_name;
          if (profileData.username && !prev.username) updated.username = profileData.username;
          if (profileData.email && !prev.email) updated.email = profileData.email;
          if (profileData.stage_name && !prev.stageName) updated.stageName = profileData.stage_name;
          if (profileData.professional_titles && !prev.title) {
            updated.title = Array.isArray(profileData.professional_titles)
              ? profileData.professional_titles.map((t: any) => t.id || t).join(',')
              : profileData.professional_titles;
          }
          // Pass raw title objects for the component to display names
          if (Array.isArray(profileData.professional_titles) && profileData.professional_titles.length > 0) {
            (updated as any).titleObjects = profileData.professional_titles;
          }
          if (profileData.phone && !prev.phoneNumber) updated.phoneNumber = profileData.phone;
          if (profileData.short_bio && !prev.bio) updated.bio = profileData.short_bio;
          if (profileData.location && !prev.location) updated.location = profileData.location;
          if (profileData.years_active != null && !prev.yearsActive) updated.yearsActive = String(profileData.years_active);
          if (profileData.company_name && !prev.companyName) updated.companyName = profileData.company_name;
          if (profileData.company_website && !prev.companyWebsite) updated.companyWebsite = profileData.company_website;
          if (profileData.tin_number && !prev.tinNumber) updated.tinNumber = profileData.tin_number;
          if (profileData.representative_name && !prev.representativeName) updated.representativeName = profileData.representative_name;
          if (profileData.company_address && !prev.companyAddress) updated.companyAddress = profileData.company_address;
          if (profileData.company_email && !prev.companyEmail) updated.companyEmail = profileData.company_email;
          if (profileData.company_phone && !prev.companyPhone) updated.companyPhone = profileData.company_phone;
          if (profileData.isPhonePublic !== undefined) updated.isPhonePublic = profileData.isPhonePublic;
          if (resolvedProfileImageFileId && !prev.profileImageFileId) {
            updated.profileImageFileId = resolvedProfileImageFileId;
          }
          if (resolvedBannerImageFileId && !prev.bannerImageFileId) {
            updated.bannerImageFileId = resolvedBannerImageFileId;
          }

          return updated;
        });

        // Load completeness score
        try {
          const completenessResponse = await getProfileCompleteness(profileData.id);
          setCompletionScore(completenessResponse.data.score);
        } catch (error) {
          console.log('Could not fetch completeness score:', error);
        }

        // Set image file IDs
        if (resolvedProfileImageFileId) {
          setProfileImageFileId(resolvedProfileImageFileId);
        }
        if (resolvedBannerImageFileId) {
          setBannerImageFileId(resolvedBannerImageFileId);
        }

        // Load tags (skip for client users)
        if (profileData.user_type !== 'CLIENT') {
          try {
            const tagsResponse = await getProfileTags(profileData.id);
            if (tagsResponse.data?.length > 0) {
              const loadedTags = tagsResponse.data.map(tag => ({
                id: tag.id,
                tag_name: tag.tag_name,
              }));
              setExistingTags(loadedTags);
              setTags(loadedTags.map(tag => tag.tag_name));
            }
          } catch (error) {
            console.log('Could not fetch tags:', error);
          }
        }

        // Load resume (skip for client users)
        if (profileData.user_type !== 'CLIENT' && profileData.resume_file_id) {
          setExistingResumeFileId(profileData.resume_file_id);
          try {
            const fileInfo = await getFileInfo(profileData.resume_file_id);
            setResumeFileInfo({
              originalName: fileInfo.originalName || fileInfo.filename || 'Resume',
              fileSize: fileInfo.fileSize || 0,
            });
            setSkills(prev => ({
              ...prev,
              cvFileName: fileInfo.originalName || fileInfo.filename || 'Resume',
            }));
          } catch (error) {
            console.warn('Could not fetch resume file info:', error);
          }
        }

        // Load skills (skip for client users)
        if (profileData.user_type !== 'CLIENT') {
          try {
            const skillsResponse = await getProfileSkills(profileData.id);
            if (skillsResponse.data?.length > 0) {
              const skillNames = skillsResponse.data
                .map((skill: any) => skill.skill?.skill_name || skill.skill_name || '')
                .filter(Boolean);
              setOriginalSkills(skillNames);
              setSkills(prev => ({
                ...prev,
                selectedSkills: [...new Set([...prev.selectedSkills, ...skillNames])],
              }));
            }
          } catch (error) {
            console.log('Could not fetch skills:', error);
          }
        }

        // Load education (skip for client users)
        if (profileData.user_type !== 'CLIENT') {
          try {
            let eduData: any = null;

            if (profileData.formal_education || profileData.informal_education || profileData.certificates) {
              eduData = {
                formal_education: profileData.formal_education,
                informal_education: profileData.informal_education || [],
                certificates: profileData.certificates || [],
              };
            } else {
              try {
                const educationResponse = await getProfileEducation(profileData.id);
                eduData = educationResponse.data;
              } catch (error) {
                console.log('Could not fetch education from API:', error);
              }
            }

            if (eduData) {
              // Load formal education
              if (eduData.formal_education) {
                const formal = eduData.formal_education;
                const startDate = formal.start_date ? new Date(formal.start_date).getFullYear() : '';
                const endDate = formal.end_date ? new Date(formal.end_date).getFullYear() : '';
                const period = startDate && endDate ? `${startDate} - ${endDate}` : startDate || endDate || '';

                const formalEducationData: FormalEducation = {
                  id: Date.now().toString(),
                  institution: formal.institution_name || '',
                  degree: `${formal.degree_type || ''}${formal.field_of_study ? `, ${formal.field_of_study}` : ''}`.trim(),
                  period: String(period || ''),
                  apiId: formal.id,
                };

                setEducation(prev => ({
                  ...prev,
                  formalEducation: formalEducationData,
                }));

                setOriginalEducation(prev => ({
                  ...prev,
                  formalEducation: { ...formalEducationData },
                  certificates: prev?.certificates || [],
                }));
              }

              // Load informal education
              if (eduData.informal_education?.length > 0) {
                const informal = eduData.informal_education.map((edu: any) => ({
                  id: Date.now().toString() + Math.random(),
                  name: edu.course_name || '',
                  provider: edu.provider || '',
                  completionDate: edu.completion_date || '',
                  apiId: edu.id,
                }));
                setEducation(prev => ({
                  ...prev,
                  informalEducations: informal,
                }));
              }

              // Load certificates
              if (eduData.certificates?.length > 0) {
                const certs = eduData.certificates.map((cert: any) => ({
                  id: Date.now().toString() + Math.random(),
                  name: cert.certificate_name || '',
                  organization: cert.issuing_organization || '',
                  issueDate: cert.issue_date || '',
                  expiryDate: cert.expiry_date || '',
                  credentialId: cert.credential_id || '',
                  apiId: cert.id,
                }));
                setEducation(prev => ({
                  ...prev,
                  certificates: certs,
                }));

                setOriginalEducation(prev => ({
                  ...prev,
                  formalEducation: prev?.formalEducation || null,
                  certificates: certs.map((cert: Certificate) => ({ ...cert })),
                }));
              } else {
                setEducation(prev => ({
                  ...prev,
                  certificates: [{ id: Date.now().toString() + Math.random(), name: '', organization: '', issueDate: '', expiryDate: '', credentialId: '' }],
                }));
              }
            } else {
              setEducation(prev => ({
                ...prev,
                informalEducations: prev.informalEducations.length === 0
                  ? [{ id: Date.now().toString() + Math.random(), name: '', provider: '', completionDate: '' }]
                  : prev.informalEducations,
                certificates: prev.certificates.length === 0
                  ? [{ id: Date.now().toString() + Math.random(), name: '', organization: '', issueDate: '', expiryDate: '', credentialId: '' }]
                  : prev.certificates,
              }));
            }
          } catch (error) {
            console.log('Could not fetch education:', error);
          }
        }
      } catch (error: any) {
        console.log('No existing profile found, user will create new one');
        setProfileLoaded(true);

        const savedProfileId = localStorage.getItem('profileId');
        if (savedProfileId) {
          setProfileId(savedProfileId);
        }

        // Load email from localStorage (stored during signup or login)
        const fallbackSignupEmail = localStorage.getItem('signupEmail');
        const fallbackUserEmail = localStorage.getItem('userEmail');
        const storedEmail = fallbackSignupEmail || fallbackUserEmail;
        if (storedEmail) {
          setPersonalInfo(prev => ({
            ...prev,
            email: storedEmail,
          }));
          console.log('✅ Email loaded from localStorage (signup/login)');
        }
      }
    };

    loadProfile();
  }, [profileLoaded, mapApiToProfileType, extractFileIdFromUrl]);

  return {
    profileId,
    profileLoaded,
    profileCreated,
    selectedProfileType,
    existingProfile,
    personalInfo,
    originalPersonalInfo,
    tags,
    existingTags,
    newTags,
    skills,
    originalSkills,
    existingResumeFileId,
    resumeFileInfo,
    education,
    originalEducation,
    completionScore,
    setProfileId,
    setProfileCreated,
    setSelectedProfileType,
    setPersonalInfo,
    setTags,
    setExistingTags,
    setNewTags,
    setSkills,
    setEducation,
    setOriginalEducation,
    setExistingResumeFileId,
    setResumeFileInfo,
    setOriginalSkills,
    setCompletionScore,
    mapApiToProfileType,
    profileImageFileId,
    bannerImageFileId,
    setProfileImageFileId,
    setBannerImageFileId,
  };
}

