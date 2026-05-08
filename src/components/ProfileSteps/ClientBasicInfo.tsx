'use client';

import React, { useEffect, useState } from 'react';
import { ClientProfileData } from '@/types/userProfileForms';
import { validateUsername, validatePhone, isValidPhone } from '@/services/profile';
import { BaseInput, BaseTextArea, CheckboxField, PhoneInputWithCountry } from './FormComponents';

interface ClientBasicInfoProps {
  data: ClientProfileData;
  onChange: (data: ClientProfileData) => void;
  onValidationChange: (isValid: boolean) => void;
  userEmail?: string | null;
}

export default function ClientBasicInfo({
  data,
  onChange,
  onValidationChange,
  userEmail,
}: ClientBasicInfoProps) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const requiredFields: (keyof ClientProfileData)[] = [
    'username',
    'name',
    'phoneNumber',
    'bio',
  ];

  const validateField = async (field: string, value: string): Promise<string | undefined> => {
    switch (field) {
      case 'username':
        if (!value.trim()) return 'Username is required';
        if (value.length < 3) return 'Username must be at least 3 characters';
        if (!/^[a-zA-Z0-9._-]+$/.test(value)) return 'Username can only contain letters, numbers, dots, hyphens, and underscores';
        try {
          const response = await validateUsername(value.trim().toLowerCase());
          if (response.data?.available === false) return 'Username is already taken';
        } catch (error) {
          console.error('Username validation error:', error);
        }
        return undefined;

      case 'email':
        if (!value.trim()) return 'Email is required';
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'Please enter a valid email address';
        return undefined;

      case 'name':
        if (!value.trim()) return 'Full name is required';
        if (value.length < 2) return 'Name must be at least 2 characters';
        return undefined;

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

      case 'bio':
        if (!value.trim()) return 'Bio is required';
        if (value.length < 10) return 'Bio must be at least 10 characters';
        return undefined;

      default:
        return undefined;
    }
  };

  const handleFieldChange = async (field: keyof ClientProfileData, value: string) => {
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

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <BaseInput
          label="Username *"
          value={data.username || ''}
          onChange={(e) => handleFieldChange('username', e.target.value)}
          onBlur={() => setTouched({ ...touched, username: true })}
          placeholder="Enter your username"
          error={errors.username}
          touched={touched.username}
        />

        <BaseInput
          label="Email Address *"
          type="email"
          disabled
          value={data.email || userEmail || ''}
          onChange={(e) => handleFieldChange('email', e.target.value)}
          onBlur={() => setTouched({ ...touched, email: true })}
          placeholder="Enter your email"
          error={errors.email}
          touched={touched.email}
        />

        <BaseInput
          label="Full Name *"
          value={data.name || ''}
          onChange={(e) => handleFieldChange('name', e.target.value)}
          onBlur={() => setTouched({ ...touched, name: true })}
          placeholder="Enter your full name"
          error={errors.name}
          touched={touched.name}
        />

        <PhoneInputWithCountry
          label="Phone Number *"
          value={data.phoneNumber || ''}
          onChange={(value) => handleFieldChange('phoneNumber', value)}
          onBlur={() => setTouched({ ...touched, phoneNumber: true })}
          placeholder="Phone number"
          error={errors.phoneNumber}
          touched={touched.phoneNumber}
        />
      </div>

      <BaseTextArea
        label="Bio *"
        value={data.bio || ''}
        onChange={(e) => handleFieldChange('bio', e.target.value)}
        onBlur={() => setTouched({ ...touched, bio: true })}
        placeholder="Tell us about yourself"
        error={errors.bio}
        touched={touched.bio}
        maxLength={500}
      />

      <div>
        <CheckboxField
          label="Make my phone number public"
          id="isPhonePublic"
          checked={data.isPhonePublic || false}
          onChange={(e) => onChange({ ...data, isPhonePublic: e.target.checked })}
        />
      </div>
    </div>
  );
}
