'use client';

import { useTranslations } from 'next-intl';
import { deleteProfileTag } from '@/services/profile';

interface Tag {
  id: string;
  tag_name: string;
}

interface TagsStepProps {
  tags: string[];
  tagInput: string;
  existingTags: Tag[];
  newTags: string[];
  profileId: string | null;
  onTagInputChange: (value: string) => void;
  onTagAdd: (tag: string) => void;
  onTagRemove: (index: number) => void;
  onExistingTagsUpdate: (tags: Tag[]) => void;
  onNewTagsUpdate: (tags: string[]) => void;
  onError: (error: string) => void;
}

export default function TagsStep({
  tags,
  tagInput,
  existingTags,
  newTags,
  profileId,
  onTagInputChange,
  onTagAdd,
  onTagRemove,
  onExistingTagsUpdate,
  onNewTagsUpdate,
  onError,
}: TagsStepProps) {
  const tComplete = useTranslations('completeProfile');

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
        onTagAdd(newTag);
        onTagInputChange('');
      }
    }
  };

  const handleTagRemove = async (index: number) => {
    const tagToRemove = tags[index];
    
    // Update UI immediately
    onTagRemove(index);
    
    // If it's a new tag, remove from newTags
    if (newTags.includes(tagToRemove)) {
      onNewTagsUpdate(newTags.filter(t => t !== tagToRemove));
    } else {
      // If it's an existing tag, delete it immediately via API
      const existingTag = existingTags.find(t => t.tag_name === tagToRemove);
      if (existingTag && profileId) {
        try {
          await deleteProfileTag(profileId, existingTag.id);
          onExistingTagsUpdate(existingTags.filter(t => t.id !== existingTag.id));
        } catch (error: any) {
          console.error('Error deleting tag:', existingTag.id, error);
          onError('Failed to delete tag. Please try again.');
          // Revert UI change on error - would need to add tag back
        }
      }
    }
  };

  return (
    <div className="space-y-6 mb-12 w-full">
      <div className="relative">
        <input
          type="text"
          placeholder={tComplete('tagsPlaceholder') || 'Type a tag and press Enter (max 5 tags)'}
          value={tagInput}
          onChange={(e) => onTagInputChange(e.target.value)}
          onKeyDown={handleKeyDown}
          className="w-full px-4 py-3 pr-12 border border-gray-200 rounded-full focus:outline-none focus:border-primary focus:ring-2 focus:ring-[#fff0f4]"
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
      {tags.length >= 5 && (
        <p className="text-sm text-gray-500">Maximum 5 tags reached</p>
      )}
      {tags.length === 0 && (
        <p className="text-sm text-gray-500">Tags are optional. You can skip this step.</p>
      )}
    </div>
  );
}
