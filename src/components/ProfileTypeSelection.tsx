'use client';

import React from 'react';
import { useTranslations } from 'next-intl';

type ProfileType = 'creative-artist' | 'creative-hub' | 'client-user';

interface ProfileTypeSelectionProps {
  selectedProfileType: ProfileType | null;
  onSelect: (type: ProfileType) => void;
}

export default function ProfileTypeSelection({ selectedProfileType, onSelect }: ProfileTypeSelectionProps) {
  const t = useTranslations('completeProfile');

  const profileTypes: { id: ProfileType; label: string; icon: React.ReactElement }[] = [
    {
      id: 'creative-artist',
      label: t('creativeArtist'),
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4c-2.5 0-4.5 2-4.5 4.5S9.5 13 12 13c2.5 0 4.5-2 4.5-4.5S14.5 4 12 4z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 13l-2 7h4l-2-7z" />
          <circle cx="10.5" cy="7" r="1" fill="currentColor" />
          <circle cx="13.5" cy="6" r="1" fill="currentColor" />
          <circle cx="11.5" cy="9" r="1" fill="currentColor" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M18 18l-3-3m0 0l-2-2m2 2l2 2" />
        </svg>
      ),
    },
    {
      id: 'creative-hub',
      label: t('creativeHub'),
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
        </svg>
      ),
    },
    {
      id: 'client-user',
      label: t('clientUser'),
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
      ),
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 mb-24 max-w-2xl">
      {profileTypes.map((type) => {
        const isSelected = selectedProfileType === type.id;
        return (
          <button
            key={type.id}
            onClick={() => onSelect(type.id)}
            className={`p-4 rounded-2xl transition-all relative ${isSelected
              ? 'bg-white border-2 border-primary'
              : 'bg-white border border-gray-200'
              }`}
          >
            {isSelected && (
              <div className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-primary flex items-center justify-center border-2 border-white shadow-sm">
                <svg
                  className="w-4 h-4 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2.5}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
            )}
            <div className="flex flex-col items-center gap-3 text-center">
              <div
                className={`w-10 h-10 rounded-lg flex items-center justify-center ${isSelected ? 'bg-primary text-white' : 'bg-gray-100 text-gray-600'
                  }`}
              >
                {type.icon}
              </div>
              <div>
                <p className="text-sm font-semibold text-black">{type.label}</p>
                <p className="text-xs text-gray-600 mt-1 leading-tight">
                  {type.id === 'client-user' && 'Hire creative professionals'}
                  {type.id === 'creative-artist' && 'Showcase your talents'}
                  {type.id === 'creative-hub' && 'Team or collective'}
                </p>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}


