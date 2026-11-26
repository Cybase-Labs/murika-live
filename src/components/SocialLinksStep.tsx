'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { useQueryClient } from '@tanstack/react-query';
import { getProfileSocialLinks, addProfileSocialLinksBulk, deleteProfileSocialLink, SocialLink } from '@/services/profile';

interface SocialLinksStepProps {
  profileId: string | null;
  onValidationChange?: (isValid: boolean) => void;
}

export default function SocialLinksStep({ profileId, onValidationChange }: SocialLinksStepProps) {
  const t = useTranslations('profile');
  const queryClient = useQueryClient();
  const [linkInputs, setLinkInputs] = useState<Array<{ id?: string; url: string }>>([{ url: '' }]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deletingLinkId, setDeletingLinkId] = useState<string | null>(null);

  useEffect(() => {
    if (profileId) {
      loadData();
    }
  }, [profileId]);

  useEffect(() => {
    const savedLinks = linkInputs.filter(link => link.id && link.url.trim().length > 0);
    onValidationChange?.(savedLinks.length >= 2);
  }, [linkInputs, onValidationChange]);

  // Links are only saved when the user clicks the "Save Links" button

  const loadData = async () => {
    if (!profileId) return;

    try {
      setIsLoading(true);
      setError(null);
      const linksResponse = await getProfileSocialLinks(profileId);
      const existingLinks = linksResponse.data || [];
      
      // Initialize link inputs with existing links (track IDs)
      if (existingLinks.length > 0) {
        setLinkInputs(existingLinks.map((link: SocialLink) => ({
          id: link.id,
          url: link.profile_url || ''
        })));
      } else {
        setLinkInputs([{ url: '' }]);
      }
    } catch (error: any) {
      console.error('Error loading social links:', error);
      setError(error.response?.data?.message || 'Failed to load social links');
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (index: number, url: string) => {
    const newInputs = [...linkInputs];
    newInputs[index] = { ...newInputs[index], url };
    setLinkInputs(newInputs);
  };

  const handleAddInput = () => {
    setLinkInputs([...linkInputs, { url: '' }]);
  };

  const handleRemoveInput = async (index: number) => {
    const populatedCount = linkInputs.filter(link => link.url.trim()).length;
    if (linkInputs[index]?.url.trim() && populatedCount <= 2) {
      setError('Creative profiles must keep at least 2 social links.');
      return;
    }

    if (!profileId) {
      // Just remove from UI if no profileId
      if (linkInputs.length > 1) {
        const newInputs = linkInputs.filter((_, i) => i !== index);
        setLinkInputs(newInputs);
      }
      return;
    }

    const link = linkInputs[index];
    
    // If it's an existing link (has an ID), call the delete API
    if (link.id) {
      setDeletingLinkId(link.id);
      try {
        await deleteProfileSocialLink(profileId, link.id);
        
        // Invalidate queries to refresh data
        queryClient.invalidateQueries({ queryKey: ['profileSocialLinks', profileId] });
        queryClient.invalidateQueries({ queryKey: ['currentUserProfile'] });
        
        // Remove from local state
        if (linkInputs.length > 1) {
          const newInputs = linkInputs.filter((_, i) => i !== index);
          setLinkInputs(newInputs);
        } else {
          setLinkInputs([{ url: '' }]);
        }
      } catch (error: any) {
        console.error('Error deleting social link:', error);
        setError(error.response?.data?.message || 'Failed to delete social link. Please try again.');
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
      // If all links are existing (already saved), just reload to ensure we have latest data
      await loadData();
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      await addProfileSocialLinksBulk(profileId, {
        links: newLinks.map(url => ({ profile_url: url })),
      });
      
      // Invalidate queries to refresh data
      queryClient.invalidateQueries({ queryKey: ['profileSocialLinks', profileId] });
      queryClient.invalidateQueries({ queryKey: ['currentUserProfile'] });
      
      // Reload to get updated links with IDs
      await loadData();
    } catch (error: any) {
      console.error('Error saving social links:', error);
      setError(error.response?.data?.message || 'Failed to save social links');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 mb-12 w-full">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      <div className="space-y-4">
        <p className="text-sm text-gray-600">Add at least 2 social profiles. Platforms are detected automatically from their URLs.</p>
        {linkInputs.map((link, index) => {
          const isDeleting = deletingLinkId === link.id;
          return (
            <div key={link.id || index} className="flex items-center gap-2">
              <div className="flex-1">
                <input
                  type="url"
                  value={link.url}
                  onChange={(e) => handleInputChange(index, e.target.value)}
                  placeholder="https://twitter.com/username or https://instagram.com/username"
                  disabled={isSaving || isDeleting}
                  className="w-full px-4 py-3 border border-gray-200 rounded-full focus:outline-none focus:border-primary focus:ring-2 focus:ring-[#fff0f4] disabled:opacity-50"
                />
              </div>
              {linkInputs.length > 1 && (
                <button
                  onClick={() => handleRemoveInput(index)}
                  disabled={isSaving || isDeleting}
                  className="p-2 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  title={link.id ? "Delete" : "Remove"}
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
      </div>

      <div className="flex items-center justify-between">
        <button
          onClick={handleAddInput}
          className="text-sm text-[#d81440] hover:text-primary font-medium flex items-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Add another link
        </button>
        <button
          onClick={handleSaveLinks}
          disabled={isSaving || !linkInputs.some(link => !link.id && link.url.trim().length > 0)}
          className="px-6 py-2 bg-[#d81440] text-white rounded-full hover:bg-primary transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSaving ? 'Saving...' : 'Save Links'}
        </button>
      </div>
      {linkInputs.filter(link => link.url.trim()).length < 2 && (
        <p className="text-sm text-amber-700">{2 - linkInputs.filter(link => link.url.trim()).length} more social link{2 - linkInputs.filter(link => link.url.trim()).length === 1 ? '' : 's'} required.</p>
      )}
    </div>
  );
}

