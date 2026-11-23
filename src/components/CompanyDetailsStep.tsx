'use client';

import { useTranslations } from 'next-intl';
import { useState, useCallback, forwardRef, useImperativeHandle } from 'react';
import { validateUsername, validatePhone, updateProfile } from '@/services/profile';

interface CompanyDetailsStepProps {
  companyName: string;
  companyWebsite: string;
  companyEmail?: string;
  companyPhone?: string;
  representativeName?: string;
  companyAddress?: string;
  username?: string;
  tinNumber?: string;
  rdbCertificate?: string;
  isPhonePublic?: boolean;
  onCompanyNameChange: (value: string) => void;
  onCompanyWebsiteChange: (value: string) => void;
  onCompanyEmailChange?: (value: string) => void;
  onCompanyPhoneChange?: (value: string) => void;
  onRepresentativeNameChange?: (value: string) => void;
  onCompanyAddressChange?: (value: string) => void;
  onUsernameChange?: (value: string) => void;
  onTinNumberChange?: (value: string) => void;
  onRdbCertificateChange?: (value: string) => void;
  onIsPhonePublicChange?: (value: boolean) => void;
  profileId?: string | null;
  onSuccess: (profileId: string) => void;
  onError: (error: string | null) => void;
  isCreativeSupport?: boolean;
  isCreativeHub?: boolean;
}

const CompanyDetailsStep = forwardRef((
  {
    companyName,
    companyWebsite,
    companyEmail = '',
    companyPhone = '',
    representativeName = '',
    companyAddress = '',
    username = '',
    tinNumber = '',
    rdbCertificate = '',
    isPhonePublic = false,
    onCompanyNameChange,
    onCompanyWebsiteChange,
    onCompanyEmailChange,
    onCompanyPhoneChange,
    onRepresentativeNameChange,
    onCompanyAddressChange,
    onUsernameChange,
    onTinNumberChange,
    onRdbCertificateChange,
    onIsPhonePublicChange,
    profileId,
    onSuccess,
    onError,
    isCreativeSupport = false,
    isCreativeHub = false,
  }: CompanyDetailsStepProps,
  ref
) => {
  const tPersonal = useTranslations('personalInfo');
  const tComplete = useTranslations('completeProfile');
  const showExtended = isCreativeSupport || isCreativeHub;

  // Validation state
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [usernameValidating, setUsernameValidating] = useState(false);
  const [phoneValidating, setPhoneValidating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useImperativeHandle(ref, () => ({
    handleSubmit,
    isSubmitting
  }));

  const handleSubmit = async () => {
    if (!profileId) {
      onError('Profile ID is missing. Please complete the previous step.');
      return;
    }

    setIsSubmitting(true);
    onError(null);

    try {
      // Basic validation
      const cleanedPhone = (companyPhone || '').replace(/\s|-|\(|\)/g, '');
      const phoneRegex = /^(\+?250|0)?[0-9]{9}$/;

      if (!companyName.trim()) {
        throw new Error('Company name is required.');
      }

      if (cleanedPhone && !phoneRegex.test(cleanedPhone)) {
        throw new Error('Invalid phone number format.');
      }

      const updateData: any = {
        company_name: companyName.trim(),
        company_website: companyWebsite.trim(),
        company_email: companyEmail.trim(),
        phone: cleanedPhone,
        isPhonePublic,
        representative_name: representativeName.trim(),
        company_address: companyAddress.trim(),
        tin_number: tinNumber.trim(),
      };

      if (username.trim()) {
        updateData.username = username.trim().toLowerCase();
      }

      if (isCreativeHub && rdbCertificate.trim()) {
        updateData.rdb_certificate_number = rdbCertificate.trim();
      }

      await updateProfile(profileId, updateData);
      onSuccess(profileId);
    } catch (error: any) {
      const message = error.response?.data?.message || error.message || 'Failed to update company details';
      onError(message);
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  };

  // Validate username on blur
  const handleUsernameBlur = useCallback(async () => {
    const trimmedUsername = (username || '').trim();
    if (!trimmedUsername) {
      setUsernameError(null);
      return;
    }

    setUsernameValidating(true);
    try {
      const response = await validateUsername(trimmedUsername);
      if (response.data?.available === false) {
        setUsernameError(response.data?.message || 'Username is not available.');
      } else {
        setUsernameError(null);
      }
    } catch (error: any) {
      setUsernameError(error.response?.data?.message || 'Failed to validate username.');
    } finally {
      setUsernameValidating(false);
    }
  }, [username]);

  // Validate phone on blur
  const handlePhoneBlur = useCallback(async () => {
    const cleanedPhone = (companyPhone || '').replace(/\s|-|\(|\)/g, '');
    const phoneRegex = /^(\+?250|0)?[0-9]{9}$/;

    if (!cleanedPhone) {
      setPhoneError(null);
      return;
    }

    if (!phoneRegex.test(cleanedPhone)) {
      setPhoneError('Invalid phone number format.');
      return;
    }

    setPhoneValidating(true);
    try {
      const response = await validatePhone(cleanedPhone);
      if (response.data?.available === false) {
        setPhoneError(response.data?.message || 'Phone number is not available.');
      } else {
        setPhoneError(null);
      }
    } catch (error: any) {
      setPhoneError(error.response?.data?.message || 'Failed to validate phone number.');
    } finally {
      setPhoneValidating(false);
    }
  }, [companyPhone]);

  return (
    <div className="space-y-6 mb-12 w-full animate-in fade-in slide-in-from-bottom-2 duration-500">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
        <input
          type="text"
          name="companyName"
          placeholder={tPersonal('companyNamePlaceholder') || 'Company name'}
          value={companyName}
          onChange={(e) => onCompanyNameChange(e.target.value)}
          className="w-full px-4 py-3 border border-gray-200 rounded-full focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
        />

        <input
          type="url"
          name="companyWebsite"
          placeholder={tPersonal('companyWebsitePlaceholder') || 'Company website'}
          value={companyWebsite}
          onChange={(e) => onCompanyWebsiteChange(e.target.value)}
          className="w-full px-4 py-3 border border-gray-200 rounded-full focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
        />

        {showExtended && (
          <>
            <div>
              <input
                type="email"
                name="companyEmail"
                placeholder={tPersonal('companyEmailPlaceholder') || 'Enter company email address'}
                value={companyEmail}
                onChange={(e) => onCompanyEmailChange?.(e.target.value)}
                className="w-full px-4 py-3 border border-gray-200 rounded-full focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div className='flex flex-col'>
              <input
                type="tel"
                name="companyPhone"
                placeholder={tPersonal('companyPhonePlaceholder') || 'Enter company phone number'}
                value={companyPhone}
                onChange={(e) => {
                  onCompanyPhoneChange?.(e.target.value);
                  setPhoneError(null); // Clear error on change
                }}
                onBlur={handlePhoneBlur}
                disabled={phoneValidating}
                className={`w-full px-4 py-3 border rounded-full focus:outline-none focus:ring-2 ${phoneError
                    ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                    : 'border-gray-200 focus:border-primary focus:ring-primary/20'
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
              />
              {phoneError && <p className="text-red-500 text-sm mt-1">{phoneError}</p>}
              {phoneValidating && <p className="text-blue-500 text-sm mt-1">Validating phone...</p>}
              <label className="mt-2 flex items-center gap-3 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={isPhonePublic}
                  onChange={(e) => onIsPhonePublicChange?.(e.target.checked)}
                  className="h-4 w-4 text-primary focus:ring-primary/20"
                />
                <span>Make phone number public</span>
              </label>
            </div>

            <input
              type="text"
              name="representativeName"
              placeholder={tPersonal('representativeNamePlaceholder') || 'Enter representative\'s name'}
              value={representativeName}
              onChange={(e) => onRepresentativeNameChange?.(e.target.value)}
              className="w-full px-4 py-3 border border-gray-200 rounded-full focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />

            <input
              type="text"
              name="companyAddress"
              placeholder={tPersonal('addressPlaceholder') || 'Enter company address'}
              value={companyAddress}
              onChange={(e) => onCompanyAddressChange?.(e.target.value)}
              className="w-full px-4 py-3 border border-gray-200 rounded-full focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />

            <input
              type="text"
              name="username"
              placeholder={tPersonal('usernamePlaceholder') || 'Enter your username'}
              value={username}
              onChange={(e) => {
                onUsernameChange?.(e.target.value);
                setUsernameError(null); // Clear error on change
              }}
              onBlur={handleUsernameBlur}
              disabled={usernameValidating}
              className={`w-full px-4 py-3 border rounded-full focus:outline-none focus:ring-2 ${usernameError
                  ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                  : 'border-gray-200 focus:border-primary focus:ring-primary/20'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
            />
            {usernameError && <p className="text-red-500 text-sm mt-1">{usernameError}</p>}
            {usernameValidating && <p className="text-blue-500 text-sm mt-1">Validating username...</p>}

            <input
              type="text"
              name="tinNumber"
              placeholder="TIN Number"
              value={tinNumber}
              onChange={(e) => onTinNumberChange?.(e.target.value)}
              className="w-full px-4 py-3 border border-gray-200 rounded-full focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />

            {/* RDB Certificate - Only for Creative Hub */}
            {isCreativeHub && (
              <input
                type="text"
                name="rdbCertificate"
                placeholder="RDB Certificate Number"
                value={rdbCertificate}
                onChange={(e) => onRdbCertificateChange?.(e.target.value)}
                className="w-full px-4 py-3 border border-gray-200 rounded-full focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            )}

          </>
        )}
      </div>
    </div>
  );
});

CompanyDetailsStep.displayName = 'CompanyDetailsStep';

export default CompanyDetailsStep;
