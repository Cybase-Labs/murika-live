'use client';

import React, { useRef } from 'react';
import Image from 'next/image';
import { PortfolioItem, PortfolioItemType } from '@/services/profile';
import PortfolioMediaPreview, { getExternalUrlPreview } from '@/components/PortfolioMediaPreview';
import {
  getStreamUrl,
} from '@/utils/portfolioHelpers';
import LinkPreviewCard from '@/components/portfolio/LinkPreviewCard';

interface PortfolioItemCardProps {
  item: PortfolioItem;
  index: number;
  onEdit?: (item: PortfolioItem) => void;
  onDelete?: (item: PortfolioItem) => void;
  onToggleVisibility?: (item: PortfolioItem) => void;
  onView: (item: PortfolioItem) => void;
  isPublicProfile?: boolean;
}

const PortfolioItemCard: React.FC<PortfolioItemCardProps> = ({
  item,
  index,
  onEdit,
  onDelete,
  onToggleVisibility,
  onView,
  isPublicProfile = true
}) => {
  const cardRef = useRef<HTMLDivElement>(null);

  const bgColorVariants = [
    { bg: 'bg-murika-deep-purple/10', text: 'text-murika-deep-purple', icon: 'text-murika-deep-purple' },
    { bg: 'bg-brand-red/10', text: 'text-brand-red', icon: 'text-brand-red' },
    { bg: 'bg-brand-orange/10', text: 'text-brand-orange', icon: 'text-brand-orange' },
    { bg: 'bg-murika-lime/10', text: 'text-murika-lime', icon: 'text-murika-lime' },
    { bg: 'bg-orange-50', text: 'text-primary', icon: 'text-primary' },
  ];

  const getColorVariant = () => {
    const variant = bgColorVariants[index % bgColorVariants.length];
    return {
      bgClass: [
        'bg-murika-deep-purple/10',
        'bg-brand-red/10',
        'bg-brand-orange/10',
        'bg-murika-lime/10',
        'bg-orange-50'
      ][index % 5],
      iconClass: [
        'text-murika-deep-purple',
        'text-brand-red',
        'text-brand-orange',
        'text-murika-lime',
        'text-primary'
      ][index % 5]
    };
  };

  const handleCardClick = (e?: React.MouseEvent) => {
    if (e) {
      const target = e.target as HTMLElement;
      if (target.closest('button[title="Edit"]') || target.closest('button[title="Delete"]')) {
        return;
      }
      if (target.closest('button[title="Toggle Visibility"]')) {
        return;
      }
    }
    onView(item);
  };

  const getThumbnailFileId = (): string | null => {
    if (!item.media_files || item.media_files.length === 0) return null;

    // 1. Dedicated cover/thumbnail
    const audioCoverId = item.media_files[0]?.audio_cover_id;
    if (audioCoverId) return audioCoverId;

    // 2. Primary media file
    const primaryFile = item.media_files.find(mf => mf.is_primary);
    if (primaryFile?.file_id) return primaryFile.file_id;

    // 3. First by display_order
    const sorted = [...item.media_files].sort((a, b) => (a.display_order ?? 999) - (b.display_order ?? 999));
    return sorted[0]?.file_id || null;
  };

  const fileId = getThumbnailFileId();
  const hasFileId = !!fileId;

  return (
    <div
      ref={cardRef}
      className="relative overflow-hidden cursor-pointer h-full group bg-gray-900"
      style={{ minHeight: '200px' }}
      onClick={(e) => handleCardClick(e)}
    >
      {/* ── IMAGE ─────────────────────────────────────────────────────────── */}
      {item.item_type === PortfolioItemType.IMAGE && (() => {
        const streamUrl = fileId ? getStreamUrl(fileId) : null;

        if (!hasFileId) {
          return (
            <div className="absolute inset-0 bg-gray-200 flex items-center justify-center">
              <svg className="w-8 h-8 text-gray-400 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </div>
          );
        }

        if (streamUrl) {
          const imageKey = `portfolio-${item.id}-${fileId}-${item.updated_at || item.created_at || Date.now()}`;
          return (
            <div className="absolute inset-0 w-full h-full">
              <Image
                key={imageKey}
                src={streamUrl}
                alt={item.title}
                fill
                className="object-cover w-full h-full"
                unoptimized
                onError={(e) => {
                  console.error('Portfolio image failed to load:', { src: streamUrl, fileId, itemId: item.id });
                }}
              />
            </div>
          );
        }

        return (
          <div className="absolute inset-0 bg-gradient-to-br from-gray-300 to-gray-400 flex items-center justify-center">
            <div className="text-center p-4">
              <svg className="w-16 h-16 text-gray-500 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <p className="text-sm text-gray-600">Image unavailable</p>
            </div>
          </div>
        );
      })()}

      {/* ── EXTERNAL_LINK & VIDEO_EMBED ────────────────────────────────────── */}
      {(item.item_type === PortfolioItemType.EXTERNAL_LINK || item.item_type === PortfolioItemType.VIDEO_EMBED) && (() => {
        const externalLink = (item as any).external_link;
        const audioCoverId = externalLink?.audio_cover_id;
        const audioCoverStreamUrl = audioCoverId ? getStreamUrl(audioCoverId) : null;
        const externalUrl = externalLink?.url || item.external_url || '';

        // 1. Prefer manually uploaded cover image
        if (audioCoverStreamUrl) {
          return (
            <div className="absolute inset-0 w-full h-full">
              <Image
                src={audioCoverStreamUrl}
                alt={item.title}
                fill
                className="object-cover w-full h-full"
                unoptimized
              />
            </div>
          );
        }

        // 2. Auto-fetch preview image URL for YouTube, Vimeo, and other platforms
        if (externalUrl) {
          const previewImageUrl = getExternalUrlPreview(externalUrl);
          if (previewImageUrl) {
            return (
              <div className="absolute inset-0 w-full h-full">
                <Image
                  src={previewImageUrl}
                  alt={item.title}
                  fill
                  className="object-cover w-full h-full"
                  unoptimized
                />
              </div>
            );
          }
        }

        // 3. Fallback to preview card for URLs without direct image preview
        if (externalUrl) {
          return (
            <div className="absolute inset-0">
              <LinkPreviewCard url={externalUrl} title={item.title} bgColor={getColorVariant().bgClass} />
            </div>
          );
        }

        // 4. Last resort — no URL at all
        return (
          <div className={`absolute inset-0 ${getColorVariant().bgClass} flex items-center justify-center`}>
            <svg className={`w-12 h-12 ${getColorVariant().iconClass}/50`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
          </div>
        );
      })()}

      {/* ── AUDIO & PDF ────────────────────────────────────────────────────── */}
      {(item.item_type === PortfolioItemType.AUDIO || item.item_type === PortfolioItemType.PDF) && (() => {
        const externalLink = (item as any).external_link;
        const audioCoverId = externalLink?.audio_cover_id || item.media_files?.[0]?.audio_cover_id;
        const audioCoverStreamUrl = audioCoverId ? getStreamUrl(audioCoverId) : null;

        if (audioCoverStreamUrl) {
          return (
            <div className="absolute inset-0 w-full h-full group">
              <Image
                src={audioCoverStreamUrl}
                alt={item.title}
                fill
                className="object-cover w-full h-full"
                unoptimized
              />
              {/* Delete cover button — only shown to non-public profiles */}
              {!isPublicProfile && (
                <div className="absolute top-2 right-2 z-30">
                  <button
                    className="p-2 bg-white/90 backdrop-blur-sm text-gray-600 hover:text-primary hover:bg-white opacity-0 group-hover:opacity-100 rounded-full shadow-sm transition-all"
                    title="Delete Cover Image"
                    onClick={(e) => {
                      e.stopPropagation();
                      const mf = item.media_files?.[0];
                      if (!mf) return;
                      const cleanedMediaFile = { ...mf, audio_cover_id: '', audio_cover_url: '' };
                      onDelete && onDelete({ ...item, media_files: [cleanedMediaFile] });
                    }}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              )}
              {/* Audio play icon overlay */}
              {item.item_type === PortfolioItemType.AUDIO && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-14 h-14 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <svg className="w-6 h-6 text-white ml-1" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  </div>
                </div>
              )}
            </div>
          );
        }

        // Fallback preview from external URL if available
        const url = externalLink?.url || item.external_url || '';
        const previewImage = getExternalUrlPreview(url);
        if (previewImage) {
          return (
            <div className="absolute inset-0">
              <PortfolioMediaPreview
                item={item}
                showBadge={true}
                showPlayButton={false}
                className="rounded-xl"
              />
            </div>
          );
        }

        // No cover — show required warning
        return (
          <div className="absolute inset-0 flex items-center justify-center bg-red-50">
            <div className="text-center px-4">
              <svg className="w-12 h-12 text-red-400 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
              </svg>
              <p className="text-xs text-red-500 font-semibold">Cover Image Required</p>
            </div>
          </div>
        );
      })()}

      {/* ── OTHER TYPES (PDF without cover, etc.) ─────────────────────────── */}
      {item.item_type !== PortfolioItemType.IMAGE &&
        item.item_type !== PortfolioItemType.EXTERNAL_LINK &&
        item.item_type !== PortfolioItemType.VIDEO_EMBED &&
        item.item_type !== PortfolioItemType.AUDIO && (
          <div className={`absolute inset-0 ${getColorVariant().bgClass}`}>
            <div className="absolute inset-0 flex items-center justify-center">
              <svg className={`w-16 h-16 ${getColorVariant().iconClass}/40`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
              </svg>
            </div>
          </div>
        )}

      {/* ── HOVER ACTION BUTTONS (edit / delete / visibility) ─────────────── */}
      {!isPublicProfile && (
        <div className="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-20">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleVisibility && onToggleVisibility(item);
            }}
            className="p-2 cursor-pointer bg-white/90 backdrop-blur-sm text-gray-600 hover:text-primary hover:bg-white rounded-full shadow-sm transition-colors"
            title="Toggle Visibility"
          >
            {(item as any).visibility === 'PRIVATE' ? (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
            ) : (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.542-7a9.956 9.956 0 012.223-3.592m3.122-2.223A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.542 7a10.05 10.05 0 01-4.132 5.411M15 12a3 3 0 00-3-3m0 0a2.99 2.99 0 00-2.12.88M12 9l0 0m0 0L4 17m8-8l8 8" />
              </svg>
            )}
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onEdit && onEdit(item);
            }}
            className="p-2 cursor-pointer bg-white/90 backdrop-blur-sm text-gray-600 hover:text-primary hover:bg-white rounded-full shadow-sm transition-colors"
            title="Edit"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete && onDelete(item);
            }}
            className="p-2 cursor-pointer bg-white/90 backdrop-blur-sm text-gray-600 hover:text-red-500 hover:bg-white rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-colors"
            title="Delete"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      )}

      {/* ── GRADIENT OVERLAY + TITLE ───────────────────────────────────────── */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent opacity-90">
        <div className="absolute bottom-0 left-0 right-0 p-3 sm:p-4 md:p-6">
          <p className="font-bold text-white text-sm sm:text-base md:text-lg lg:text-xl mb-1 sm:mb-2 drop-shadow-lg line-clamp-2">
            {item.title}
          </p>
          {item.description && (
            <p className="text-white/90 text-xs sm:text-sm md:text-base mb-2 sm:mb-4 line-clamp-1 sm:line-clamp-2 drop-shadow">
              {item.description}
            </p>
          )}
          <div className="flex items-center justify-between mt-2 sm:mt-4">
            <span className="text-white/70 text-[10px] sm:text-xs capitalize px-1.5 sm:px-2 py-0.5 sm:py-1 bg-white/20 rounded-full backdrop-blur-sm">
              {item.item_type.toLowerCase().replace('_', ' ')}
            </span>
            {!isPublicProfile && (
              <span className={`text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full font-semibold ${
                (item as any).visibility === 'PRIVATE'
                  ? 'bg-amber-100 text-amber-700'
                  : 'bg-green-100 text-green-700'
              }`}>
                {(item as any).visibility === 'PRIVATE' ? 'Private' : 'Public'}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PortfolioItemCard;