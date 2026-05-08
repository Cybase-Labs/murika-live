'use client';

import React from 'react';
import { useTranslations } from 'next-intl';

export interface FormalEducation {
    id: string;
    institution: string;
    degree: string;
    period: string;
    apiId?: string; // ID from API if it exists
}

interface FormalEducationProps {
    formalEducation: FormalEducation | null;
    error?: string;
    onChange: (field: keyof FormalEducation, value: string) => void;
    onRemove: () => void;
}

export default function FormalEducationSection({
    formalEducation,
    error,
    onChange,
    onRemove,
}: FormalEducationProps) {
    const t = useTranslations('education');
    const hasFormalEducation = formalEducation !== null;

    return (
        <div className="space-y-4">
            <p className="text-xl md:text-2xl lg:text-2xl font-bold text-black">{t('formalEducation')}</p>

            {/* Info Banner */}
            <div className="border border-dashed border-primary bg-[#fff0f4] rounded-full p-2 flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-white text-sm font-bold">i</span>
                </div>
                <p className="text-xs text-gray-700">{t('infoBanner') || 'Add your education information. Formal education is limited to 1 entry.'}</p>
            </div>

            {error && (
                <p className="text-red-600 text-sm">{error}</p>
            )}

            {hasFormalEducation ? (
                <div className="p-4 border border-primary rounded-lg bg-white">
                    <div className="flex items-start gap-4">
                        <div className="w-12 h-12 rounded-lg bg-[#ffd9e4] flex items-center justify-center flex-shrink-0">
                            <svg className="w-6 h-6 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                            </svg>
                        </div>
                        <div className="flex-1">
                            <div className="space-y-2">
                                <input
                                    type="text"
                                    placeholder={t('institutionPlaceholder')}
                                    value={formalEducation.institution}
                                    onChange={(e) => onChange('institution', e.target.value)}
                                    className="w-full px-4 py-2 border border-gray-200 rounded-full focus:outline-none focus:border-primary focus:ring-2 focus:ring-[#fff0f4] font-semibold"
                                />
                                <input
                                    type="text"
                                    placeholder={t('degreePlaceholder')}
                                    value={formalEducation.degree}
                                    onChange={(e) => onChange('degree', e.target.value)}
                                    className="w-full px-4 py-2 border border-gray-200 rounded-full focus:outline-none focus:border-primary focus:ring-2 focus:ring-[#fff0f4] text-sm"
                                />
                                <input
                                    type="text"
                                    placeholder={t('periodPlaceholder')}
                                    value={formalEducation.period}
                                    onChange={(e) => onChange('period', e.target.value)}
                                    className="w-full px-4 py-2 border border-gray-200 rounded-full focus:outline-none focus:border-primary focus:ring-2 focus:ring-[#fff0f4] text-sm"
                                />
                            </div>
                        </div>
                        <div className="flex gap-2">
                            <button
                                onClick={onRemove}
                                className="text-red-600 hover:text-red-800"
                                title={t('clear') || 'Remove'}
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                    </div>
                </div>
            ) : (
                <button
                    onClick={() => {
                        // Initialize formal education with empty values
                        onChange('institution', '');
                    }}
                    className="px-4 py-2 border border-dashed border-gray-300 rounded-full text-gray-600 hover:border-primary hover:text-primary transition-colors"
                >
                    + Add Formal Education
                </button>
            )}
        </div>
    );
}
