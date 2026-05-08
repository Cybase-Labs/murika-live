import React, { useEffect, useState, useImperativeHandle, forwardRef } from 'react';
import { ClientProfileData } from '@/types/userProfileForms';
import {
  createProfile,
  updateProfile,
  UserType,
  normalizePhone,
} from '@/services/profile';
import { BaseInput } from './FormComponents';

interface ClientCompanyInfoProps {
  data: ClientProfileData;
  onChange: (data: ClientProfileData) => void;
  onValidationChange: (isValid: boolean) => void;
  onSuccess: (newProfileId: string) => void;
  onError: (error: string | null) => void;
  profileId: string | null;
  profileCreated: boolean;
  userEmail: string | null;
}

const ClientCompanyInfo = forwardRef((
  {
    data,
    onChange,
    onValidationChange,
    onSuccess,
    onError,
    profileId,
    profileCreated,
    userEmail,
  }: ClientCompanyInfoProps,
  ref
) => {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [localIsSubmitting, setLocalIsSubmitting] = useState(false);
  const [localSubmitError, setLocalSubmitError] = useState<string | null>(null);

  useImperativeHandle(ref, () => ({
    handleSubmit,
    isSubmitting: localIsSubmitting
  }));

  const requiredFields: (keyof ClientProfileData)[] = [
    'company_name',
    'company_website',
  ];

  const validateField = (field: string, value: string): string | undefined => {
    switch (field) {
      case 'company_name':
        if (!value.trim()) return 'Company name is required';
        if (value.length < 2) return 'Company name must be at least 2 characters';
        return undefined;

      case 'company_website':
        if (!value.trim()) return 'Company website is required';
        if (!/^https?:\/\/.+\..+/.test(value.trim())) return 'Please enter a valid website URL (e.g., https://example.com)';
        return undefined;

      default:
        return undefined;
    }
  };

  const handleFieldChange = (field: keyof ClientProfileData, value: string) => {
    onChange({ ...data, [field]: value });
    setTouched({ ...touched, [field]: true });

    const error = validateField(field, value);
    setErrors((prev) => ({
      ...prev,
      [field]: error || '',
    }));
  };

  useEffect(() => {
    const allRequiredFilled = requiredFields.every((field) => {
      const value = data[field];
      return typeof value === 'string' && value.trim().length > 0;
    });

    const noErrors = requiredFields.every((field) => !errors[field]);
    const isValid = allRequiredFilled && noErrors;

    onValidationChange(isValid);
  }, [data, errors]);

  const handleSubmit = async () => {
    setLocalIsSubmitting(true);
    setLocalSubmitError(null);
    if (onError) onError(null);

    try {
      // Always check localStorage for profileId before deciding PUT vs POST
      let effectiveProfileId = profileId;
      if (typeof window !== 'undefined') {
        const storedProfileId = localStorage.getItem('profileId');
        if (storedProfileId) {
          effectiveProfileId = storedProfileId;
        }
      }

      if (effectiveProfileId) {
        // Update logic
        const updateData: any = {
          official_name: data.name.trim(),
          short_bio: data.bio.trim(),
          isPhonePublic: data.isPhonePublic ?? false,
          company_name: data.company_name?.trim(),
          company_website: data.company_website?.trim(),
        };
        if (data.phoneNumber?.trim()) {
          updateData.phone = normalizePhone(data.phoneNumber);
        }

        await updateProfile(effectiveProfileId, updateData);
        if (onSuccess) onSuccess(effectiveProfileId);
      } else {
        // Creation logic
        const profileData = {
          user_type: UserType.CLIENT,
          username: data.username.trim().toLowerCase(),
          email: userEmail!,
          official_name: data.name.trim(),
          short_bio: data.bio.trim(),
          phone: data.phoneNumber?.trim() ? normalizePhone(data.phoneNumber) : undefined,
          isPhonePublic: data.isPhonePublic ?? false,
          company_name: data.company_name?.trim(),
          company_website: data.company_website?.trim(),
        };

        const response = await createProfile(profileData);
        const newId = response.id || response.data?.id;
        if (!newId) throw new Error('Failed to get profile ID');
        if (typeof window !== 'undefined') {
          localStorage.setItem('profileId', newId);
        }
        if (onSuccess) onSuccess(newId);
      }
    } catch (error: any) {
      const msg = error.response?.data?.message || error.message || 'Failed to save profile';
      setLocalSubmitError(msg);
      if (onError) onError(msg);
    } finally {
      setLocalIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
      {localSubmitError && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl animate-shake">
          <p className="text-red-700 text-sm font-medium">{localSubmitError}</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <BaseInput
          label="Company Name *"
          value={data.company_name || ''}
          onChange={(e) => handleFieldChange('company_name', e.target.value)}
          onBlur={() => setTouched({ ...touched, company_name: true })}
          placeholder="Enter your company name"
          error={errors.company_name}
          touched={touched.company_name}
        />

        <BaseInput
          label="Company Website *"
          type="url"
          value={data.company_website || ''}
          onChange={(e) => handleFieldChange('company_website', e.target.value)}
          onBlur={() => setTouched({ ...touched, company_website: true })}
          placeholder="https://example.com/company-website"
          error={errors.company_website}
          touched={touched.company_website}
        />
      </div>
    </div>
  );
});

ClientCompanyInfo.displayName = 'ClientCompanyInfo';
export default ClientCompanyInfo;
