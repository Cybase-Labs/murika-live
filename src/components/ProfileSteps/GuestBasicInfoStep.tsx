'use client';

import React, {
    forwardRef,
    useEffect,
    useImperativeHandle,
    useMemo,
    useState,
} from 'react';
import { createProfile, updateProfile, UserType } from '@/services/profile';

interface GuestBasicInfoStepProps {
    profileId?: string | null;
    profileCreated?: boolean;
    initialEmail?: string | null;
    initialName?: string | null;
    initialPhone?: string | null;
    onValidationChange?: (isValid: boolean) => void;
    onSuccess?: (profileId: string) => void;
    onError?: (error: string) => void;
}

export interface GuestBasicInfoStepRef {
    handleSubmit: () => Promise<void>;
    isSubmitting: boolean;
}

const GuestBasicInfoStep = forwardRef<GuestBasicInfoStepRef, GuestBasicInfoStepProps>(
    (
        {
            profileId,
            profileCreated,
            initialEmail,
            initialName,
            initialPhone,
            onValidationChange,
            onSuccess,
            onError,
        },
        ref
    ) => {
        const [names, setNames] = useState(initialName || '');
        const [email, setEmail] = useState(initialEmail || '');
        const [phone, setPhone] = useState(initialPhone || '');
        const [localError, setLocalError] = useState('');
        const [isSubmitting, setIsSubmitting] = useState(false);

        useEffect(() => {
            const storedName =
                localStorage.getItem('signupName') || sessionStorage.getItem('signupName') || '';
            const storedEmail =
                localStorage.getItem('userEmail') ||
                sessionStorage.getItem('userEmail') ||
                localStorage.getItem('signupEmail') ||
                sessionStorage.getItem('signupEmail') ||
                '';
            const storedPhone =
                localStorage.getItem('signupPhone') || sessionStorage.getItem('signupPhone') || '';

            if (!names && storedName) setNames(storedName);
            if (!email && storedEmail) setEmail(storedEmail);
            if (!phone && storedPhone) setPhone(storedPhone);
        }, []);

        const isValid = useMemo(() => {
            return !!names.trim() && !!email.trim() && !!phone.trim();
        }, [names, email, phone]);

        useEffect(() => {
            onValidationChange?.(isValid);
        }, [isValid, onValidationChange]);

        const buildUsername = (value: string) => {
            const base = value.split('@')[0]?.replace(/[^a-zA-Z0-9_]/g, '') || 'guest';
            return `${base}_${Date.now().toString().slice(-5)}`.toLowerCase();
        };

        const extractProfileId = (response: any) => {
            return (
                response?.data?.id ||
                response?.data?.profile?.id ||
                response?.profile?.id ||
                response?.id ||
                profileId ||
                ''
            );
        };

        const handleSubmit = async () => {
            setLocalError('');

            if (!isValid) {
                const message = 'Please enter your names, email, and phone number.';
                setLocalError(message);
                onError?.(message);
                return;
            }

            try {
                setIsSubmitting(true);

                const payload: any = {
                    user_type: UserType.GUEST_USER,
                    email: email.trim(),
                    username: buildUsername(email.trim()),
                    name: names.trim(),
                    phone: phone.trim(),
                    phoneNumber: phone.trim(),
                    phone_number: phone.trim(),
                };

                const response =
                    profileCreated && profileId
                        ? await updateProfile(profileId, payload)
                        : await createProfile(payload);

                const newProfileId = extractProfileId(response);

                if (!newProfileId) {
                    throw new Error('Profile created, but no profile ID was returned.');
                }

                localStorage.setItem('signupName', names.trim());
                localStorage.setItem('signupPhone', phone.trim());
                localStorage.setItem('userEmail', email.trim());
                sessionStorage.setItem('signupName', names.trim());
                sessionStorage.setItem('signupPhone', phone.trim());
                sessionStorage.setItem('userEmail', email.trim());

                onSuccess?.(newProfileId);
            } catch (error: any) {
                const message =
                    error?.response?.data?.message ||
                    error?.response?.data?.error ||
                    error?.message ||
                    'Failed to save guest profile.';

                setLocalError(message);
                onError?.(message);
            } finally {
                setIsSubmitting(false);
            }
        };

        useImperativeHandle(ref, () => ({
            handleSubmit,
            isSubmitting,
        }));

        return (
            <div className="w-full max-w-2xl">
                <div className="rounded-3xl border border-gray-100 bg-white p-5 sm:p-6 shadow-sm">
                    <div className="mb-6">
                        <p className="text-xl font-semibold text-gray-900">
                            Complete your guest profile
                        </p>
                        <p className="mt-1 text-sm leading-6 text-gray-600">
                            Add the basic details needed to browse content, discover talent, and explore opportunities on Murika.
                        </p>
                    </div>

                    <div className="space-y-4">
                        <div>
                            <label className="mb-1 block text-sm font-medium text-gray-700">
                                Names
                            </label>
                            <input
                                value={names}
                                onChange={(e) => setNames(e.target.value)}
                                placeholder="Enter your full names"
                                className="w-full px-4 py-2.5 text-sm bg-white border border-[#E5E7EB] rounded-full
            focus:outline-none focus:ring-2 focus:ring-[#F71749]/30 focus:border-[#F71749]
            transition-colors placeholder:text-gray-300"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-sm font-medium text-gray-700">
                                Email
                            </label>
                            <input
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="Enter your email"
                                disabled
                                type="email"
                                className="w-full px-4 py-2.5 text-sm bg-white border border-[#E5E7EB] rounded-full
            focus:outline-none focus:ring-2 focus:ring-[#F71749]/30 focus:border-[#F71749]
            transition-colors placeholder:text-gray-300"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-sm font-medium text-gray-700">
                                Phone number
                            </label>
                            <input
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                placeholder="Enter your phone number"
                                className="w-full px-4 py-2.5 text-sm bg-white border border-[#E5E7EB] rounded-full
            focus:outline-none focus:ring-2 focus:ring-[#F71749]/30 focus:border-[#F71749]
            transition-colors placeholder:text-gray-300"
                            />
                        </div>

                        {localError && (
                            <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
                                {localError}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        );
    }
);

GuestBasicInfoStep.displayName = 'GuestBasicInfoStep';

export default GuestBasicInfoStep;