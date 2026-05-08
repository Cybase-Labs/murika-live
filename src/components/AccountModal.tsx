import React, { useState, useEffect } from 'react';
import Modal from './ui/Modal';
import { useTranslations } from 'next-intl';
import { BaseInput, BaseTextArea, PhoneInputWithCountry } from './ProfileSteps/FormComponents';
import { getProfessionalTitles, getProfileCategories } from '@/services/profile';
import { validateUsername, validatePhone, normalizePhone, isValidPhone } from '@/services/profile';
import { useDebounce } from '@/hooks/useDebounce';
import { updateProfile } from '@/services/profile';
import { getAuthUserById, updateAuthUserById } from '@/services/auth';
import {
    Save,
    X,
    Loader2,
    CheckCircle2,
    UserCircle,
    Mail,
    Phone,
    ShieldCheck,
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
        (
            responseData.data.email ||
            responseData.data.firstName ||
            responseData.data.lastName ||
            responseData.data.phone ||
            responseData.data.id
        )
    ) {
        return responseData.data;
    }

    return responseData?.data || responseData || {};
};

const cleanPhone = (value: string) => {
    return value.replace(/[\s\-()]/g, '').trim();
};

const normalizePhoneForApi = (value: string) => {
    let cleaned = cleanPhone(value);

    if (cleaned.startsWith('00')) {
        cleaned = `+${cleaned.slice(2)}`;
    }

    if (/^07\d{8}$/.test(cleaned)) {
        return `+250${cleaned.slice(1)}`;
    }

    if (/^7\d{8}$/.test(cleaned)) {
        return `+250${cleaned}`;
    }

    if (/^2507\d{8}$/.test(cleaned)) {
        return `+${cleaned}`;
    }

    if (/^\+2507\d{8}$/.test(cleaned)) {
        return cleaned;
    }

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
        role: ((localStorage.getItem('userRole') || 'USER') as 'ADMIN' | 'USER' | 'MODERATOR'),
    };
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
        title: '',
        short_bio: '',
        phone: '',
        location: '',
        company_name: '',
        company_website: '',
        category: '',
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

    const [tab, setTab] = useState('basic');
    const [titleOptions, setTitleOptions] = useState<{ id: string; title_name: string }[]>([]);
    const [categoryOptions, setCategoryOptions] = useState<import('@/services/profile').ProfileCategory[]>([]);
    const [titleSearch, setTitleSearch] = useState('');
    const [categorySearch, setCategorySearch] = useState('');
    const [isLoadingTitles, setIsLoadingTitles] = useState(false);
    const [isLoadingCategories, setIsLoadingCategories] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [touched, setTouched] = useState<Record<string, boolean>>({});
    const [validatingFields, setValidatingFields] = useState<Record<string, boolean>>({});
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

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

        if (!isNormalUser && profile) {
            setForm({
                username: profile.username || '',
                email: profile.email || '',
                official_name: profile.official_name || '',
                stage_name: profile.stage_name || '',
                title: Array.isArray(profile.title) ? profile.title[0] || '' : profile.title || '',
                short_bio: profile.short_bio || '',
                phone: profile.phone || '',
                location: profile.location || '',
                company_name: profile.company_name || '',
                company_website: profile.company_website || '',
                category: profile.category || '',
            });
        }
    }, [isOpen, isNormalUser, normalUser, profile]);

    useEffect(() => {
        if (userType === 'CREATIVE_ARTIST' || userType === 'CREATIVE_HUB') {
            setIsLoadingTitles(true);
            getProfessionalTitles(titleSearch, true)
                .then((res) => {
                    setTitleOptions(res.data || []);
                })
                .finally(() => setIsLoadingTitles(false));
        }
    }, [userType, titleSearch]);

    useEffect(() => {
        if (userType === 'CREATIVE_SUPPORTER_COMPANY' || userType === 'CLIENT') {
            setIsLoadingCategories(true);

            if (profile?.id) {
                getProfileCategories(profile.id)
                    .then((res) => {
                        setCategoryOptions(Array.isArray(res.data) ? res.data : []);
                    })
                    .finally(() => setIsLoadingCategories(false));
            } else {
                setIsLoadingCategories(false);
            }
        }
    }, [userType, profile?.id, categorySearch]);

    const debouncedUsername = useDebounce(form.username, 800);
    const debouncedPhone = useDebounce(form.phone, 800);

    const validateFieldSync = (field: string, value: string): string | undefined => {
        switch (field) {
            case 'username':
                if (!value.trim()) return 'Username is required';
                if (value.length < 3) return 'Username must be at least 3 characters';
                if (!/^[a-zA-Z0-9._-]+$/.test(value)) {
                    return 'Username can only contain letters, numbers, dots, hyphens, and underscores';
                }
                return undefined;

            case 'phone':
                if (!value.trim()) return undefined;
                const cleanedPhone = value.replace(/\s|-|\(|\)/g, '');
                if (!isValidPhone(cleanedPhone)) return 'Please enter a valid phone number';
                return undefined;

            case 'title':
                if ((userType === 'CREATIVE_ARTIST' || userType === 'CREATIVE_HUB') && !value.trim()) {
                    return 'Professional title is required';
                }
                return undefined;

            default:
                return undefined;
        }
    };

    const validateNormalForm = () => {
        const nextErrors: Record<string, string> = {};

        if (!normalForm.firstName.trim()) {
            nextErrors.firstName = 'First name is required';
        }

        if (!normalForm.lastName.trim()) {
            nextErrors.lastName = 'Last name is required';
        }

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
        setNormalForm((prev) => ({ ...prev, [field]: value }));
        setNormalSuccess(null);

        if (normalErrors[field]) {
            setNormalErrors((prev) => ({ ...prev, [field]: '' }));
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
            const payload = {
                email: normalForm.email.trim(),
                phone: normalizePhoneForApi(normalForm.phone),
                firstName: normalForm.firstName.trim(),
                lastName: normalForm.lastName.trim(),
                role: normalForm.role || 'USER',
            };

            const response = await updateAuthUserById(userId, payload);

            localStorage.setItem('userEmail', payload.email);
            sessionStorage.setItem('userEmail', payload.email);

            localStorage.setItem('signupFirstName', payload.firstName);
            sessionStorage.setItem('signupFirstName', payload.firstName);

            localStorage.setItem('signupLastName', payload.lastName);
            sessionStorage.setItem('signupLastName', payload.lastName);

            localStorage.setItem('signupName', `${payload.firstName} ${payload.lastName}`.trim());
            sessionStorage.setItem('signupName', `${payload.firstName} ${payload.lastName}`.trim());

            localStorage.setItem('signupPhone', payload.phone);
            sessionStorage.setItem('signupPhone', payload.phone);

            await queryClient.invalidateQueries({ queryKey: ['authUser', userId] });

            if (onProfileUpdate) {
                onProfileUpdate(response?.data || payload);
            }

            setNormalForm(payload);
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

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;

        setForm((prev) => ({ ...prev, [name]: value }));
        setTouched((prev) => ({ ...prev, [name]: true }));

        const fieldError = validateFieldSync(name, value);
        setErrors((prev) => ({ ...prev, [name]: fieldError || '' }));
    };

    useEffect(() => {
        const username = debouncedUsername?.trim().toLowerCase();

        if (!username || username === profile?.username || errors.username) return;

        let isCancelled = false;

        setValidatingFields((prev) => ({ ...prev, username: true }));

        validateUsername(username)
            .then((response) => {
                if (isCancelled) return;

                if (response.data?.available === false) {
                    setErrors((prev) => ({ ...prev, username: 'Username is already taken' }));
                }
            })
            .catch(() => { })
            .finally(() => {
                if (!isCancelled) {
                    setValidatingFields((prev) => ({ ...prev, username: false }));
                }
            });

        return () => {
            isCancelled = true;
        };
    }, [debouncedUsername, profile?.username, errors.username]);

    useEffect(() => {
        const phone = debouncedPhone?.trim();

        if (!phone || errors.phone) return;

        const cleanedPhone = phone.replace(/\s|-|\(|\)/g, '');

        if (!isValidPhone(cleanedPhone) || normalizePhone(cleanedPhone) === normalizePhone(profile?.phone ?? '')) {
            return;
        }

        let isCancelled = false;

        setValidatingFields((prev) => ({ ...prev, phone: true }));

        validatePhone(cleanedPhone)
            .then((response) => {
                if (isCancelled) return;

                if (response.data?.available === false) {
                    setErrors((prev) => ({ ...prev, phone: 'This phone number is already registered' }));
                }
            })
            .catch(() => { })
            .finally(() => {
                if (!isCancelled) {
                    setValidatingFields((prev) => ({ ...prev, phone: false }));
                }
            });

        return () => {
            isCancelled = true;
        };
    }, [debouncedPhone, profile?.phone, errors.phone]);

    const hasChanges = React.useMemo(() => {
        if (!profile) return false;

        const normalize = (value: any): string => {
            if (value === null || value === undefined) return '';

            if (Array.isArray(value)) {
                return value.filter(Boolean).join(',').trim();
            }

            return String(value).trim();
        };

        const fields: (keyof typeof form)[] = [
            'username',
            'email',
            'official_name',
            'stage_name',
            'title',
            'short_bio',
            'phone',
            'location',
            'company_name',
            'company_website',
            'category',
        ];

        return fields.some((field) => normalize(form[field]) !== normalize(profile[field]));
    }, [form, profile]);

    const requiredFields = ['username', 'official_name'];

    if (userType === 'CREATIVE_ARTIST' || userType === 'CREATIVE_HUB') {
        requiredFields.push('title');
    }

    if (userType === 'CLIENT' || userType === 'CREATIVE_SUPPORTER_COMPANY') {
        requiredFields.push('company_name', 'company_website');
    }

    const isFormValid =
        (requiredFields as (keyof typeof form)[]).every(
            (field) => form[field]?.toString().trim() && !errors[field]
        ) && Object.values(validatingFields).every((v) => !v);

    const handleSave = async () => {
        setSaving(true);
        setError(null);

        try {
            const payload: any = {
                official_name: form.official_name?.trim(),
                stage_name: form.stage_name?.trim() || undefined,
                short_bio: form.short_bio?.trim() || undefined,
                phone: form.phone?.trim() ? normalizePhone(form.phone) : undefined,
                location: form.location?.trim() || undefined,
            };

            if ((userType === 'CREATIVE_ARTIST' || userType === 'CREATIVE_HUB') && form.title) {
                payload.title = Array.isArray(form.title) ? form.title : [form.title];
            }

            if (
                userType === 'CLIENT' ||
                profile?.user_type === 'CLIENT' ||
                userType === 'CREATIVE_SUPPORTER_COMPANY' ||
                profile?.user_type === 'CREATIVE_SUPPORTER_COMPANY'
            ) {
                payload.company_name = form.company_name?.trim();
                payload.company_website = form.company_website?.trim();
            }

            if (form.username && form.username !== profile?.username) {
                payload.username = form.username.trim();
            }

            if (form.email && form.email !== profile?.email) {
                payload.email = form.email.trim();
            }

            const response = await updateProfile(profile.id, payload);

            await queryClient.invalidateQueries({ queryKey: ['currentUserProfile'] });
            await queryClient.invalidateQueries({ queryKey: ['profileCompleteness'] });

            if (onProfileUpdate) {
                onProfileUpdate(response.data || payload);
            }

            setSaving(false);
            onClose();
        } catch (err: any) {
            setSaving(false);
            const errorMessage = err?.response?.data?.message || err?.message || 'Failed to update profile';
            setError(errorMessage);
            console.error('Profile update error:', err);
        }
    };

    if (!isOpen) return null;

    if (isNormalUser) {
        return (
            <Modal isOpen={isOpen} onClose={onClose} title="Account Settings" size="xl">
                <div className="space-y-6">
                    <div className="relative overflow-hidden rounded-2xl border border-[#f71849]/15 bg-gradient-to-br from-[#fff5f7] via-white to-[#fff9f1] p-5">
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

                                <p className="mt-1 text-sm text-gray-600">
                                    Manage your account details, contact information, and browsing identity.
                                </p>

                                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                                    <div className="flex items-center gap-2 rounded-xl bg-white/80 px-3 py-2 text-sm text-gray-700 ring-1 ring-gray-100">
                                        <Mail className="h-4 w-4 text-[#f71849]" />
                                        <span className="truncate">{normalForm.email || 'No email added'}</span>
                                    </div>

                                    <div className="flex items-center gap-2 rounded-xl bg-white/80 px-3 py-2 text-sm text-gray-700 ring-1 ring-gray-100">
                                        <Phone className="h-4 w-4 text-[#f98d21]" />
                                        <span className="truncate">{normalForm.phone || 'No phone added'}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {normalUserLoading ? (
                        <div className="flex items-center justify-center rounded-2xl border border-gray-100 bg-gray-50 py-12">
                            <Loader2 className="h-6 w-6 animate-spin text-[#f71849]" />
                        </div>
                    ) : (
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <BaseInput
                                    label="First Name *"
                                    name="firstName"
                                    value={normalForm.firstName}
                                    onChange={(e: any) => handleNormalChange('firstName', e.target.value)}
                                    placeholder="Enter your first name"
                                />
                                {normalErrors.firstName && (
                                    <p className="mt-1 text-xs text-red-600">{normalErrors.firstName}</p>
                                )}
                            </div>

                            <div>
                                <BaseInput
                                    label="Last Name *"
                                    name="lastName"
                                    value={normalForm.lastName}
                                    onChange={(e: any) => handleNormalChange('lastName', e.target.value)}
                                    placeholder="Enter your last name"
                                />
                                {normalErrors.lastName && (
                                    <p className="mt-1 text-xs text-red-600">{normalErrors.lastName}</p>
                                )}
                            </div>

                            <div className="sm:col-span-2">
                                <BaseInput
                                    label="Email Address *"
                                    name="email"
                                    type="email"
                                    value={normalForm.email}
                                    onChange={(e: any) => handleNormalChange('email', e.target.value)}
                                    placeholder="user@example.com"
                                />
                                {normalErrors.email && (
                                    <p className="mt-1 text-xs text-red-600">{normalErrors.email}</p>
                                )}
                            </div>

                            <div className="sm:col-span-2">
                                <BaseInput
                                    label="Phone Number *"
                                    name="phone"
                                    value={normalForm.phone}
                                    onChange={(e: any) => handleNormalChange('phone', e.target.value)}
                                    onBlur={() => {
                                        if (normalForm.phone.trim()) {
                                            handleNormalChange('phone', normalizePhoneForApi(normalForm.phone));
                                        }
                                    }}
                                    placeholder="Phone number e.g. +250788123456 or 0788123456"
                                />
                                {normalErrors.phone && (
                                    <p className="mt-1 text-xs text-red-600">{normalErrors.phone}</p>
                                )}
                            </div>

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

                    {normalErrors.form && (
                        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                            {normalErrors.form}
                        </div>
                    )}

                    {normalSuccess && (
                        <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-700">
                            <CheckCircle2 className="h-4 w-4" />
                            {normalSuccess}
                        </div>
                    )}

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

    const tabs = [
        { key: 'basic', label: 'Basic Info' },
        { key: 'professional', label: 'Professional Info' },
        { key: 'contact', label: 'Contact Info' },
    ];

    if (userType === 'CLIENT' || userType === 'CREATIVE_SUPPORTER_COMPANY') {
        tabs.push({ key: 'company', label: 'Company Info' });
    }

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={t('updateAccountInfo')} size="xl">
            <div className="p-2">
                <div className="mb-6 flex gap-2 border-b border-gray-200">
                    {tabs.map((tabObj) => (
                        <button
                            key={tabObj.key}
                            className={`border-b-2 px-4 py-2.5 font-semibold transition-all ${tab === tabObj.key
                                ? 'border-[#d81440] text-[#d81440]'
                                : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'
                                }`}
                            onClick={() => setTab(tabObj.key)}
                        >
                            {tabObj.label}
                        </button>
                    ))}
                </div>

                {tab === 'basic' && (
                    <div className="space-y-4">
                        <BaseInput
                            label="Username *"
                            name="username"
                            value={form.username}
                            onChange={handleChange}
                            onBlur={() => setTouched((prev) => ({ ...prev, username: true }))}
                            placeholder="Enter your username"
                            error={errors.username}
                            touched={touched.username}
                            isValidating={validatingFields.username}
                        />

                        <BaseInput
                            label="Email Address *"
                            name="email"
                            type="email"
                            value={form.email}
                            onChange={handleChange}
                            placeholder="Enter your email"
                            disabled
                        />

                        <BaseInput
                            label="Full Name *"
                            name="official_name"
                            value={form.official_name}
                            onChange={handleChange}
                            placeholder="Enter your full name"
                        />
                    </div>
                )}

                {tab === 'professional' && (
                    <div className="space-y-4">
                        <BaseInput
                            label="Stage Name / Professional Name"
                            name="stage_name"
                            value={form.stage_name}
                            onChange={handleChange}
                            placeholder="How you want to be known professionally"
                        />

                        <BaseTextArea
                            label="Professional Bio"
                            name="short_bio"
                            value={form.short_bio}
                            onChange={handleChange}
                            placeholder="Tell us about yourself and your creative work"
                        />
                    </div>
                )}

                {tab === 'contact' && (
                    <div className="space-y-4">
                        <PhoneInputWithCountry
                            label="Phone Number"
                            value={form.phone}
                            onChange={(value) => {
                                setForm((prev) => ({ ...prev, phone: value }));
                                setTouched((prev) => ({ ...prev, phone: true }));
                                const fieldError = validateFieldSync('phone', value);
                                setErrors((prev) => ({ ...prev, phone: fieldError || '' }));
                            }}
                            onBlur={() => setTouched((prev) => ({ ...prev, phone: true }))}
                            placeholder="Phone number"
                            error={errors.phone}
                            touched={touched.phone}
                            isValidating={validatingFields.phone}
                        />

                        <BaseInput
                            label="Location"
                            name="location"
                            value={form.location}
                            onChange={handleChange}
                            placeholder="Location"
                        />
                    </div>
                )}

                {tab === 'company' && (
                    <div className="space-y-4">
                        <BaseInput
                            label="Company Name *"
                            name="company_name"
                            value={form.company_name}
                            onChange={handleChange}
                            placeholder="Enter your company name"
                        />

                        <BaseInput
                            label="Company Website *"
                            name="company_website"
                            value={form.company_website}
                            onChange={handleChange}
                            placeholder="https://example.com/company-website"
                        />
                    </div>
                )}

                {error && (
                    <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                        <svg className="mt-0.5 h-5 w-5 flex-shrink-0 text-red-600" fill="currentColor" viewBox="0 0 20 20">
                            <path
                                fillRule="evenodd"
                                d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                                clipRule="evenodd"
                            />
                        </svg>
                        <span className="flex-1">{error}</span>
                    </div>
                )}
            </div>

            <div className="mt-6 flex justify-end gap-3 border-t border-gray-200 pt-4">
                <button
                    onClick={onClose}
                    className="flex items-center gap-2 rounded-lg border border-gray-300 px-5 py-2.5 font-semibold text-gray-700 transition-all hover:border-gray-400 hover:bg-gray-50"
                    disabled={saving}
                >
                    <X className="h-4 w-4" />
                    Cancel
                </button>

                <button
                    onClick={handleSave}
                    className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#d81440] to-[#f71849] px-5 py-2.5 font-semibold text-white transition-all hover:scale-[1.02] hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:scale-100"
                    disabled={saving}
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
        </Modal>
    );
};

export default AccountModal;