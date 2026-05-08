import React, { useEffect, useState, useImperativeHandle, forwardRef } from 'react';
import { CreativeSupporterCompanyData } from '@/types/userProfileForms';
import {
  validatePhone,
  updateProfile,
  isValidPhone,
  normalizePhone,
} from '@/services/profile';
import { BaseInput, BaseTextArea, CheckboxField, PhoneInputWithCountry } from './FormComponents';

interface CompanyDetailsMoreInfoProps {
  data: CreativeSupporterCompanyData;
  onChange: (data: CreativeSupporterCompanyData) => void;
  onValidationChange: (isValid: boolean) => void;
  profileId: string;
}

const CompanyDetailsMoreInfo = forwardRef((
  {
    data,
    onChange,
    onValidationChange,
    profileId,
  }: CompanyDetailsMoreInfoProps,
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

  const validateField = async (field: string, value: string): Promise<string | undefined> => {
    switch (field) {
      case 'phoneNumber':
        if (!value.trim()) return 'Phone number is required';
        const cleanedPhone = value.replace(/\s|-|\(|\)/g, '');
        if (!isValidPhone(cleanedPhone)) return 'Please enter a valid phone number';
        try {
          const response = await validatePhone(cleanedPhone);
          if (response.data?.available === false) return 'This phone number is already registered';
        } catch (error) {
          console.error('Phone validation error:', error);
        }
        return undefined;

      case 'companyWebsite':
        if (!value.trim()) return 'Company website is required';
        if (!/^https?:\/\/.+\..+/.test(value.trim())) return 'Please enter a valid website URL (e.g. https://example.com)';
        return undefined;

      case 'tinNumber':
        if (!value.trim()) return 'TIN number is required';
        if (value.length < 5) return 'TIN number must be at least 5 characters';
        return undefined;

      case 'companyAddress':
        if (!value.trim()) return 'Company address is required';
        if (value.length < 5) return 'Address must be at least 5 characters';
        return undefined;

      case 'representativeName':
        if (!value.trim()) return 'Representative name is required';
        if (value.length < 2) return 'Representative name must be at least 2 characters';
        return undefined;

      default:
        return undefined;
    }
  };

  const handleFieldChange = async (field: keyof CreativeSupporterCompanyData, value: string) => {
    onChange({ ...data, [field]: value });
    setTouched({ ...touched, [field]: true });

    const error = await validateField(field, value);
    if (error) {
      setErrors({ ...errors, [field]: error });
    } else {
      const newErrors = { ...errors };
      delete newErrors[field];
      setErrors(newErrors);
    }
  };

  useEffect(() => {
    const requiredFields: (keyof CreativeSupporterCompanyData)[] = [
      'phoneNumber',
      'tinNumber',
      'companyAddress',
      'companyWebsite',
    ];

    const isValid =
      requiredFields.every((field) => data[field]?.toString().trim()) &&
      Object.keys(errors).length === 0;
    onValidationChange(isValid);
  }, [data, errors, onValidationChange]);

  const handleSubmit = async () => {
    setLocalIsSubmitting(true);
    setLocalSubmitError(null);

    try {
      const updateData: any = {
        company_website: data.companyWebsite?.trim(),
        tin_number: data.tinNumber?.trim(),
        company_address: data.companyAddress?.trim(),
        representative_name: data.representativeName?.trim(),
        isPhonePublic: data.isPhonePublic ?? false,
      };

      if (data.phoneNumber?.trim()) {
        updateData.phone = normalizePhone(data.phoneNumber);
      }

      await updateProfile(profileId, updateData);
      return true;
    } catch (error: any) {
      const msg = error.response?.data?.message || error.message || 'Failed to save company details';
      setLocalSubmitError(msg);
      return false;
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

      <div className="space-y-4">
        <p className="text-xl md:text-2xl lg:text-2xl font-bold text-black">
          Contact Information
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <PhoneInputWithCountry
            value={data.phoneNumber || ''}
            onChange={(value) => handleFieldChange('phoneNumber', value)}
            onBlur={() => setTouched({ ...touched, phoneNumber: true })}
            placeholder="Phone number *"
            error={errors.phoneNumber}
            touched={touched.phoneNumber}
          />

          <BaseInput
            type="url"
            value={data.companyWebsite || ''}
            onChange={(e) => handleFieldChange('companyWebsite', e.target.value)}
            onBlur={() => setTouched({ ...touched, companyWebsite: true })}
            placeholder="Company website (https://...) *"
            error={errors.companyWebsite}
            touched={touched.companyWebsite}
          />
        </div>

        <div>
          <CheckboxField
            label="Make my phone number public"
            id="isPhonePublic"
            checked={data.isPhonePublic || false}
            onChange={(e) => onChange({ ...data, isPhonePublic: e.target.checked })}
          />
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-gray-900">Company Details</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <BaseInput
            value={data.tinNumber || ''}
            onChange={(e) => handleFieldChange('tinNumber', e.target.value)}
            onBlur={() => setTouched({ ...touched, tinNumber: true })}
            placeholder="TIN number *"
            error={errors.tinNumber}
            touched={touched.tinNumber}
          />

          <BaseInput
            value={data.companyAddress || ''}
            onChange={(e) => handleFieldChange('companyAddress', e.target.value)}
            onBlur={() => setTouched({ ...touched, companyAddress: true })}
            placeholder="Company address *"
            error={errors.companyAddress}
            touched={touched.companyAddress}
          />
        </div>
      </div>
    </div>
  );
});

CompanyDetailsMoreInfo.displayName = 'CompanyDetailsMoreInfo';
export default CompanyDetailsMoreInfo;
