'use client';

import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import Image from 'next/image';
import ImagePlaceholder from './ImagePlaceholder';
import { getStreamUrl } from '@/utils/portfolioHelpers';
import { UserType } from '@/services/profile';

interface ProfilePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  profileImageFileId: string | null;
  bannerImageFileId: string | null;
  name: string;
  stageName?: string;
  bio?: string;
  companyName?: string;
  companyWebsite?: string;
  userType?: UserType;
}

export default function ProfilePreviewModal({
  isOpen,
  onClose,
  profileImageFileId,
  bannerImageFileId,
  name,
  stageName,
  bio,
  companyName,
  companyWebsite,
  userType,
}: ProfilePreviewModalProps) {
  if (!isOpen) return null;

  const profileImageUrl = getStreamUrl(profileImageFileId);
  const bannerImageUrl = getStreamUrl(bannerImageFileId);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex-shrink-0 border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900 uppercase tracking-wider">Profile Preview</h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content - Scrollable */}
        <div className="flex-1 overflow-y-auto scrollbar-hide">
          {/* Banner Image */}
          <div className="relative w-full h-48 md:h-64 bg-gray-200">
            {bannerImageUrl ? (
              <Image
                src={bannerImageUrl}
                alt="Banner"
                fill
                className="object-cover"
                unoptimized
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = 'none';
                }}
              />
            ) : (
              <ImagePlaceholder className="w-full h-full" size="lg" />
            )}
          </div>

          {/* Profile Content */}
          <div className="px-4 md:px-8 lg:px-16 pb-8 w-full md:max-w-7xl">
            {/* Profile Image and Basic Info */}
            <div className="flex flex-col md:flex-row gap-4 md:gap-6 -mt-16 md:-mt-20">
              {/* Profile Image */}
              <div className="relative w-32 h-32 md:w-40 md:h-40 rounded-full border-4 border-white shadow-lg flex-shrink-0">
                {profileImageUrl ? (
                  <Image
                    src={profileImageUrl}
                    alt="Profile"
                    fill
                    className="object-cover rounded-full"
                    unoptimized
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                ) : (
                  <ImagePlaceholder className="w-full h-full rounded-full" />
                )}
              </div>

              {/* Name and Info */}
              <div className="flex-1 pt-20 md:pt-24">
                <div>
                  <p className="text-2xl md:text-3xl font-bold text-gray-900">
                    {name}
                  </p>
                  {stageName && (
                    <p className="text-lg text-gray-600 mt-1">@{stageName}</p>
                  )}
                  {companyName && (
                    <div className="mt-2">
                      <p className="text-base font-medium text-gray-900">{companyName}</p>
                      {companyWebsite && (
                        <a
                          href={companyWebsite}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-primary hover:underline"
                        >
                          {companyWebsite}
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Bio */}
            {bio && (
              <div className="mt-6">
                <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">{bio}</p>
              </div>
            )}

            {/* User Type Badge */}
            {userType && (
              <div className="mt-4">
                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-primary/10 text-primary">
                  {userType === UserType.CREATIVE_ARTIST && 'Creative Artist'}
                  {userType === UserType.CREATIVE_HUB && 'Creative Hub'}
                  {userType === UserType.CLIENT && 'Client'}
                  {userType === UserType.CREATIVE_SUPPORTER && 'Creative Supporter'}
                  {userType === UserType.CREATIVE_SUPPORTER_COMPANY && 'Creative Supporter Company'}
                </span>
              </div>
            )}

            {/* Placeholder for other sections */}
            <div className="mt-8 space-y-4">
              <div className="h-32 bg-gray-50 rounded-lg flex items-center justify-center">
                <p className="text-gray-400 text-sm">Additional profile sections will appear here</p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 border-t border-gray-200 px-6 py-4 flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-[#d81440] text-white rounded-lg hover:bg-primary transition-colors"
          >
            Close Preview
          </button>
        </div>
      </div>
    </div>
  );
}

