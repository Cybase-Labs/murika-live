'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import * as LucideIcons from 'lucide-react';
import { ProfessionalCategory } from '@/services/categories.service';
import { getStreamUrl } from '@/utils/fileStreaming';

interface CategoryCardProps {
    category: ProfessionalCategory;
}

const CategoryCard: React.FC<CategoryCardProps> = ({ category }) => {
    const locale = useLocale();
    const [imageError, setImageError] = useState(false);

    // Safety check: if category is null or undefined, return null
    if (!category) {
        return null;
    }

    const iconStreamUrl =
        category.icon_file_id
            ? getStreamUrl(category.icon_file_id)
            : category.icon_file_name
                ? getStreamUrl(null, category.icon_file_name)
                : null;
    const showImage = Boolean(iconStreamUrl && !imageError);

    const IconComponent = (LucideIcons as any)[category.icon_name || 'LayoutGrid'] || LucideIcons.LayoutGrid;
    const initials = (category.category_name || '')
        .split(/\s+/)
        .map((w) => w.charAt(0))
        .join('')
        .toUpperCase()
        .slice(0, 2);

    return (
        <Link
            href={`/${locale}/categories/${category.category_slug}`}
            className="group flex bg-white border border-[#EAECF0] rounded-2xl shadow-sm hover:shadow-md hover:border-primary transition-all duration-300 overflow-hidden"
        >
            {/* Left: image or icon placeholder (big card style when image available) */}
            <div className="relative flex-shrink-0 w-20 sm:w-24 h-[120px] sm:h-[140px] bg-primary/5 flex items-center justify-center overflow-hidden">
                {showImage ? (
                    <Image
                        src={iconStreamUrl!}
                        alt={category.category_name || 'Category'}
                        fill
                        className="object-cover transition-transform duration-300 group-hover:scale-105"
                        unoptimized
                        onError={() => setImageError(true)}
                    />
                ) : (
                    <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-12 h-12 flex items-center justify-center rounded-xl bg-primary/10 text-primary group-hover:bg-primary group-hover:text-white! transition-colors duration-300">
                            {initials ? (
                                <span className="text-sm font-semibold">{initials}</span>
                            ) : (
                                <IconComponent size={24} strokeWidth={2} />
                            )}
                        </div>
                    </div>
                )}
            </div>
            {/* Right: title and description */}
            <div className="flex flex-col justify-center p-4 sm:p-5 flex-1 min-w-0">
                <h2 className={`${category.category_name?.includes('&') ? 'text-lg' : 'text-3xl md:text-4xl lg:text-5xl mb-6'} text-gray-900 uppercase transition-colors duration-300 line-clamp-2`}>
                    {category.category_name}
                </h2>
                {category.description && (
                    <p className="mt-1 text-sm text-[#606060] line-clamp-2">
                        {category.description}
                    </p>
                )}
            </div>
        </Link>
    );
};

export default CategoryCard;
