import React, { useEffect, useMemo, useState } from 'react';
import Modal from './ui/Modal';
import { useTranslations } from 'next-intl';
import { BaseInput, BaseTextArea } from './ProfileSteps/FormComponents';
import {
    getCurrentUserProfile,
    isValidPhone,
    normalizePhone,
    updateProfile,
    validatePhone,
    validateUsername,
} from '@/services/profile';
import { getAuthUserById, updateAuthUserById } from '@/services/auth';
import { useDebounce } from '@/hooks/useDebounce';
import {
    CheckCircle2,
    Loader2,
    Mail,
    Phone,
    Save,
    ShieldCheck,
    UserCircle,
    X,
} from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

interface AccountModalProps {
    isOpen: boolean;
    onClose: () => void;
    userType: string;
    profile: any;
    userId?: string | null;
    isNormalUser?: boolean;
    onProfileUpdate?: (data: any) => void;
}

const unwrapProfile = (response: any) => {
    const responseData = response?.data ?? response;

    if (responseData?.data && (responseData.data.id || responseData.data.username)) {
        return responseData.data;
    }

    return responseData || null;
};

const unwrapUser = (response: any) => {
    const responseData = response?.data ?? response;

    if (
        responseData?.email ||
        responseData?.firstName ||
        responseData?.lastName ||
        responseData?.phone ||
        responseData?.id
    ) {
        return responseData;
    }

    if (
        responseData?.data &&
        (responseData.data.email ||
            responseData.data.firstName ||
            responseData.data.lastName ||
            responseData.data.phone ||
            responseData.data.id)
    ) {
        return responseData.data;
    }

    return responseData?.data || responseData || {};
};

const cleanPhone = (value: string) => value.replace(/[\s\-()]/g, '').trim();

const normalizePhoneForApi = (value: string) => {
    let cleaned = cleanPhone(value);

    if (cleaned.startsWith('00')) cleaned = `+${cleaned.slice(2)}`;
    if (/^07\d{8}$/.test(cleaned)) return `+250${cleaned.slice(1)}`;
    if (/^7\d{8}$/.test(cleaned)) return `+250${cleaned}`;
    if (/^2507\d{8}$/.test(cleaned)) return `+${cleaned}`;
    if (/^\+2507\d{8}$/.test(cleaned)) return cleaned;

    return cleaned;
};

const isValidRwandaPhone = (value: string) => {
    const normalized = normalizePhoneForApi(value);
    return /^\+2507\d{8}$/.test(normalized);
};

const getStoredNormalUserFallback = () => {
    if (typeof window === 'undefined') {
        return {
            email: '',
            phone: '',
            firstName: '',
            lastName: '',
            role: 'USER' as 'ADMIN' | 'USER' | 'MODERATOR',
        };
    }

    return {
        email:
            localStorage.getItem('userEmail') ||
            localStorage.getItem('signupEmail') ||
            sessionStorage.getItem('userEmail') ||
            sessionStorage.getItem('signupEmail') ||
            '',
        phone:
            localStorage.getItem('signupPhone') ||
            sessionStorage.getItem('signupPhone') ||
            '',
        firstName:
            localStorage.getItem('signupFirstName') ||
            sessionStorage.getItem('signupFirstName') ||
            '',
        lastName:
            localStorage.getItem('signupLastName') ||
            sessionStorage.getItem('signupLastName') ||
            '',
        role: (localStorage.getItem('userRole') || 'USER') as
            | 'ADMIN'
            | 'USER'
            | 'MODERATOR',
    };
};

const formatUserType = (value?: string) => {
    if (!value) return 'Profile';

    return value
        .toLowerCase()
        .split('_')
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ');
};

const AccountModal: React.FC<AccountModalProps> = ({
    isOpen,
    onClose,
    userType,
    profile,
    userId,
    isNormalUser = false,
    onProfileUpdate,
}) => {
    const queryClient = useQueryClient();
    const t = useTranslations('auth');

    const [form, setForm] = useState({
        username: '',
        email: '',
        official_name: '',
        stage_name: '',
        short_bio: '',
        phone: '',
        company_name: '',
        company_website: '',
    });

    const [normalForm, setNormalForm] = useState({
        email: '',
        phone: '',
        firstName: '',
        lastName: '',
        role: 'USER' as 'ADMIN' | 'USER' | 'MODERATOR',
    });

    const [normalErrors, setNormalErrors] = useState<Record<string, string>>({});
    const [normalSaving, setNormalSaving] = useState(false);
    const [normalSuccess, setNormalSuccess] = useState<string | null>(null);

    const [errors, setErrors] = useState<Record<string, string>>({});
    const [validatingFields, setValidatingFields] = useState<Record<string, boolean>>({});
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const {
        data: freshProfile,
        isFetching: isFetchingProfile,
        refetch: refetchProfile,
    } = useQuery({
        queryKey: ['accountProfile', 'me'],
        queryFn: async () => unwrapProfile(await getCurrentUserProfile()),
        enabled: isOpen && !isNormalUser,
        initialData: profile || undefined,
        staleTime: 0,
        gcTime: 1000 * 60 * 5,
        retry: false,
        refetchOnMount: 'always',
        refetchOnWindowFocus: false,
    });

    const currentProfile = freshProfile || profile;
    const effectiveUserType = currentProfile?.user_type || userType;
    const isCompanyProfile =
        effectiveUserType === 'CLIENT' || effectiveUserType === 'CREATIVE_SUPPORTER_COMPANY';

    const {
        data: normalUser,
        isLoading: normalUserLoading,
        refetch: refetchNormalUser,
    } = useQuery({
        queryKey: ['authUser', userId],
        queryFn: async () => {
            if (!userId) return null;
            const response = await getAuthUserById(userId);
            return unwrapUser(response);
        },
        enabled: isOpen && isNormalUser && !!userId,
        staleTime: 1000 * 60 * 2,
        retry: false,
    });

    const debouncedUsername = useDebounce(form.username, 800);
    const debouncedPhone = useDebounce(form.phone, 800);

    useEffect(() => {
        if (!isOpen) return;

        setError(null);
        setErrors({});

        if (!isNormalUser) {
            void refetchProfile();
        }
    }, [isOpen, isNormalUser, refetchProfile]);

    useEffect(() => {
        if (!isOpen) return;

        if (isNormalUser) {
            const fallback = getStoredNormalUserFallback();

            if (normalUser) {
                setNormalForm({
                    email: normalUser.email || fallback.email || '',
                    phone: normalUser.phone || fallback.phone || '',
                    firstName: normalUser.firstName || normalUser.first_name || fallback.firstName || '',
                    lastName: normalUser.lastName || normalUser.last_name || fallback.lastName || '',
                    role: normalUser.role || fallback.role || 'USER',
                });
            } else {
                setNormalForm(fallback);
            }

            setNormalErrors({});
            setNormalSuccess(null);
            return;
        }

        if (currentProfile) {
            setForm({
                username: currentProfile.username || '',
                email: currentProfile.email || '',
                official_name: currentProfile.official_name || '',
                stage_name: currentProfile.stage_name || '',
                short_bio: currentProfile.short_bio || '',
                phone: currentProfile.phone || '',
                company_name: currentProfile.company_name || '',
                company_website: currentProfile.company_website || '',
            });
        }
    }, [isOpen, isNormalUser, normalUser, currentProfile]);

    const validateFieldSync = (field: string, value: string): string | undefined => {
        switch (field) {
            case 'username':
                if (!value.trim()) return 'Username is required';
                if (value.length < 3) return 'Username must be at least 3 characters';
                if (!/^[a-zA-Z0-9._-]+$/.test(value)) {
                    return 'Username can only contain letters, numbers, dots, hyphens, and underscores';
                }
                return undefined;

            case 'phone': {
                if (!value.trim()) return undefined;
                const cleanedPhone = value.replace(/\s|-|\(|\)/g, '');
                if (!isValidPhone(cleanedPhone)) return 'Please enter a valid phone number';
                return undefined;
            }

            case 'official_name':
                if (!value.trim()) return 'Official name is required';
                return undefined;

            default:
                return undefined;
        }
    };

    const handleChange = (
        event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
    ) => {
        const { name, value } = event.target;

        setForm((previous) => ({ ...previous, [name]: value }));

        const fieldError = validateFieldSync(name, value);
        setErrors((previous) => ({ ...previous, [name]: fieldError || '' }));
    };

    useEffect(() => {
        const username = debouncedUsername?.trim().toLowerCase();

        if (!username || username === currentProfile?.username || errors.username) return;

        let isCancelled = false;

        setValidatingFields((previous) => ({ ...previous, username: true }));

        validateUsername(username)
            .then((response) => {
                if (isCancelled) return;

                if (response.data?.available === false) {
                    setErrors((previous) => ({ ...previous, username: 'Username is already taken' }));
                }
            })
            .catch(() => { })
            .finally(() => {
                if (!isCancelled) {
                    setValidatingFields((previous) => ({ ...previous, username: false }));
                }
            });

        return () => {
            isCancelled = true;
        };
    }, [debouncedUsername, currentProfile?.username, errors.username]);

    useEffect(() => {
        const phone = debouncedPhone?.trim();

        if (!phone || errors.phone) return;

        const cleanedPhone = phone.replace(/\s|-|\(|\)/g, '');

        if (
            !isValidPhone(cleanedPhone) ||
            normalizePhone(cleanedPhone) === normalizePhone(currentProfile?.phone ?? '')
        ) {
            return;
        }

        let isCancelled = false;

        setValidatingFields((previous) => ({ ...previous, phone: true }));

        validatePhone(cleanedPhone)
            .then((response) => {
                if (isCancelled) return;

                if (response.data?.available === false) {
                    setErrors((previous) => ({
                        ...previous,
                        phone: 'This phone number is already registered',
                    }));
                }
            })
            .catch(() => { })
            .finally(() => {
                if (!isCancelled) {
                    setValidatingFields((previous) => ({ ...previous, phone: false }));
                }
            });

        return () => {
            isCancelled = true;
        };
    }, [debouncedPhone, currentProfile?.phone, errors.phone]);

    const hasChanges = useMemo(() => {
        if (!currentProfile) return false;

        const normalize = (value: any): string => {
            if (value === null || value === undefined) return '';
            if (Array.isArray(value)) return value.filter(Boolean).join(',').trim();
            return String(value).trim();
        };

        const fields: (keyof typeof form)[] = [
            'username',
            'email',
            'official_name',
            'stage_name',
            'short_bio',
            'phone',
            'company_name',
            'company_website',
        ];

        return fields.some((field) => normalize(form[field]) !== normalize(currentProfile[field]));
    }, [form, currentProfile]);

    const requiredFields: (keyof typeof form)[] = ['username', 'official_name'];

    const isFormValid =
        requiredFields.every((field) => form[field]?.toString().trim() && !errors[field]) &&
        Object.values(validatingFields).every((value) => !value);

    const validateNormalForm = () => {
        const nextErrors: Record<string, string> = {};

        if (!normalForm.firstName.trim()) nextErrors.firstName = 'First name is required';
        if (!normalForm.lastName.trim()) nextErrors.lastName = 'Last name is required';

        if (!normalForm.email.trim()) {
            nextErrors.email = 'Email is required';
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalForm.email.trim())) {
            nextErrors.email = 'Please enter a valid email address';
        }

        if (!normalForm.phone.trim()) {
            nextErrors.phone = 'Phone number is required';
        } else if (!isValidRwandaPhone(normalForm.phone)) {
            nextErrors.phone = 'Use a valid Rwanda phone number, e.g. +250788123456 or 0788123456';
        }

        setNormalErrors(nextErrors);
        return Object.keys(nextErrors).length === 0;
    };

    const handleNormalChange = (field: keyof typeof normalForm, value: string) => {
        setNormalForm((previous) => ({ ...previous, [field]: value }));
        setNormalSuccess(null);

        if (normalErrors[field]) {
            setNormalErrors((previous) => ({ ...previous, [field]: '' }));
        }
    };

    const handleSaveNormalUser = async () => {
        if (!userId) {
            setNormalErrors({ form: 'User ID is missing. Please log in again.' });
            return;
        }

        if (!validateNormalForm()) return;

        setNormalSaving(true);
        setNormalSuccess(null);
        setNormalErrors({});

        try {
            const fullName = `${normalForm.firstName.trim()} ${normalForm.lastName.trim()}`.trim();
            const payload = {
                email: normalForm.email.trim(),
                phone: normalizePhoneForApi(normalForm.phone),
                names: fullName,
                role: normalForm.role || 'USER',
            };

            const response = await updateAuthUserById(userId, payload);

            localStorage.setItem('userEmail', payload.email);
            sessionStorage.setItem('userEmail', payload.email);
            localStorage.setItem('signupFirstName', normalForm.firstName.trim());
            sessionStorage.setItem('signupFirstName', normalForm.firstName.trim());
            localStorage.setItem('signupLastName', normalForm.lastName.trim());
            sessionStorage.setItem('signupLastName', normalForm.lastName.trim());
            localStorage.setItem('signupName', fullName);
            sessionStorage.setItem('signupName', fullName);
            localStorage.setItem('signupPhone', payload.phone);
            sessionStorage.setItem('signupPhone', payload.phone);

            await queryClient.invalidateQueries({ queryKey: ['authUser', userId] });

            if (onProfileUpdate) onProfileUpdate(response?.data || { ...payload, firstName: normalForm.firstName.trim(), lastName: normalForm.lastName.trim() });

            setNormalForm((previous) => ({ ...previous, ...payload, firstName: normalForm.firstName.trim(), lastName: normalForm.lastName.trim() } as any));
            setNormalSuccess('Account updated successfully.');
            await refetchNormalUser();
        } catch (err: any) {
            setNormalErrors({
                form:
                    err?.response?.data?.message ||
                    err?.response?.data?.error ||
                    err?.message ||
                    'Failed to update account',
            });
        } finally {
            setNormalSaving(false);
        }
    };

    const handleSave = async () => {
        if (!currentProfile?.id) return;

        setSaving(true);
        setError(null);

        try {
            const payload: any = {
                official_name: form.official_name?.trim(),
                stage_name: form.stage_name?.trim() || undefined,
                short_bio: form.short_bio?.trim() || undefined,
                phone: form.phone?.trim() ? normalizePhone(form.phone) : undefined,
            };

            if (isCompanyProfile) {
                payload.company_name = form.company_name?.trim() || undefined;
                payload.company_website = form.company_website?.trim() || undefined;
            }

            if (form.username && form.username !== currentProfile?.username) {
                payload.username = form.username.trim();
            }

            if (form.email && form.email !== currentProfile?.email) {
                payload.email = form.email.trim();
            }

            const response = await updateProfile(currentProfile.id, payload);

            await queryClient.invalidateQueries({ queryKey: ['accountProfile', 'me'] });
            await queryClient.invalidateQueries({ queryKey: ['currentUserProfile'] });
            await queryClient.invalidateQueries({ queryKey: ['profileCompleteness'] });

            if (onProfileUpdate) onProfileUpdate(response.data || payload);

            setSaving(false);
            onClose();
        } catch (err: any) {
            setSaving(false);
            setError(err?.response?.data?.message || err?.message || 'Failed to update profile');
            console.error('Profile update error:', err);
        }
    };

    if (!isOpen) return null;

    if (isNormalUser) {
        return (
            <Modal isOpen={isOpen} onClose={onClose} title="Account Settings" size="xl">
                <div className="space-y-6">
                    <div className="relative overflow-hidden rounded-2xl  p-5">
                        <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[#f71849]/10 blur-2xl" />
                        <div className="absolute -bottom-12 left-10 h-32 w-32 rounded-full bg-[#f98d21]/10 blur-2xl" />

                        <div className="relative flex items-start gap-4">
                            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#f71849] text-white shadow-lg shadow-[#f71849]/25">
                                <UserCircle className="h-8 w-8" />
                            </div>

                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h3 className="text-xl font-bold text-[#3B424E]">
                                        {normalForm.firstName || normalForm.lastName
                                            ? `${normalForm.firstName} ${normalForm.lastName}`.trim()
                                            : 'Normal User'}
                                    </h3>

                                    <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#f71849] ring-1 ring-[#f71849]/20">
                                        <ShieldCheck className="h-3.5 w-3.5" />
                                        {normalForm.role}
                                    </span>
                                </div>

                                <div className="mt-2 flex flex-wrap gap-3 text-sm text-gray-600">
                                    {normalForm.email ? (
                                        <span className="inline-flex items-center gap-1.5">
                                            <Mail className="h-4 w-4 text-gray-400" />
                                            {normalForm.email}
                                        </span>
                                    ) : null}

                                    {normalForm.phone ? (
                                        <span className="inline-flex items-center gap-1.5">
                                            <Phone className="h-4 w-4 text-gray-400" />
                                            {normalForm.phone}
                                        </span>
                                    ) : null}
                                </div>
                            </div>
                        </div>
                    </div>

                    {normalUserLoading ? (
                        <div className="flex items-center justify-center rounded-2xl border border-gray-100 bg-gray-50 py-8 text-gray-500">
                            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                            Loading account information...
                        </div>
                    ) : (
                        <div className="grid gap-4 sm:grid-cols-2">
                            <BaseInput
                                label="First name"
                                name="firstName"
                                value={normalForm.firstName}
                                onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                                    handleNormalChange('firstName', event.target.value)
                                }
                                placeholder="First name"
                                error={normalErrors.firstName}
                            />

                            <BaseInput
                                label="Last name"
                                name="lastName"
                                value={normalForm.lastName}
                                onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                                    handleNormalChange('lastName', event.target.value)
                                }
                                placeholder="Last name"
                                error={normalErrors.lastName}
                            />

                            <BaseInput
                                label="Email"
                                name="email"
                                type="email"
                                value={normalForm.email}
                                onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                                    handleNormalChange('email', event.target.value)
                                }
                                placeholder="you@example.com"
                                error={normalErrors.email}
                            />

                            <BaseInput
                                label="Phone number"
                                name="phone"
                                value={normalForm.phone}
                                onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                                    handleNormalChange('phone', event.target.value)
                                }
                                placeholder="+250788123456"
                                error={normalErrors.phone}
                            />

                            <div className="sm:col-span-2">
                                <BaseInput
                                    label="Role"
                                    name="role"
                                    value={normalForm.role}
                                    onChange={() => { }}
                                    placeholder="USER"
                                    disabled
                                />
                            </div>
                        </div>
                    )}

                    {normalErrors.form ? (
                        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                            {normalErrors.form}
                        </div>
                    ) : null}

                    {normalSuccess ? (
                        <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-700">
                            <CheckCircle2 className="h-4 w-4" />
                            {normalSuccess}
                        </div>
                    ) : null}

                    <div className="flex justify-end gap-3 border-t border-gray-200 pt-4">
                        <button
                            onClick={onClose}
                            className="flex items-center gap-2 rounded-xl border border-gray-300 px-5 py-2.5 font-semibold text-gray-700 transition-all hover:border-gray-400 hover:bg-gray-50"
                            disabled={normalSaving}
                        >
                            <X className="h-4 w-4" />
                            Cancel
                        </button>

                        <button
                            onClick={handleSaveNormalUser}
                            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#d81440] to-[#f71849] px-5 py-2.5 font-semibold text-white transition-all hover:scale-[1.02] hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:scale-100"
                            disabled={normalSaving || normalUserLoading}
                        >
                            {normalSaving ? (
                                <>
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                    Saving...
                                </>
                            ) : (
                                <>
                                    <Save className="h-4 w-4" />
                                    Save Changes
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </Modal>
        );
    }

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Account Settings" size="xl">
            <div className="space-y-6 p-1">
                {/* <div className="relative overflow-hidden rounded-2xl border border-[#f71849]/15 bg-gradient-to-br from-[#fff5f7] via-white to-[#fff9f1] p-5">
                    <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[#f71849]/10 blur-2xl" />
                    <div className="absolute -bottom-12 left-10 h-32 w-32 rounded-full bg-[#f98d21]/10 blur-2xl" />

                    <div className="relative flex items-start justify-between gap-4">
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-xl font-bold text-[#3B424E]">
                                    {form.official_name || form.stage_name || 'Your profile'}
                                </h3>

                                <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#f71849] ring-1 ring-[#f71849]/20">
                                    {formatUserType(effectiveUserType)}
                                </span>
                            </div>

                            <div className="mt-2 flex flex-wrap gap-3 text-sm text-gray-600">
                                {form.email ? (
                                    <span className="inline-flex items-center gap-1.5">
                                        <Mail className="h-4 w-4 text-gray-400" />
                                        {form.email}
                                    </span>
                                ) : null}

                                {form.phone ? (
                                    <span className="inline-flex items-center gap-1.5">
                                        <Phone className="h-4 w-4 text-gray-400" />
                                        {form.phone}
                                    </span>
                                ) : null}
                            </div>
                        </div>

                        {isFetchingProfile ? (
                            <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-gray-500 shadow-sm">
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                Syncing
                            </span>
                        ) : null}
                    </div>
                </div> */}

                <div className="grid gap-4 sm:grid-cols-2">
                    <BaseInput
                        label="Username"
                        name="username"
                        value={form.username}
                        onChange={handleChange}
                        placeholder="username"
                        error={errors.username}
                    />

                    <BaseInput
                        label="Email"
                        name="email"
                        type="email"
                        value={form.email}
                        onChange={handleChange}
                        placeholder="you@example.com"
                    />

                    <BaseInput
                        label="Official name"
                        name="official_name"
                        value={form.official_name}
                        onChange={handleChange}
                        placeholder="Official name"
                        error={errors.official_name}
                    />

                    {effectiveUserType !== 'CLIENT' ? (
                        <BaseInput
                            label="Stage name"
                            name="stage_name"
                            value={form.stage_name}
                            onChange={handleChange}
                            placeholder="Stage name"
                        />
                    ) : null}

                    <BaseInput
                        label="Phone number"
                        name="phone"
                        value={form.phone}
                        onChange={handleChange}
                        placeholder="+250788123456"
                        error={errors.phone}
                    />

                    {isCompanyProfile ? (
                        <>
                            <BaseInput
                                label="Company name"
                                name="company_name"
                                value={form.company_name}
                                onChange={handleChange}
                                placeholder="Company name"
                            />

                            <BaseInput
                                label="Company website"
                                name="company_website"
                                value={form.company_website}
                                onChange={handleChange}
                                placeholder="https://example.com"
                            />
                        </>
                    ) : null}

                    <div className="sm:col-span-2">
                        <BaseTextArea
                            label="Short bio"
                            name="short_bio"
                            value={form.short_bio}
                            onChange={handleChange}
                            placeholder="Tell people about you"
                            rows={4}
                        />
                    </div>
                </div>

                {Object.values(validatingFields).some(Boolean) ? (
                    <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-600">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Checking profile information...
                    </div>
                ) : null}

                {error ? (
                    <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                        {error}
                    </div>
                ) : null}

                <div className="flex flex-col-reverse gap-3 border-t border-gray-200 pt-4 sm:flex-row sm:justify-end">
                    <button
                        onClick={onClose}
                        className="flex items-center justify-center gap-2 rounded-xl border border-gray-300 px-5 py-2.5 font-semibold text-gray-700 transition-all hover:border-gray-400 hover:bg-gray-50"
                        disabled={saving}
                    >
                        <X className="h-4 w-4" />
                        Cancel
                    </button>

                    <button
                        onClick={handleSave}
                        className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#d81440] to-[#f71849] px-5 py-2.5 font-semibold text-white transition-all hover:scale-[1.02] hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:scale-100"
                        disabled={!isFormValid || !hasChanges || saving || isFetchingProfile}
                    >
                        {saving ? (
                            <>
                                <Loader2 className="h-4 w-4 animate-spin" />
                                Saving...
                            </>
                        ) : (
                            <>
                                <Save className="h-4 w-4" />
                                Save Changes
                            </>
                        )}
                    </button>
                </div>
            </div>
        </Modal>
    );
};

export default AccountModal;
