'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { getStreamUrl } from '@/utils/portfolioHelpers';
import { CREATIVES_CARD_COLORS } from '@/constants/creativeCardColors';
import { ProfessionalCategory } from '@/services/categories.service';

interface SupporterProfile {
    id: string;
    username?: string;
    full_name?: string;
    official_name?: string;
    company_name?: string;
    stage_name?: string;
    title?: string;
    creative_supporter_titles?: Array<{
        id: string;
        title_name?: string | null;
    }>;
    professional_titles?: Array<{
        id: string;
        title_name?: string | null;
    }>;
    short_bio?: string;
    bio?: string;
    profile_image_url?: string;
    profile_image_file_id?: string;
    professional_categories?: Array<{ category_color?: string | null }>
    // proffesional_titles?: {

    // },
    banner_image_url?: string;
    banner_image_file_id?: string;
    is_verified?: boolean;
    creative_skills?: Array<{
        id: string;
        skill: { id: string; skill_name: string };
    }>;
}

interface SupporterMasonryCardProps {
    portfolio: SupporterProfile;
    locale: string;
    index: number;
    viewMode?: 'grid' | 'list';
}

const getSkillColor = (skillName: string) => {
    const colors = [
        { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
        { bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200' },
        { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' },
        { bg: 'bg-pink-50', text: 'text-pink-700', border: 'border-pink-200' },
        { bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200' },
        { bg: 'bg-teal-50', text: 'text-teal-700', border: 'border-teal-200' },
    ];
    const hash = skillName.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return colors[hash % colors.length];
};

const extractFileIdFromUrl = (url: string | null | undefined): string | null => {
    if (!url) return null;
    try {
        const match = url.match(/\/files\/([a-f0-9-]{36})(?:\/|$|\.)/i);
        if (match?.[1]) return match[1];
        const lastPart = url.split('/').pop();
        if (lastPart && /^[a-f0-9-]{36}$/i.test(lastPart)) return lastPart;
    } catch { }
    return null;
};

export const SupporterMasonryCard: React.FC<SupporterMasonryCardProps> = ({ portfolio, locale, index, viewMode = 'list' }) => {
    const [imageFailed, setImageFailed] = useState(false);
    const fallbackBg = [
        'bg-blue-500',
        'bg-teal-500',
        'bg-[#fff0f4]',
        'bg-indigo-500',
        'bg-purple-500',
    ][index % 5];

    // Height variation for masonry effect - wider spread to accent mismatch
    const heightClasses = [
        'h-[240px]',
        'h-[300px]',
        'h-[380px]',
        'h-[260px]',
        'h-[420px]',
        'h-[340px]',
    ];
    const imageHeight = viewMode === 'grid' ? 'h-full' : heightClasses[index % heightClasses.length];

    const profileImageFileId =
        portfolio?.profile_image_file_id ||
        portfolio?.banner_image_file_id ||
        extractFileIdFromUrl(portfolio?.profile_image_url) ||
        extractFileIdFromUrl(portfolio?.banner_image_url);
    const profileImageSrc = profileImageFileId
        ? getStreamUrl(profileImageFileId)
        : portfolio?.profile_image_url || portfolio?.banner_image_url || '';
    const displayName = portfolio.company_name || portfolio.official_name || portfolio.stage_name || portfolio.full_name || 'Supporter';
    const supporterTitles = [
        ...(portfolio?.creative_supporter_titles || []),
        ...(portfolio?.professional_titles || []),
    ]
        .map((title) => title.title_name)
        .filter(Boolean)
        .join(', ');
    const bandColor =
    portfolio.professional_categories?.[0]?.category_color ??
    (portfolio as SupporterProfile & { category_color?: string }).category_color ??
    CREATIVES_CARD_COLORS[index % CREATIVES_CARD_COLORS.length]

    return (
        <Link href={`/${locale}/creative/${portfolio.username}`} className="block mb-6 group">
            <div className={`rounded-3xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-500 transform hover:-translate-y-1 border border-gray-100 ${viewMode === 'grid' ? 'flex items-stretch' : 'flex flex-col'}`} style={{ backgroundColor: bandColor }}>
                {/* Image Container - varying heights for masonry effect */}
                <div className={`relative overflow-hidden bg-gray-50 ${viewMode === 'grid' ? 'min-h-[140px] w-[42%] shrink-0' : 'w-full'} ${imageHeight}`}>
                    {profileImageSrc && !imageFailed ? (
                        <img
                            src={profileImageSrc}
                            alt={displayName}
                            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                            loading="lazy"
                            decoding="async"
                            onError={() => {
                                setImageFailed(true);
                            }}
                        />
                    ) : (
                        <div className={`w-full h-full flex items-center justify-center text-white text-4xl font-bold ${fallbackBg}`}>
                            {displayName.trim().split(/\s+/).map((n: string) => n[0]).join('').slice(0, 2).toUpperCase() || '?'}
                        </div>
                    )}

                    {/* Overlay gradient for hover effect */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-4">
                        <span className="text-white text-sm font-medium">View Profile</span>
                    </div>
                </div>

                {/* Content Section */}
                <div className="p-4 flex h-full flex-1 flex-col justify-center gap-3">
                    <div className="flex items-start gap-3">
                        {/* Avatar */}
                        <div className="w-10 h-10 rounded-full ring-2 ring-gray-100 flex items-center justify-center overflow-hidden flex-shrink-0 shadow-sm" style={{ backgroundColor: bandColor }}>
                            {profileImageSrc && !imageFailed ? (
                                <img
                                    src={profileImageSrc}
                                    alt={displayName}
                                    width={40}
                                    height={40}
                                    loading="lazy"
                                    decoding="async"
                                    className="object-cover w-full h-full"
                                    onError={() => {
                                        setImageFailed(true);
                                    }}
                                />
                            ) : (
                                <div className="w-full h-full bg-gray-200 flex items-center justify-center">
                                    <span className="text-gray-600 font-bold text-sm">
                                        {displayName.charAt(0).toUpperCase()}
                                    </span>
                                </div>
                            )}
                        </div>

                        {/* Name and Title */}
                        <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 mb-0.5">
                                <p className="font-bold text-white truncate text-[15px] group-hover:text-primary transition-colors">
                                    {displayName}
                                </p>
                                {portfolio?.is_verified && (
                                    <div className="flex-shrink-0 w-3.5 h-3.5 rounded-full bg-primary flex items-center justify-center">
                                        <Check className="w-2.5 h-2.5 text-white" strokeWidth={4} />
                                    </div>
                                )}
                            </div>
                            <p className="text-white text-xs line-clamp-1 font-medium italic">
                                {supporterTitles || 'Supporter'}
                            </p>
                        </div>
                    </div>

                    {/* Description */}
                    {(portfolio?.short_bio || portfolio?.bio) && (
                        <p className="text-white text-sm line-clamp-2 leading-relaxed">
                            {portfolio?.short_bio || portfolio?.bio}
                        </p>
                    )}

                    {/* Skills / Tags */}
                    {portfolio?.creative_skills && portfolio.creative_skills.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-1">
                            {portfolio.creative_skills.slice(0, 3).map((cs: any) => {
                                const skillName = cs.skill?.skill_name || '';
                                const colors = getSkillColor(skillName);
                                return (
                                    <span
                                        key={cs.id}
                                        className={`whitespace-nowrap rounded-full border text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 ${colors.bg} ${colors.text} ${colors.border}`}
                                    >
                                        {skillName}
                                    </span>
                                );
                            })}
                            {portfolio.creative_skills.length > 3 && (
                                <span className="text-[10px] text-gray-400 font-bold self-center">
                                    +{portfolio.creative_skills.length - 3}
                                </span>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </Link>
    );
};
