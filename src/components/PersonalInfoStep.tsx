'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { UserType } from '@/services/profile';
import { validateUsername, validatePhone, normalizePhone, isValidPhone } from '@/services/profile';
import { PhoneInputWithCountry } from './ProfileSteps/FormComponents';

interface PersonalInfoData {
  name: string;
  username: string;
  email: string;
  stageName: string;
  title?: string;
  phoneNumber: string;
  bio: string;
  companyName?: string;

  companyWebsite?: string;
  isPhonePublic?: boolean;
  tinNumber?: string;
}

interface PersonalInfoStepProps {
  data: PersonalInfoData;
  onChange: (data: PersonalInfoData) => void;
  onValidationChange?: (isValid: boolean) => void;
  isCreativeHub?: boolean;
  isCreativeSupport?: boolean;
  isClient?: boolean;
  userType?: UserType;
  originalPersonalInfo?: PersonalInfoData | null;
}

interface ValidationErrors {
  name?: string;
  username?: string;
  phoneNumber?: string;
  bio?: string;
}

export default function PersonalInfoStep({ data, onChange, onValidationChange, isCreativeHub = false, isCreativeSupport = false, isClient = false, userType, originalPersonalInfo }: PersonalInfoStepProps) {
  const t = useTranslations('personalInfo');
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const ref = useRef<HTMLTextAreaElement | null>(null);

  const [usernameValidation, setUsernameValidation] = useState<{
    checking: boolean;
    available: boolean | null;
    message: string;
  }>({
    checking: false,
    available: null,
    message: '',
  });
  const [phoneValidation, setPhoneValidation] = useState<{
    checking: boolean;
    available: boolean | null;
    message: string;
  }>({
    checking: false,
    available: null,
    message: '',
  });

  // Validate all fields and update parent (email is excluded - comes from signup)
  useEffect(() => {
    const nameError = validateField('name', data.name);
    const usernameError = validateField('username', data.username);
    const phoneError = validateField('phoneNumber', data.phoneNumber);
    const bioError = validateField('bio', data.bio);

    // Only require username/phone validation if changed from original
    let finalUsernameError = usernameError;
    let finalPhoneError = phoneError;
    if (originalPersonalInfo) {
      if (data.username === originalPersonalInfo.username) {
        // Skip username availability check if unchanged
        if (finalUsernameError && !['', undefined].includes(finalUsernameError)) {
          // Only keep format/length errors
          finalUsernameError = ['Username is required', 'Username must be at least 3 characters', 'Username can only contain letters, numbers, dots, hyphens, and underscores', t('validationUsernameRequired'), t('validationUsernameMinLength'), t('validationUsernameFormat')].includes(finalUsernameError) ? finalUsernameError : undefined;
        }
      } else {
        // Also check if username validation failed (only if changed)
        if (usernameValidation.available === false) {
          finalUsernameError = usernameValidation.message;
        }
      }
      if (normalizePhone(data.phoneNumber) === normalizePhone(originalPersonalInfo.phoneNumber)) {
        // Skip phone availability check if unchanged
        if (finalPhoneError && !['', undefined].includes(finalPhoneError)) {
          // Only keep format errors
          finalPhoneError = ['Invalid phone number format', t('validationPhoneFormat')].includes(finalPhoneError) ? finalPhoneError : undefined;
        }
      } else {
        // Also check if phone validation failed (only if changed)
        if (phoneValidation.available === false) {
          finalPhoneError = phoneValidation.message;
        }
      }
    } else {
      // No original info, check as normal
      if (usernameValidation.available === false) {
        finalUsernameError = usernameValidation.message;
      }
      if (phoneValidation.available === false) {
        finalPhoneError = phoneValidation.message;
      }
    }

    const isValid = !nameError && !finalUsernameError && !finalPhoneError && !bioError;
    onValidationChange?.(isValid);
  }, [data, onValidationChange, t, phoneValidation, usernameValidation, originalPersonalInfo]);

  const validateField = (name: string, value: string): string | undefined => {
    switch (name) {
      case 'name':
        if (!value.trim()) {
          return t('validationNameRequired');
        }
        if (value.trim().length < 2) {
          return t('validationNameMinLength');
        }
        return undefined;

      case 'username':
        if (!value.trim()) {
          return t('validationUsernameRequired');
        }
        if (value.trim().length < 3) {
          return t('validationUsernameMinLength');
        }
        if (!/^[a-zA-Z0-9_]+$/.test(value.trim())) {
          return t('validationUsernameFormat');
        }
        return undefined;

      case 'phoneNumber':
        if (!value.trim()) {
          return undefined;
        }
        // Supports any country; bare local numbers (e.g. 0789...) are treated as Rwandan.
        const cleanedPhone = value.replace(/\s|-|\(|\)/g, '');
        if (!isValidPhone(cleanedPhone)) {
          return t('validationPhoneFormat');
        }
        return undefined;

      case 'bio':
        if (!value.trim()) {
          return t('validationBioRequired') || 'Bio is required';
        }
        return undefined;

      default:
        return undefined;
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    const newData = {
      ...data,
      [name]: value,
    };
    onChange(newData);

    // Reset username validation when username changes
    if (name === 'username') {
      setUsernameValidation({ checking: false, available: null, message: '' });
      setUsernameBlurred(false);
    }

    // Reset phone validation when phone changes
    if (name === 'phoneNumber') {
      setPhoneValidation({ checking: false, available: null, message: '' });
      setPhoneBlurred(false);
    }

    // Validate phone and other fields immediately on change
    if (name === 'phoneNumber' || touched[name]) {
      const error = validateField(name, value);
      setErrors(prev => ({
        ...prev,
        [name]: error,
      }));
    }
  };

  const handlePhoneChange = (value: string) => {
    onChange({
      ...data,
      phoneNumber: value,
    });

    setPhoneValidation({ checking: false, available: null, message: '' });
    setPhoneBlurred(false);

    const error = validateField('phoneNumber', value);
    setErrors(prev => ({
      ...prev,
      phoneNumber: error,
    }));
  };

  const handlePhoneBlur = () => {
    setTouched(prev => ({ ...prev, phoneNumber: true }));
    setPhoneBlurred(true);

    const error = validateField('phoneNumber', data.phoneNumber);
    setErrors(prev => ({
      ...prev,
      phoneNumber: error,
    }));
  };

  // Track if username field has been blurred (user left the field)
  const [usernameBlurred, setUsernameBlurred] = useState(false);
  // Track if phone field has been blurred (user left the field)
  const [phoneBlurred, setPhoneBlurred] = useState(false);

  // Debounced username validation - only after user stops typing and has left the field
  useEffect(() => {
    // Only validate if:
    // 1. Username has value
    // 2. Field has been blurred (user left the field)
    // 3. No basic validation errors
    // 4. Username changed from original (if present)
    const usernameChanged = !originalPersonalInfo || data.username !== originalPersonalInfo.username;
    if (data.username && usernameBlurred && !errors.username && usernameChanged) {
      // Only validate if username passes basic validation
      const basicValidation = validateField('username', data.username);
      if (basicValidation) {
        setUsernameValidation({ checking: false, available: null, message: '' });
        return;
      }

      const trimmedUsername = data.username.trim();
      if (trimmedUsername.length < 3) {
        setUsernameValidation({ checking: false, available: null, message: '' });
        return;
      }

      setUsernameValidation({ checking: true, available: null, message: '' });

      const timeoutId = setTimeout(async () => {
        try {
          const response = await validateUsername(trimmedUsername);
          setUsernameValidation({
            checking: false,
            available: response.data.available,
            message: response.data.message,
          });

          // Update error if username is not available
          if (!response.data.available) {
            setErrors(prev => ({
              ...prev,
              username: response.data.message,
            }));
          } else {
            // Clear username error if available
            setErrors(prev => {
              const newErrors = { ...prev };
              if (newErrors.username && newErrors.username !== t('validationUsernameRequired') &&
                newErrors.username !== t('validationUsernameMinLength') &&
                newErrors.username !== t('validationUsernameFormat')) {
                delete newErrors.username;
              }
              return newErrors;
            });
          }
        } catch (error: any) {
          console.error('Username validation error:', error);
          setUsernameValidation({
            checking: false,
            available: null,
            message: error.response?.data?.message || 'Failed to validate username',
          });
        }
      }, 500); // 500ms debounce

      return () => clearTimeout(timeoutId);
    } else if (!data.username || !usernameBlurred || !usernameChanged) {
      setUsernameValidation({ checking: false, available: null, message: '' });
    }
  }, [data.username, usernameBlurred, errors.username, t, originalPersonalInfo]);

  // Debounced phone validation - triggers immediately on input change
  useEffect(() => {
    // Only validate if:
    // 1. Phone has value
    // 2. No basic validation errors
    // 3. Phone changed from original (if present)
    const phoneChanged = !originalPersonalInfo || normalizePhone(data.phoneNumber) !== normalizePhone(originalPersonalInfo.phoneNumber);
    if (data.phoneNumber && !errors.phoneNumber && phoneChanged) {
      // Only validate if phone passes basic validation
      const basicValidation = validateField('phoneNumber', data.phoneNumber);
      if (basicValidation) {
        setPhoneValidation({ checking: false, available: null, message: '' });
        return;
      }

      // Clean phone number for validation (remove spaces, dashes, parentheses)
      const cleanedPhone = data.phoneNumber.replace(/\s|-|\(|\)/g, '').trim();
      if (!cleanedPhone) {
        setPhoneValidation({ checking: false, available: null, message: '' });
        return;
      }

      setPhoneValidation({ checking: true, available: null, message: '' });

      const timeoutId = setTimeout(async () => {
        try {
          const response = await validatePhone(cleanedPhone);
          setPhoneValidation({
            checking: false,
            available: response.data.available,
            message: response.data.message,
          });

          // Update error if phone is not available
          if (!response.data.available) {
            setErrors(prev => ({
              ...prev,
              phoneNumber: response.data.message,
            }));
          } else {
            // Clear phone error if available
            setErrors(prev => {
              const newErrors = { ...prev };
              return newErrors;
            });
          }
        } catch (error: any) {
          console.error('Phone validation error:', error);
          setPhoneValidation({
            checking: false,
            available: null,
            message: error.response?.data?.message || 'Failed to validate phone number',
          });
        }
      }, 500); // 500ms debounce

      return () => clearTimeout(timeoutId);
    } else if (!data.phoneNumber || !phoneChanged) {
      setPhoneValidation({ checking: false, available: null, message: '' });
    }
  }, [data.phoneNumber, errors.phoneNumber, t, originalPersonalInfo]);

  const handleBlur = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setTouched(prev => ({ ...prev, [name]: true }));

    // Track when username field is blurred
    if (name === 'username') {
      setUsernameBlurred(true);
    }

    // Track when phone field is blurred
    if (name === 'phoneNumber') {
      setPhoneBlurred(true);
    }

    const error = validateField(name, value);
    setErrors(prev => ({
      ...prev,
      [name]: error,
    }));
  };

  const handleInput = () => {
    const el = ref.current;
    if (!el) return;

    el.style.height = "auto";               // Reset height
    el.style.height = `${el.scrollHeight}px`; // Set new height
  };


  return (
    <div>
      <div className="space-y-4 sm:space-y-6">
        {/* Name and Username - Side by side on md+, stacked on mobile */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
          <div>
            <input
              type="text"
              name="name"
              placeholder={t('namePlaceholder')}
              value={data.name}
              onChange={handleInputChange}
              onBlur={handleBlur}
              className={`w-full px-4 py-3 text-sm sm:text-base border rounded-full focus:outline-none focus:ring-2 focus:ring-primary/20 ${errors.name
                ? 'border-red-500 focus:border-red-500'
                : 'border-gray-200 focus:border-primary'
                }`}
            />
            {errors.name && (
              <p className="mt-1 text-xs sm:text-sm text-red-600">{errors.name}</p>
            )}
          </div>
          <div>
            <input
              type="text"
              name="username"
              placeholder={t('usernamePlaceholder')}
              value={data.username}
              onChange={handleInputChange}
              onBlur={handleBlur}
              className={`w-full px-4 py-3 text-sm sm:text-base border rounded-full focus:outline-none focus:ring-2 focus:ring-primary/20 ${errors.username
                ? 'border-red-500 focus:border-red-500'
                : usernameValidation.available === true
                  ? 'border-green-500 focus:border-green-500'
                  : 'border-gray-200 focus:border-primary'
                }`}
            />
            {/* Username validation message */}
            {usernameBlurred && data.username && !errors.username && (
              <div className="mt-1 flex items-center gap-1 sm:gap-2">
                {usernameValidation.checking ? (
                  <div className="flex items-center gap-1 sm:gap-2 text-gray-500 text-xs sm:text-sm">
                    <svg className="animate-spin h-3 sm:h-4 w-3 sm:w-4" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>Checking availability...</span>
                  </div>
                ) : usernameValidation.available === true ? (
                  <div className="flex items-center gap-1 sm:gap-2 text-green-600 text-xs sm:text-sm">
                    <svg className="w-3 sm:w-4 h-3 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span>{usernameValidation.message || 'Username is available'}</span>
                  </div>
                ) : usernameValidation.available === false ? (
                  <div className="flex items-center gap-1 sm:gap-2 text-red-600 text-xs sm:text-sm">
                    <svg className="w-3 sm:w-4 h-3 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                    <span>{usernameValidation.message || 'Username is not available'}</span>
                  </div>
                ) : null}
              </div>
            )}
            {errors.username && (
              <p className="mt-1 text-xs sm:text-sm text-red-600">{errors.username}</p>
            )}
          </div>
        </div>

        {/* Stage name and Phone - hide stage name for client, creative hub, creative supporter/company, and empty type. But always show phone. */}
        {(() => {
          const hideStageName =
            isClient ||
            isCreativeHub ||
            isCreativeSupport ||
            userType === UserType.CREATIVE_SUPPORTER ||
            userType === UserType.CREATIVE_SUPPORTER_COMPANY ||
            userType === UserType.CLIENT;
          return hideStageName;
        })() ? (
          // For client and hub users: show phone field full width (no stage name)
          <div>
            <PhoneInputWithCountry
              value={data.phoneNumber}
              onChange={handlePhoneChange}
              onBlur={handlePhoneBlur}
              placeholder={t('phonePlaceholder')}
              error={errors.phoneNumber}
              touched={touched.phoneNumber}
              isValidating={phoneValidation.checking}
            />
            {/* Phone validation message */}
            {phoneBlurred && data.phoneNumber && !errors.phoneNumber && (
              <div className="mt-1 flex items-center gap-1 sm:gap-2">
                {phoneValidation.checking ? (
                  <div className="flex items-center gap-1 sm:gap-2 text-gray-500 text-xs sm:text-sm">
                    <svg className="animate-spin h-3 sm:h-4 w-3 sm:w-4" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>Checking availability...</span>
                  </div>
                ) : phoneValidation.available === true ? (
                  <div className="flex items-center gap-1 sm:gap-2 text-green-600 text-xs sm:text-sm">
                    <svg className="w-3 sm:w-4 h-3 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span>{phoneValidation.message || 'Phone number is available'}</span>
                  </div>
                ) : phoneValidation.available === false ? (
                  <div className="flex items-center gap-1 sm:gap-2 text-red-600 text-xs sm:text-sm">
                    <svg className="w-3 sm:w-4 h-3 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                    <span>{phoneValidation.message || 'Phone number is not available'}</span>
                  </div>
                ) : null}
              </div>
            )}
            {errors.phoneNumber && (
              <p className="text-xs sm:text-sm text-red-600">{errors.phoneNumber}</p>
            )}
            <label className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm text-gray-700 rounded-xl px-4 py-3">
              <input
                type="checkbox"
                checked={!!data.isPhonePublic}
                onChange={(e) => onChange({ ...data, isPhonePublic: e.target.checked })}
                className="h-4 w-4 text-primary focus:ring-primary/20"
              />
              <span>Make phone number public</span>
            </label>
          </div>
        ) : (
          <>
            {/* // For non-client users (artists, hubs, supporters): show stage name and phone side by side */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
              <div>
                <input
                  type="text"
                  name="title"
                  placeholder={t('titlePlaceholder') || 'Professional Title (e.g., Graphic Designer, Photographer)'}
                  value={data.title || ''}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 text-sm sm:text-base border border-gray-200 rounded-full focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div>
                <PhoneInputWithCountry
                  value={data.phoneNumber}
                  onChange={handlePhoneChange}
                  onBlur={handlePhoneBlur}
                  placeholder={t('phonePlaceholder')}
                  error={errors.phoneNumber}
                  touched={touched.phoneNumber}
                  isValidating={phoneValidation.checking}
                />
                {/* Phone validation message */}
                {phoneBlurred && data.phoneNumber && !errors.phoneNumber && (
                  <div className="mt-1 flex items-center gap-1 sm:gap-2">
                    {phoneValidation.checking ? (
                      <div className="flex items-center gap-1 sm:gap-2 text-gray-500 text-xs sm:text-sm">
                        <svg className="animate-spin h-3 sm:h-4 w-3 sm:w-4" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <span>Checking availability...</span>
                      </div>
                    ) : phoneValidation.available === true ? (
                      <div className="flex items-center gap-1 sm:gap-2 text-green-600 text-xs sm:text-sm">
                        <svg className="w-3 sm:w-4 h-3 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        <span>{phoneValidation.message || 'Phone number is available'}</span>
                      </div>
                    ) : phoneValidation.available === false ? (
                      <div className="flex items-center gap-1 sm:gap-2 text-red-600 text-xs sm:text-sm">
                        <svg className="w-3 sm:w-4 h-3 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                        <span>{phoneValidation.message || 'Phone number is not available'}</span>
                      </div>
                    ) : null}
                  </div>
                )}
                {errors.phoneNumber && (
                  <p className="text-xs sm:text-sm text-red-600">{errors.phoneNumber}</p>
                )}
                <label className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm text-gray-700 rounded-xl px-3 sm:px-4 py-2.5 sm:py-3">
                  <input
                    type="checkbox"
                    checked={!!data.isPhonePublic}
                    onChange={(e) => onChange({ ...data, isPhonePublic: e.target.checked })}
                    className="h-4 w-4 text-primary focus:ring-[#fff0f4]"
                  />
                  <span>Make phone number public</span>
                </label>
              </div>
              {/* Stage Name - Only show for CREATIVE_ARTIST, auto-filled from username */}
              {userType === UserType.CREATIVE_ARTIST && (
                <div className="sm:col-span-2">
                  <input
                    type="text"
                    name="stageName"
                    placeholder={t('stageNamePlaceholder') || 'Stage Name'}
                    value={data.username || ''}
                    disabled
                    className="w-full px-4 py-3 text-sm sm:text-base border border-gray-200 rounded-full bg-gray-50 text-gray-500 cursor-not-allowed"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    This is your public stage name. It will be the same as your username.
                  </p>
                </div>
              )}
            </div>

            {/* TIN Number - Only show for CREATIVE_SUPPORTER */}
            {userType === UserType.CREATIVE_SUPPORTER && (
              <div>
                <input
                  type="text"
                  name="tinNumber"
                  placeholder="TIN Number (Optional)"
                  value={data.tinNumber || ''}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 text-sm sm:text-base border border-gray-200 rounded-full focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>
            )}
          </>
        )}

        {/* Bio */}
        <div>
          <textarea
            name="bio"
            placeholder={t('bioPlaceholder')}
            value={data.bio}
            onChange={handleInputChange}
            onBlur={handleBlur}
            onInput={handleInput}
            ref={ref}
            rows={2}
            className={`w-full overflow-hidden resize-y px-4 py-3 text-sm sm:text-base border rounded-4xl focus:outline-none focus:ring-2 focus:ring-primary/20 ${errors.bio
              ? 'border-red-500 focus:border-red-500'
              : 'border-gray-200 focus:border-primary'
              }`}
          />
          {errors.bio && (
            <p className="mt-1 text-xs sm:text-sm text-red-600">{errors.bio}</p>
          )}
        </div>
      </div>
    </div>
  );
}


