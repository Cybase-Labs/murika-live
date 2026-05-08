'use client';

import React, { useEffect, useState } from 'react';
import { CreativeArtistProfileData } from '@/types/userProfileForms';
import { validateUsername } from '@/services/profile';
import { BaseInput } from './FormComponents';

interface CreativeArtistBasicInfoProps {
  data: CreativeArtistProfileData;
  onChange: (data: CreativeArtistProfileData) => void;
  onValidationChange: (isValid: boolean) => void;
  userEmail?: string | null;
}

export default function CreativeArtistBasicInfo({
  data,
  onChange,
  onValidationChange,
  userEmail,
}: CreativeArtistBasicInfoProps) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const requiredFields: (keyof CreativeArtistProfileData)[] = [
    'username',
    'name',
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

        <div className="md:col-span-2">
          <BaseInput
            label="Full Name *"
            value={data.name || ''}
            onChange={(e) => handleFieldChange('name', e.target.value)}
            onBlur={() => setTouched({ ...touched, name: true })}
            placeholder="Enter your full name"
            error={errors.name}
            touched={touched.name}
          />
        </div>
      </div>
    </div>
  );
}
