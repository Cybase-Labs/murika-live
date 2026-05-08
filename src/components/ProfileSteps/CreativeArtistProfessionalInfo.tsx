import React, { useEffect, useState, useImperativeHandle, forwardRef } from 'react';
import { CreativeArtistProfileData, CreativeArtistFormState } from '@/types/userProfileForms';
import {
  validatePhone,
  createProfile,
  updateProfile,
  UserType,
  isValidPhone,
  normalizePhone,
} from '@/services/profile';
import { BaseInput, BaseTextArea, CheckboxField, PhoneInputWithCountry } from './FormComponents';

interface CreativeArtistProfessionalInfoProps {
  data: CreativeArtistProfileData;
  onChange: (data: CreativeArtistProfileData) => void;
  onValidationChange: (isValid: boolean) => void;
  onSuccess?: (profileId: string) => void;
  onError?: (error: string | null) => void;
  profileId: string | null;
  profileCreated: boolean;
  userEmail: string | null;
}

const CreativeArtistProfessionalInfo = forwardRef((
  {
    data,
    onChange,
    onValidationChange,
    onSuccess,
    onError,
    profileId,
    profileCreated,
    userEmail,
  }: CreativeArtistProfessionalInfoProps,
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

  const requiredFields: (keyof CreativeArtistProfileData)[] = [
    'stageName',
    'title',
    'bio',
  ];

  const validateField = async (field: string, value: string): Promise<string | undefined> => {
    switch (field) {
      case 'stageName':
        if (!value.trim()) return 'Stage name is required';
        if (value.length < 2) return 'Stage name must be at least 2 characters';
        return undefined;

      case 'title':
        if (!value.trim()) return 'Professional title is required (e.g., Singer, Producer)';
        if (value.length < 2) return 'Title must be at least 2 characters';
        return undefined;

      case 'bio':
        if (!value.trim()) return 'Professional bio is required';
        if (value.length < 10) return 'Bio must be at least 10 characters';
        if (value.length > 500) return 'Bio must not exceed 500 characters';
        return undefined;

      case 'phoneNumber':
        if (value && value.trim()) {
          const cleanedPhone = value.replace(/\s|-|\(|\)/g, '');
          if (!isValidPhone(cleanedPhone)) return 'Please enter a valid phone number';
          try {
            const response = await validatePhone(cleanedPhone);
            if (response.data?.available === false) return 'This phone number is already registered';
          } catch (error) {
            console.error('Phone validation error:', error);
          }
        }
        return undefined;

      default:
        return undefined;
    }
  };

  const handleFieldChange = async (field: keyof CreativeArtistProfileData, value: string) => {
    onChange({ ...data, [field]: value });
    setTouched({ ...touched, [field]: true });

    const error = await validateField(field, value);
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
          stage_name: data.stageName.trim(),
          title: data.title?.trim(),
          short_bio: data.bio.trim(),
          isPhonePublic: data.isPhonePublic ?? false,
        };
        if (data.phoneNumber?.trim()) {
          updateData.phone = normalizePhone(data.phoneNumber);
        }

        await updateProfile(effectiveProfileId, updateData);
        if (onSuccess) onSuccess(effectiveProfileId);
      } else {
        // Creation logic
        const profileData = {
          user_type: UserType.CREATIVE_ARTIST,
          username: data.username.trim().toLowerCase(),
          email: userEmail!,
          official_name: data.name.trim(),
          stage_name: data.stageName.trim(),
          title: data.title?.trim() ? [data.title.trim()] : undefined,
          short_bio: data.bio.trim(),
          phone: data.phoneNumber?.trim() ? normalizePhone(data.phoneNumber) : undefined,
          isPhonePublic: data.isPhonePublic ?? false,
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
          label="Stage Name / Professional Name *"
          value={data.stageName || ''}
          onChange={(e) => handleFieldChange('stageName', e.target.value)}
          onBlur={() => setTouched({ ...touched, stageName: true })}
          placeholder="How you want to be known professionally"
          error={errors.stageName}
          touched={touched.stageName}
        />

        <BaseInput
          label="Professional Title *"
          value={data.title || ''}
          onChange={(e) => handleFieldChange('title', e.target.value)}
          onBlur={() => setTouched({ ...touched, title: true })}
          placeholder="e.g., Music Producer, Dancer, Visual Artist"
          error={errors.title}
          touched={touched.title}
        />

        <div className="md:col-span-2">
          <PhoneInputWithCountry
            label="Phone Number (Optional)"
            value={data.phoneNumber || ''}
            onChange={(value) => handleFieldChange('phoneNumber', value)}
            onBlur={() => setTouched({ ...touched, phoneNumber: true })}
            placeholder="Phone number"
            error={errors.phoneNumber}
            touched={touched.phoneNumber}
          />
        </div>
      </div>

      <BaseTextArea
        label="Professional Bio *"
        value={data.bio || ''}
        onChange={(e) => handleFieldChange('bio', e.target.value)}
        onBlur={() => setTouched({ ...touched, bio: true })}
        placeholder="Tell us about yourself and your creative work"
        error={errors.bio}
        touched={touched.bio}
      // maxLength={500}
      />

      {data.phoneNumber && (
        <div>
          <CheckboxField
            label="Make my phone number public"
            id="isPhonePublic"
            checked={data.isPhonePublic || false}
            onChange={(e) => onChange({ ...data, isPhonePublic: e.target.checked })}
          />
        </div>
      )}
    </div>
  );
});

CreativeArtistProfessionalInfo.displayName = 'CreativeArtistProfessionalInfo';
export default CreativeArtistProfessionalInfo;
