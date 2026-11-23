"use client"

import { useState, useEffect, useCallback } from 'react';
import { X } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { addTagsBulk, deleteProfileTag, getProfileTags, TagItem } from '@/services/profile';

interface Tag {
  id: string;
  tag_name: string;
}

interface AddTagsModalProps {
  isOpen: boolean;
  onClose: () => void;
  profileId: string;
  existingTags?: string[];
}

export default function AddTagsModal({ isOpen, onClose, profileId, existingTags = [] }: AddTagsModalProps) {
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [existingTagsData, setExistingTagsData] = useState<Tag[]>([]);
  const [newTags, setNewTags] = useState<string[]>([]);
  const queryClient = useQueryClient();

  // Fetch existing tags
  const fetchExistingTags = useCallback(async () => {
    if (!profileId || !isOpen) return;

    try {
      const response = await getProfileTags(profileId);
      const tagsData = response.data || [];
      setExistingTagsData(tagsData);
      
      // Extract tag names
      const tagNames = tagsData.map(tag => tag.tag_name);
      setTags(tagNames);
      setNewTags([]);
    } catch (error) {
      console.error('Error fetching profile tags:', error);
    }
  }, [profileId, isOpen]);

  useEffect(() => {
    if (isOpen) {
      fetchExistingTags();
    } else {
      // Reset state when modal closes
      setTagInput('');
      setTags([]);
      setNewTags([]);
    }
  }, [isOpen, fetchExistingTags]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && tagInput.trim()) {
      e.preventDefault();
      handleAddTag();
    }
  };

  const handleAddTag = () => {
    if (tagInput.trim()) {
      const newTag = tagInput.trim().toLowerCase();
      if (tags.length < 5 && !tags.includes(newTag)) {
        setTags([...tags, newTag]);
        setNewTags(prev => [...prev, newTag]);
        setTagInput('');
      }
    }
  };

  const handleTagRemove = async (index: number) => {
    const tagToRemove = tags[index];
    
    // Update UI immediately
    const updatedTags = tags.filter((_, i) => i !== index);
    setTags(updatedTags);
    
    // If it's a new tag, remove from newTags
    if (newTags.includes(tagToRemove)) {
      setNewTags(newTags.filter(t => t !== tagToRemove));
    } else {
      // If it's an existing tag, delete it immediately via API
      const existingTag = existingTagsData.find(t => t.tag_name === tagToRemove);
      if (existingTag && profileId) {
        try {
          await deleteProfileTag(profileId, existingTag.id);
          setExistingTagsData(prev => prev.filter(t => t.id !== existingTag.id));
          // Invalidate queries to refresh data
          queryClient.invalidateQueries({ queryKey: ['profileTags', profileId] });
          queryClient.invalidateQueries({ queryKey: ['currentUserProfile'] });
        } catch (error: any) {
          console.error('Error deleting tag:', existingTag.id, error);
          // Revert UI change on error
          setTags(tags);
          alert('Failed to delete tag. Please try again.');
        }
      }
    }
  };

  // Add tags mutation
  const addTagsMutation = useMutation({
    mutationFn: async (tagsToAdd: TagItem[]) => {
      return await addTagsBulk(profileId, tagsToAdd);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profileTags', profileId] });
      queryClient.invalidateQueries({ queryKey: ['currentUserProfile'] });
      setTags([]);
      setNewTags([]);
      setTagInput('');
      onClose();
    },
  });

  const handleSave = () => {
    if (newTags.length > 0) {
      const tagItems: TagItem[] = newTags.map(tag => ({ tag_name: tag }));
      addTagsMutation.mutate(tagItems);
    } else {
      // No new tags to add, just close
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white rounded-lg max-w-lg w-full flex flex-col">
        {/* Header */}
        <div className="flex-shrink-0 border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold uppercase tracking-wider">Add Tags</h2>
            <p className="text-sm text-gray-500 mt-1">Add up to 5 tags to describe your profile</p>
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
          {/* Tag Input */}
          <div className="mb-4">
            <div className="relative">
              <input
                type="text"
                placeholder="Type a tag and press Enter (max 5 tags)"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={tags.length >= 5}
                className="w-full px-4 py-3 pr-12 border border-gray-200 rounded-full focus:outline-none focus:border-primary focus:ring-2 focus:ring-[#fff0f4] disabled:opacity-50"
              />
              <button
                onClick={handleAddTag}
                disabled={!tagInput.trim() || tags.length >= 5 || tags.includes(tagInput.trim().toLowerCase())}
                className="absolute right-2 top-1/2 transform -translate-y-1/2 px-4 py-1.5 bg-[#d81440] text-white rounded-full text-sm font-medium hover:bg-primary transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-primary"
                title={tags.length >= 5 ? 'Maximum 5 tags reached' : 'Add tag'}
              >
                Add
              </button>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              {tags.length}/5 tags
            </p>
          </div>

          {/* Selected Tags */}
          {tags.length > 0 && (
            <div className="mb-4">
              <p className="text-sm font-medium text-gray-700 mb-2">Selected Tags:</p>
              <div className="flex flex-wrap gap-2">
                {tags.map((tag, index) => (
                  <span
                    key={index}
                    className="px-3 py-1 bg-primary text-white rounded-full text-sm flex items-center gap-2"
                  >
                    {tag}
                    <button
                      onClick={() => handleTagRemove(index)}
                      className="hover:text-gray-200"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}

          {tags.length >= 5 && (
            <p className="text-sm text-gray-500 mb-4">Maximum 5 tags reached</p>
          )}
          {tags.length === 0 && (
            <p className="text-sm text-gray-500 mb-4">Tags are optional. You can skip this step.</p>
          )}
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 border-t border-gray-200 px-6 py-4 flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={newTags.length === 0 || addTagsMutation.isPending}
            className="px-4 py-2 bg-[#d81440] text-white rounded-lg hover:bg-primary transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {addTagsMutation.isPending ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}
