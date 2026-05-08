'use client';

import { useState, useEffect, useRef, useCallback, useImperativeHandle, forwardRef } from 'react';
import { useTranslations } from 'next-intl';
import { useQueryClient } from '@tanstack/react-query';
import { useClickOutside } from '@/hooks/useClickOutside';
import {
    getCategories,
    getProfileCategories,
    assignCategoriesBulk,
    removeCategoryFromProfile,
    ProfessionalCategory,
    ProfileCategory,
} from '@/services/profile';
import { TitleCategory } from '@/components/ProfileSteps/CreativeArtistPersonalInfo';

interface CategoriesStepProps {
    profileId: string | null;
    onPrevious?: () => void;
    onNext?: () => void;
    hideHeader?: boolean;
    onCategoryCountChange?: (count: number) => void;
    categoriesFromTitles?: TitleCategory[];
    existingProfileCategories?: ProfessionalCategory[];
}

export interface CategoriesStepRef {
    saveCategories: () => Promise<void>;
}

const CategoriesStep = forwardRef<CategoriesStepRef, CategoriesStepProps>(({ profileId, onNext, hideHeader = false, onCategoryCountChange, categoriesFromTitles, existingProfileCategories }, ref) => {
    const t = useTranslations('categories');
    const queryClient = useQueryClient();
    const dropdownRef = useRef<HTMLDivElement>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);

    const [searchQuery, setSearchQuery] = useState('');
    const [suggestedCategories, setSuggestedCategories] = useState<ProfessionalCategory[]>([]);
    const [existingCategories, setExistingCategories] = useState<ProfileCategory[]>([]);
    const [selectedCategories, setSelectedCategories] = useState<Set<string>>(new Set());
    const [selectedCategoryData, setSelectedCategoryData] = useState<Map<string, ProfessionalCategory>>(new Map());
    const [pendingSelections, setPendingSelections] = useState<Set<string>>(new Set());
    const [savedCategoryIds, setSavedCategoryIds] = useState<Set<string>>(new Set());

    // UI State
    const [isSaving, setIsSaving] = useState(false);
    const [isLoadingProfile, setIsLoadingProfile] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [isLoadingCategories, setIsLoadingCategories] = useState(false);

    // Close dropdown when clicking outside
    useClickOutside(dropdownRef, () => {
        setShowSuggestions(false);
    });

    // Load existing profile categories (merges with any title-derived categories)
    const loadExistingCategories = useCallback(async () => {
        if (!profileId) return;
        try {
            setIsLoadingProfile(true);
            const response = await getProfileCategories(profileId);
            setExistingCategories(Array.isArray(response.data) ? response.data : []);

            // Build sets from API data
            const apiSelected = new Set<string>();
            const apiCategoryDataMap = new Map<string, ProfessionalCategory>();

            if (response.data && Array.isArray(response.data)) {
                response.data.forEach((pc) => {
                    const categoryId = pc.professional_category_id || pc.id;
                    if (categoryId) {
                        apiSelected.add(categoryId);
                        if (pc.category) {
                            apiCategoryDataMap.set(categoryId, pc.category);
                        } else if (pc.category_name) {
                            apiCategoryDataMap.set(categoryId, {
                                id: categoryId,
                                category_name: pc.category_name,
                                category_slug: pc.category_slug || '',
                                description: pc.description,
                                display_order: pc.display_order || 0,
                                is_active: pc.is_active ?? true,
                                created_at: pc.created_at || '',
                                updated_at: pc.updated_at || '',
                            });
                        }
                    }
                });
            }

            if (Array.isArray(existingProfileCategories)) {
                existingProfileCategories.forEach((category) => {
                    if (category?.id) {
                        apiSelected.add(category.id);
                        if (!apiCategoryDataMap.has(category.id)) {
                            apiCategoryDataMap.set(category.id, category);
                        }
                    }
                });
            }

            setSavedCategoryIds(new Set(apiSelected));

            // Merge: start with API categories, then add any title-derived categories
            setSelectedCategories(prev => {
                const merged = new Set(apiSelected);
                // Preserve any categories from titles that aren't on the API yet
                if (categoriesFromTitles) {
                    categoriesFromTitles.forEach(({ categoryId }) => merged.add(categoryId));
                }
                return merged;
            });

            setSelectedCategoryData(prev => {
                const merged = new Map(apiCategoryDataMap);
                // Preserve title-derived category data
                if (categoriesFromTitles) {
                    categoriesFromTitles.forEach(({ categoryId, category }) => {
                        if (!merged.has(categoryId)) {
                            merged.set(categoryId, category);
                        }
                    });
                }
                return merged;
            });

            // Only keep pending for categories not already on the profile
            setPendingSelections(prev => {
                const newPending = new Set<string>();
                if (categoriesFromTitles) {
                    categoriesFromTitles.forEach(({ categoryId }) => {
                        if (!apiSelected.has(categoryId)) {
                            newPending.add(categoryId);
                        }
                    });
                }
                // Also keep any manually added pending that aren't on the API
                prev.forEach(id => {
                    if (!apiSelected.has(id)) {
                        newPending.add(id);
                    }
                });
                return newPending;
            });
        } catch (error: any) { setError(error.response?.data?.message || 'Failed to load categories');
        } finally {
            setIsLoadingProfile(false);
        }
    }, [profileId, categoriesFromTitles, existingProfileCategories]);

    // Initial load of profile categories
    useEffect(() => {
        if (profileId) {
            loadExistingCategories();
        }
    }, [profileId, loadExistingCategories]);

    // Notify parent about category count changes
    useEffect(() => {
        if (onCategoryCountChange) {
            onCategoryCountChange(selectedCategories.size);
        }
    }, [selectedCategories.size, onCategoryCountChange]);

    const fetchCategories = useCallback(async (search: string) => {
        setIsLoadingCategories(true);
        try {
            const response = await getCategories(search || undefined);
            const newCategories = response.data || [];
            setSuggestedCategories(newCategories);
        } catch (error) {
            console.error('Error fetching categories:', error);
        } finally {
            setIsLoadingCategories(false);
        }
    }, []);

    // Load initial categories or searching
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            fetchCategories(searchQuery);
        }, 500); // Debounce

        return () => clearTimeout(timeoutId);
    }, [searchQuery, fetchCategories]);

    const getCategoryById = (categoryId: string): ProfessionalCategory | undefined => {
        if (selectedCategoryData.has(categoryId)) {
            return selectedCategoryData.get(categoryId);
        }
        let category = suggestedCategories.find((c) => c.id === categoryId);

        if (!category && existingCategories.length > 0) {
            const profileCat = existingCategories.find((pc) => {
                const pcId = pc.professional_category_id || pc.id;
                return pcId === categoryId;
            });
            if (profileCat) {
                if (profileCat.category) {
                    category = profileCat.category;
                } else if (profileCat.category_name) {
                    category = {
                        id: profileCat.id,
                        category_name: profileCat.category_name,
                        category_slug: profileCat.category_slug || '',
                        description: profileCat.description,
                        display_order: profileCat.display_order || 0,
                        is_active: profileCat.is_active ?? true,
                        created_at: profileCat.created_at || '',
                        updated_at: profileCat.updated_at || '',
                    };
                }
            }
        }
        return category;
    };

    const handleCategorySelect = (category: ProfessionalCategory) => {
        if (selectedCategories.has(category.id)) return;

        setPendingSelections((prev) => {
            const newSet = new Set(prev);
            newSet.add(category.id);
            return newSet;
        });

        setSelectedCategories((prev) => {
            const newSet = new Set(prev);
            newSet.add(category.id);
            return newSet;
        });

        setSelectedCategoryData((prev) => {
            const newMap = new Map(prev);
            newMap.set(category.id, category);
            return newMap;
        });

        setSearchQuery('');
        // Keep suggestions open
        setShowSuggestions(true);
    };

    const handleRemoveCategory = async (categoryId: string) => {
        if (!profileId) return;

        const existingCategory = existingCategories.find((pc) => {
            const pcCategoryId = pc.professional_category_id || pc.id;
            return pcCategoryId === categoryId;
        });

        // Optimistically update UI
        setSelectedCategories((prev) => {
            const newSet = new Set(prev);
            newSet.delete(categoryId);
            return newSet;
        });

        setSelectedCategoryData((prev) => {
            const newMap = new Map(prev);
            newMap.delete(categoryId);
            return newMap;
        });

        setPendingSelections((prev) => {
            const newSet = new Set(prev);
            newSet.delete(categoryId);
            return newSet;
        });

        if (savedCategoryIds.has(categoryId)) {
            try {
                await removeCategoryFromProfile(profileId, categoryId);
                setExistingCategories((prev) => prev.filter(pc => (pc.professional_category_id || pc.id) !== categoryId));
                setSavedCategoryIds((prev) => {
                    const next = new Set(prev);
                    next.delete(categoryId);
                    return next;
                });

                if (profileId) {
                    queryClient.invalidateQueries({ queryKey: ['profileCategories', profileId] });
                }
            } catch (error: any) {
                console.error('Error removing category:', error);

                // Revert
                setSelectedCategories((prev) => {
                    const newSet = new Set(prev);
                    newSet.add(categoryId);
                    return newSet;
                });

                setSelectedCategoryData((prev) => {
                    const newMap = new Map(prev);
                    const existingCat = existingCategories.find((pc) => (pc.professional_category_id || pc.id) === categoryId);
                    if (existingCat && existingCat.category) {
                        newMap.set(categoryId, existingCat.category);
                    }
                    return newMap;
                });
                setSavedCategoryIds((prev) => {
                    const next = new Set(prev);
                    next.add(categoryId);
                    return next;
                });

                setError(error.response?.data?.message || 'Failed to remove category');
            }
        }
    };

    const saveCategories = useCallback(async () => {
        if (!profileId) {
            return;
        }
        const selectedCategoryIds = Array.from(selectedCategories);
        if (selectedCategoryIds.length === 0) {
            return;
        }

        setIsSaving(true);
        setError(null);

        try {
            const removedCategoryIds = Array.from(savedCategoryIds).filter(
                (categoryId) => !selectedCategories.has(categoryId)
            );
            if (removedCategoryIds.length > 0) {
                await Promise.all(
                    removedCategoryIds.map((categoryId) =>
                        removeCategoryFromProfile(profileId, categoryId)
                    )
                );
            }
            const categoriesToAssign = selectedCategoryIds.map((categoryId) => ({
                professional_category_id: categoryId,
            }));
            await assignCategoriesBulk(profileId, {
                categories: categoriesToAssign,
            });

            if (profileId) {
                queryClient.invalidateQueries({ queryKey: ['profileCategories', profileId] });
            }

            await loadExistingCategories();
        } catch (error: any) {
            setError(error.response?.data?.message || 'Failed to save categories');
            throw error;
        } finally {
            setIsSaving(false);
        }
    }, [profileId, selectedCategories, savedCategoryIds, loadExistingCategories, queryClient]);

    useImperativeHandle(ref, () => ({
        saveCategories,
    }), [saveCategories]);

    const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter' && suggestedCategories.length > 0) {
            e.preventDefault();
            handleCategorySelect(suggestedCategories[0]);
        }
    };

    const handleFocus = () => {
        setShowSuggestions(true);
        // If data hasn't loaded properly for some reason, trigger load
        if (suggestedCategories.length === 0 && !isLoadingCategories) {
            fetchCategories(searchQuery);
        }
    };

    if (isLoadingProfile) {
        return (
            <div className="w-full max-w-2xl mx-auto space-y-6">
                <div className="text-center py-12">
                    <svg className="w-8 h-8 text-gray-400 animate-spin mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                    <p className="text-gray-500 mt-2 text-sm">{'Loading categories...'}</p>
                </div>
            </div>
        );
    }

    return (
        <div className="w-full space-y-6">
            {!hideHeader && (
                <div>
                    <h2 className="text-2xl font-bold text-black mb-2">
                        {t('title')}
                    </h2>
                    <p className="text-gray-600 text-sm">
                        {t('subtitle')}
                    </p>
                </div>
            )}

            {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                    {error}
                </div>
            )}
            {/* Search Input with Suggestions */}
            <div className="relative" ref={dropdownRef}>
                <input
                    ref={searchInputRef}
                    type="text"
                    placeholder={t('searchPlaceholder') || 'Search categories...'}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={handleSearchKeyDown}
                    onFocus={handleFocus}
                    onClick={() => setShowSuggestions(true)}
                    className="w-full px-4 py-3 border border-gray-200 rounded-full focus:outline-none focus:border-primary focus:ring-2 focus:ring-[#fff0f4] transition-shadow"
                />

                {/* Suggestions Dropdown - always on top, below input */}
                {showSuggestions && (
                    <div className="absolute left-0 right-0 top-full mt-2 bg-white rounded-xl shadow-lg max-h-60 overflow-y-auto z-[9999] border border-gray-200">
                        {suggestedCategories.length > 0 ? (
                            <>
                                {suggestedCategories.map((category) => {
                                    const isSelected = selectedCategories.has(category.id);
                                    return (
                                        <button
                                            key={category.id}
                                            onMouseDown={(e) => {
                                                e.preventDefault();
                                                if (!isSelected) {
                                                    handleCategorySelect(category);
                                                }
                                            }}
                                            type="button"
                                            className={`w-full px-4 py-3 text-left hover:bg-gray-50 transition-colors border-b border-gray-50 last:border-none ${isSelected ? 'opacity-50 cursor-not-allowed bg-gray-50' : 'cursor-pointer'
                                                }`}
                                        >
                                            <div className="flex items-center justify-between">
                                                <div className="flex-1">
                                                    <div className="font-medium text-black text-sm">{category.category_name}</div>
                                                    {category.description && (
                                                        <div className="text-xs text-gray-500 mt-1 line-clamp-1">{category.description}</div>
                                                    )}
                                                </div>
                                                {isSelected && (
                                                    <div className="ml-3 w-5 h-5 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
                                                        <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                                        </svg>
                                                    </div>
                                                )}
                                            </div>
                                        </button>
                                    );
                                })}
                            </>
                        ) : (
                            <div className="p-8 text-center text-gray-500">
                                {isLoadingCategories ? (
                                    <div className="flex flex-col items-center justify-center gap-2">
                                        <svg className="w-6 h-6 animate-spin text-gray-300" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        <span className="text-xs">Loading...</span>
                                    </div>
                                ) : (
                                    <span className="text-sm">{t('noCategoriesFound') || 'No categories found'}</span>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </div>
             {/* Selected Categories (Below Search Field) */}
            {selectedCategories.size > 0 && (
                <div>
                    <div className="flex flex-wrap gap-2">
                        {Array.from(selectedCategories).map((categoryId) => {
                            const category = getCategoryById(categoryId);
                            if (!category) return null;

                            const isPending = pendingSelections.has(categoryId);
                            const isFromTitle = categoriesFromTitles?.some(tc => tc.categoryId === categoryId) || false;

                            return (
                                <div
                                    key={categoryId}
                                    className="flex items-center gap-2 bg-primary rounded-full px-4 py-2 shadow-sm"
                                >
                                    <span className="text-sm font-medium text-white">{category.category_name}</span>
                                    {isPending && isFromTitle && (
                                        <span className="text-[10px] bg-white/20 text-white px-1.5 py-0.5 rounded-sm backdrop-blur-sm">
                                            From Title
                                        </span>
                                    )}
                                    {isPending && !isFromTitle && (
                                        <span className="text-[10px] bg-white/20 text-white px-1.5 py-0.5 rounded-sm backdrop-blur-sm">
                                            New
                                        </span>
                                    )}
                                    <button
                                        onClick={() => handleRemoveCategory(categoryId)}
                                        className="text-white hover:text-white/80 ml-1 rounded-full p-0.5 hover:bg-white/10"
                                        title={t('remove') || 'Remove'}
                                    >
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                        </svg>
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                    {isSaving && (
                        <div className="flex items-center gap-2 mt-3 text-sm text-primary">
                            <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            <span>{t('saving') || 'Saving changes...'}</span>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
});

CategoriesStep.displayName = 'CategoriesStep';

export default CategoriesStep;
