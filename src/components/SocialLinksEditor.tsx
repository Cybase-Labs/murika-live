'use client';

import { useTranslations } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
import { Plus, ChevronDown, ChevronUp } from 'lucide-react';
import {
  getProfileSocialLinks,
  SocialLink,
} from '@/services/profile';
import Loading from '@/components/Loading';

interface SocialLinksEditorProps {
  profileId: string;
  onAddClick?: () => void;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
}

export default function SocialLinksEditor({
  profileId,
  onAddClick,
  isExpanded = true,
  onToggleExpand
}: SocialLinksEditorProps) {
  const t = useTranslations('profile');
  const tSocialLinks = useTranslations('profile.socialLinks');

  const { data: linksResponse, isLoading, error: queryError } = useQuery({
    queryKey: ['profileSocialLinks', profileId],
    queryFn: async () => {
      const response = await getProfileSocialLinks(profileId);
      return response.data || [];
    },
    enabled: !!profileId,
    staleTime: 1000 * 60 * 2, // 2 minutes
  });

  const socialLinks = linksResponse || [];
  const error = queryError ? (queryError as any)?.response?.data?.message || 'Failed to load social links' : null;

  const tp = useTranslations('portfolio');

  // Predict platform icon from URL
  const getPlatformIconFromUrl = (url: string) => {
    if (!url) return null;
    const lowerUrl = url.toLowerCase();

    if (lowerUrl.includes('instagram.com')) {
      return (
        <svg className="w-5 h-5 text-gray-600" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
        </svg>
      );
    } else if (lowerUrl.includes('twitter.com') || lowerUrl.includes('x.com')) {
      return (
        <svg className="w-5 h-5 text-gray-600" fill="currentColor" viewBox="0 0 24 24">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    } else if (lowerUrl.includes('facebook.com')) {
      return (
        <svg className="w-5 h-5 text-gray-600" fill="currentColor" viewBox="0 0 24 24">
          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
        </svg>
      );
    } else if (lowerUrl.includes('linkedin.com')) {
      return (
        <svg className="w-5 h-5 text-gray-600" fill="currentColor" viewBox="0 0 24 24">
          <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
        </svg>
      );
    } else if (lowerUrl.includes('youtube.com') || lowerUrl.includes('youtu.be')) {
      return (
        <svg className="w-5 h-5 text-gray-600" fill="currentColor" viewBox="0 0 24 24">
          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
        </svg>
      );
    } else if (lowerUrl.includes('tiktok.com')) {
      return (
        <svg className="w-5 h-5 text-gray-600" fill="currentColor" viewBox="0 0 24 24">
          <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
        </svg>
      );
    } else if (lowerUrl.includes('behance.net')) {
      return (
        <svg className="w-5 h-5 text-gray-600" fill="currentColor" viewBox="0 0 24 24">
          <path d="M22 7h-7v-2h7v2zm1.726 10c-.442 1.297-2.029 3-5.101 3-3.074 0-5.564-1.729-5.564-5.675 0-3.91 2.325-5.92 5.466-5.92 3.082 0 4.964 1.782 5.375 4.426.078.506.109 1.188.095 2.14h-8.027c.13 3.211 3.483 3.312 4.588 2.029h3.124zm-7.686-4h4.965c-.105-1.547-1.036-2.219-2.477-2.219-1.466 0-2.277.768-2.488 2.219zm-9.574 6.359h-6.466v-14.718h7.005c3.211 0 5.466 1.782 5.466 5.309 0 3.665-2.255 5.409-5.466 5.409h-1.539v4.001zm-3.006-7.921h2.005c1.977 0 2.886-.768 2.886-2.313 0-1.555-.909-2.344-2.886-2.344h-2.005v4.657z" />
        </svg>
      );
    } else if (lowerUrl.includes('dribbble.com')) {
      return (
        <svg className="w-5 h-5 text-gray-600" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 24C5.385 24 0 18.615 0 12S5.385 0 12 0s12 5.385 12 12-5.385 12-12 12zm10.12-10.358c-.35-.11-3.17-.953-6.384-.438 1.34 3.684 1.887 6.684 1.992 7.308 2.3-1.555 3.936-4.02 4.395-6.87zm-6.115 7.808c-.153-.9-.75-4.032-2.19-7.77l-.066.02c-5.79 2.015-7.86 6.025-8.04 6.4 1.73 1.358 3.92 2.166 6.29 2.166 1.42 0 2.77-.29 4-.816zm-11.62-2.58c.232-.4 3.045-5.055 8.332-6.765.135-.045.27-.084.405-.12-.26-.585-.54-1.167-.832-1.72C7.17 11.775 2.206 11.71 1.756 11.7c-.45.01-.72.49-.5.99zm2.25 2.02c-.03.3-.5 4.032-.5 4.032-3.18-1.5-5.5-4.05-5.87-7.08-.03-.41.21-.77.6-.8.4-.05.78.18.88.58.06.33.07.66.07.98 0 2.44.84 4.7 2.26 6.38l.01-.01c.16-.79.3-2.4.45-4.17.05-.38.07-.76.1-1.14.13-1.9.27-3.93.48-5.78.05-.38.4-.65.78-.55.38.1.65.45.6.83-.02.3-.1 2.4-.2 4.9-.05.5-.17 3.23-.2 3.73-.06.5-.07.98-.08 1.46-.01.48-.02.96-.01 1.44zm11.6-9.918c-.33-.61-.69-1.2-1.08-1.78.45-.27.97-.48 1.5-.63.4-.09.66-.49.56-.89-.1-.4-.49-.66-.89-.56-.55.11-1.08.26-1.6.46 1.93 2.74 2.97 6.37 3.63 9.64.06.41.4.7.82.64.41-.05.71-.42.65-.83-.65-3.15-1.61-6.62-3.47-9.3z" />
        </svg>
      );
    } else if (lowerUrl.includes('github.com')) {
      return (
        <svg className="w-5 h-5 text-gray-600" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
        </svg>
      );
    }
    // Default icon
    return (
      <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
      </svg>
    );
  };

  if (!profileId) {
    return null;
  }

  if (isLoading) {
    return (
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-3">
          <p className="text-sm font-semibold text-primary">{tSocialLinks('title')}</p>
          {onToggleExpand && (
            <button
              onClick={onToggleExpand}
              className="p-1 rounded hover:bg-gray-100 transition-colors text-gray-500 hover:text-gray-700"
              title={isExpanded ? 'Collapse' : 'Expand'}
            >
              {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          )}
        </div>
        {isExpanded && <Loading message={tp('loadingSocialLinks')} size="sm" />}
      </div>
    );
  }

  return (
    <div className="mb-6">
      <div className="flex items-center gap-2 mb-3">
        <p className="text-sm font-semibold text-primary">{tSocialLinks('title')}</p>

        <div className="ml-auto">
          {onAddClick && (
            <button
              onClick={onAddClick}
              className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors text-[#d81440] hover:text-[#b80930]"
              title={t('add') || 'Add Social Link'}
            >
              <Plus className="w-4 h-4" />
            </button>
          )}
          {onToggleExpand && (
            <button
              onClick={onToggleExpand}
              className="p-1 rounded hover:bg-gray-100 transition-colors text-gray-500 hover:text-gray-700"
              title={isExpanded ? 'Collapse' : 'Expand'}
            >
              {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>

      {isExpanded && (
        <>
          {/* Error Message */}
          {error && (
            <div className="mb-3 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-sm">
              {error}
            </div>
          )}

          {/* Social links - show only icons */}
          {socialLinks.length > 0 ? (
            <div className="flex flex-wrap gap-3">
              {socialLinks.map((link) => {
                const icon = getPlatformIconFromUrl(link.profile_url);

                return (
                  <a
                    key={link.id}
                    href={link.profile_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-10 h-10 rounded-full border-2 border-[#d81440] bg-white flex items-center justify-center hover:bg-gray-50 hover:border-primary transition-colors"
                    aria-label={`Open ${link.profile_url}`}
                    title={link.profile_url}
                  >
                    {icon}
                  </a>
                );
              })}
            </div>
          ) : (
            <div className="text-sm text-gray-500 py-2">
              {tSocialLinks('noSocialLinks')}
            </div>
          )}
        </>
      )}
    </div>
  );
}
