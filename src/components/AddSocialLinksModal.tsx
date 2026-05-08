"use client"

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { X } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getProfileSocialLinks,
  addProfileSocialLinksBulk,
  deleteProfileSocialLink,
  SocialLink,
} from '@/services/profile';
import Loading from './Loading';

interface AddSocialLinksModalProps {
  isOpen: boolean;
  onClose: () => void;
  profileId: string;
}

export default function AddSocialLinksModal({ isOpen, onClose, profileId }: AddSocialLinksModalProps) {
  const t = useTranslations('profile.socialLinks');
  const tp = useTranslations('portfolio');
  const [linkInputs, setLinkInputs] = useState<Array<{ id?: string; url: string }>>([{ url: '' }]);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingLinkId, setDeletingLinkId] = useState<string | null>(null);
  const queryClient = useQueryClient();
const tr = useTranslations('resources');
  const { data: linksResponse, isLoading: isLoadingLinks } = useQuery({
    queryKey: ['profileSocialLinks', profileId],
    queryFn: async () => {
      const response = await getProfileSocialLinks(profileId);
      return response.data || [];
    },
    enabled: isOpen && !!profileId,
    staleTime: 1000 * 60 * 2, // 2 minutes
  });

  // Initialize link inputs when data loads
  useEffect(() => {
    if (linksResponse && isOpen) {
      const existingLinks = linksResponse.map((link: SocialLink) => ({
        id: link.id,
        url: link.profile_url || ''
      }));
      if (existingLinks.length > 0) {
        setLinkInputs(existingLinks);
      } else {
        setLinkInputs([{ url: '' }]);
      }
    }
  }, [linksResponse, isOpen]);

  // Reset state when modal closes
  useEffect(() => {
    if (!isOpen) {
      setLinkInputs([{ url: '' }]);
      setIsSaving(false);
      setDeletingLinkId(null);
    }
  }, [isOpen]);

  const existingLinks = linksResponse || [];

  const handleInputChange = (index: number, url: string) => {
    const newInputs = [...linkInputs];
    newInputs[index] = { ...newInputs[index], url };
    setLinkInputs(newInputs);
  };

  const handleAddInput = () => {
    setLinkInputs([...linkInputs, { url: '' }]);
  };

  const handleDeleteLink = async (index: number) => {
    const link = linkInputs[index];
    
    // If it's an existing link (has an ID), call the delete API
    if (link.id) {
      setDeletingLinkId(link.id);
      try {
        await deleteProfileSocialLink(profileId, link.id);
        
        // Invalidate queries to refresh data
        queryClient.invalidateQueries({ queryKey: ['profileSocialLinks', profileId] });
        queryClient.invalidateQueries({ queryKey: ['currentUserProfile'] });
        queryClient.invalidateQueries({ queryKey: ['profileCompleteness'] });
        
        // Remove from local state
        if (linkInputs.length > 1) {
          const newInputs = linkInputs.filter((_, i) => i !== index);
          setLinkInputs(newInputs);
        } else {
          setLinkInputs([{ url: '' }]);
        }
      } catch (error: any) {
        console.error('Error deleting social link:', error);
        alert(error.response?.data?.message || t('failedToDelete'));
      } finally {
        setDeletingLinkId(null);
      }
    } else {
      // If it's a new link (no ID), just remove it from the inputs
      if (linkInputs.length > 1) {
        const newInputs = linkInputs.filter((_, i) => i !== index);
        setLinkInputs(newInputs);
      } else {
        setLinkInputs([{ url: '' }]);
      }
    }
  };

  const handleSaveLinks = async () => {
    if (!profileId) return;

    // Only save new links (those without an ID)
    const newLinks = linkInputs
      .filter(link => !link.id && link.url.trim().length > 0)
      .map(link => link.url.trim());

    if (newLinks.length === 0) {
      // If all links are existing (already saved), just close the modal
      onClose();
      return;
    }

    setIsSaving(true);

    try {
      await addProfileSocialLinksBulk(profileId, {
        links: newLinks.map(url => ({ profile_url: url })),
      });

      // Invalidate queries to refresh data
      queryClient.invalidateQueries({ queryKey: ['profileSocialLinks', profileId] });
      queryClient.invalidateQueries({ queryKey: ['currentUserProfile'] });
      queryClient.invalidateQueries({ queryKey: ['profileCompleteness'] });
      
      onClose();
    } catch (error: any) {
      console.error('Error saving social links:', error);
      alert(error.response?.data?.message || t('failedToSave'));
    } finally {
      setIsSaving(false);
    }
  };

  // Check if at least one link exists
  const hasAtLeastOneLink = existingLinks.length > 0 ||
    linkInputs.some(link => link.url.trim().length > 0);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex-shrink-0 border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-gray-900 uppercase tracking-wider">{t('addSocialLinks')}</h2>
            <p className="text-sm text-gray-500 mt-1">{t('addSocialLinksDescription')}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {isLoadingLinks ? (
            <Loading message={tp('loadingSocialLinks')} size="sm" />
          ) : (
            <div className="space-y-4 py-2 md:py-6">
              {linkInputs.map((link, index) => {
                const isDeleting = deletingLinkId === link.id;
                return (
                  <div key={link.id ? `existing-${link.id}` : `new-${index}`} className="flex items-center gap-2">
                    <input
                      type="url"
                      placeholder={tr('urlPlaceholder')}
                      value={link.url}
                      onChange={(e) => handleInputChange(index, e.target.value)}
                      disabled={isSaving || isDeleting}
                      className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
                    />
                    {linkInputs.length > 1 && (
                      <button
                        onClick={() => handleDeleteLink(index)}
                        disabled={isSaving || isDeleting}
                        className="p-2 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        title={link.id ? t('delete') : t('remove')}
                      >
                        {isDeleting ? (
                          <svg className="w-5 h-5 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                          </svg>
                        ) : (
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        )}
                      </button>
                    )}
                  </div>
                );
              })}
              
              <button
                onClick={handleAddInput}
                disabled={isSaving}
                className="text-sm text-[#d81440] hover:text-primary font-medium flex items-center gap-2 disabled:opacity-50"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                {t('addAnotherLink')}
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 border-t border-gray-200 px-6 py-4 flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
          >
            {t('cancel')}
          </button>
          <button
            onClick={handleSaveLinks}
            disabled={isSaving || !linkInputs.some(link => link.url.trim().length > 0)}
            className="px-4 py-2 bg-[#d81440] text-white rounded-lg hover:bg-primary transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSaving ? t('saving') : t('saveLinks')}
          </button>
        </div>
      </div>
    </div>
  );
}

