'use client';

import React, { useEffect, useState } from 'react';
import CategoryCard from './CategoryCard';
import { getCategoriesPaginated, ProfessionalCategory } from '@/services/categories.service';
import { useTranslations } from 'next-intl';

const LIMIT = 8;

const CategoryGrid: React.FC = () => {
    const t = useTranslations('categories');
    const [categories, setCategories] = useState<ProfessionalCategory[]>([]);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);
    const [isLoading, setIsLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchCategories = async () => {
            try {
                setIsLoading(true);
                const response = await getCategoriesPaginated(1, LIMIT, undefined, true, 'ACTIVE');
                const items = response.data ?? [];
                setCategories(items);
                setHasMore((items.length === LIMIT) && (response.totalPages == null || 1 < response.totalPages));
                setPage(1);
            } catch (err) {
                console.error('Error loading categories:', err);
                setError('Failed to load categories');
            } finally {
                setIsLoading(false);
            }
        };

        fetchCategories();
    }, []);

    const loadMore = async () => {
        if (loadingMore || !hasMore) return;
        const nextPage = page + 1;
        setLoadingMore(true);
        try {
            const response = await getCategoriesPaginated(nextPage, LIMIT, undefined, true, 'ACTIVE');
            const items = response.data ?? [];
            setCategories((prev) => [...prev, ...items]);
            setPage(nextPage);
            const totalPages = response.totalPages ?? response.total_pages;
            setHasMore(items.length === LIMIT && (totalPages == null || nextPage < totalPages));
        } catch (err) {
            console.error('Error loading more categories:', err);
        } finally {
            setLoadingMore(false);
        }
    };

    if (isLoading) {
        return (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {[...Array(LIMIT)].map((_, i) => (
                    <div key={i} className="h-48 bg-gray-100 animate-pulse rounded-2xl"></div>
                ))}
            </div>
        );
    }

    if (error) {
        return (
            <div className="text-center py-12 text-red-500">
                {error}
            </div>
        );
    }

    return (
        <div className="space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {categories && categories.length > 0 && categories.map((category) => (
                    category && <CategoryCard key={category.id} category={category} />
                ))}
            </div>
            {categories.length === 0 && (
                <div className="text-center py-12 text-[#606060]">
                    No categories found.
                </div>
            )}
            {hasMore && categories.length > 0 && (
                <div className="flex justify-center pt-6">
                    <button
                        type="button"
                        onClick={loadMore}
                        disabled={loadingMore}
                        className="px-6 py-3 rounded-full bg-[#d81440] text-white font-semibold hover:bg-primary transition-colors disabled:opacity-50"
                    >
                        {loadingMore ? (t('loading') || 'Loading...') : (t('loadMore') || 'Load more')}
                    </button>
                </div>
            )}
        </div>
    );
};

export default CategoryGrid;
