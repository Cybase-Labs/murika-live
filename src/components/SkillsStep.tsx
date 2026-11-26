'use client';

import React, { useCallback, useEffect, useState, useRef } from 'react';
import { useTranslations } from 'next-intl';
import toast from 'react-hot-toast';
import { useClickOutside } from '@/hooks/useClickOutside';
import {
  getPredefinedSkillsPaginated,
  getProfileSkills,
  deleteProfileSkill,
  PredefinedSkill,
  ProfileSkill,
  WorkExperienceDto,
} from '@/services/profile';

interface SkillsStepProps {
  selectedSkills: string[];
  cvFileName: string;
  cvFile: File | null;
  resumeFileInfo?: { originalName: string; fileSize: number } | null;
  profileId: string | null;
  onSkillsChange: (skills: string[]) => void;
  onCvChange: (fileName: string, file: File | null, isPortfolio: boolean) => void;
  onCvDelete?: () => void;
  // Work Experience
  workExperiences?: WorkExperienceDto[];
  workExperienceErrors?: { workExperience?: string };
  onWorkExperienceChange?: (index: number, field: keyof WorkExperienceDto, value: string) => void;
  onAddWorkExperience?: () => void;
  onRemoveWorkExperience?: (index: number) => void;
}


// Inline radio prompt for CV/Portfolio selection (always visible, just sets a boolean)
export const CvPortfolioRadioPrompt = ({ value, setValue, isUploading }: { value: string; setValue: (v: string) => void; isUploading?: boolean }) => {
  return (
    <div className="my-4 p-4 border border-primary rounded-lg bg-pink-50 flex flex-col gap-3 items-start">
      <label className="font-semibold mb-2">Is this a CV or Portfolio document?</label>
      <div className="flex gap-6 mb-2">
        <label className="flex items-center gap-2">
          <input type="radio" name="cvPortfolioType" value="cv" checked={value === 'cv'} onChange={() => setValue('cv')} />
          CV
        </label>
        <label className="flex items-center gap-2">
          <input type="radio" name="cvPortfolioType" value="portfolio" checked={value === 'portfolio'} onChange={() => setValue('portfolio')} />
          Portfolio
        </label>
      </div>
      {isUploading && (
        <div className="flex items-center gap-2 mt-2">
          <svg className="w-5 h-5 animate-spin text-primary" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <span className="text-primary">Uploading...</span>
        </div>
      )}
    </div>
  );
};

export default function SkillsStep({
  selectedSkills = [],
  cvFileName,
  cvFile,
  resumeFileInfo,
  profileId,
  onSkillsChange,
  onCvChange,
  onCvDelete,
  workExperiences = [],
  workExperienceErrors,
  onWorkExperienceChange,
  onAddWorkExperience,
  onRemoveWorkExperience,
}: SkillsStepProps) {
  // --- Make resume upload truly optional: ---
  // If you have logic for disabling the Next button, ensure it does NOT require cvFileName or cvFile to be present.
  // If you have a parent component that disables Next, update its required fields accordingly.
  const t = useTranslations('completeProfile');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const observerTarget = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [cvPortfolioType, setCvPortfolioType] = useState<string>('cv');
  const [isUploadingCv, setIsUploadingCv] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [suggestedSkills, setSuggestedSkills] = useState<PredefinedSkill[]>([]);
  const [profileSkills, setProfileSkills] = useState<ProfileSkill[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Pagination State
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [initialLoadDone, setInitialLoadDone] = useState(false);

  // Close dropdown when clicking outside
  useClickOutside(dropdownRef, () => {
    setShowSuggestions(false);
  });

  // Use a ref to avoid re-creating fetchProfileSkills when onSkillsChange changes
  const onSkillsChangeRef = useRef(onSkillsChange);
  useEffect(() => {
    onSkillsChangeRef.current = onSkillsChange;
  }, [onSkillsChange]);

  // ----- Load skills already on the profile -----
  const fetchProfileSkills = useCallback(async () => {
    if (!profileId) {
      return;
    }

    try {
      const response = await getProfileSkills(profileId);
      const skillsFromApi = response.data || [];
      setProfileSkills(skillsFromApi);

      const names = skillsFromApi
        .map(s => {
          const skillName = s.skill?.skill_name || s.skill_name || '';
          return skillName;
        })
        .filter(Boolean);

      if (names.length) {
        onSkillsChangeRef.current(names);
      }
    } catch (error: any) {
      console.error('❌ Error fetching profile skills:', error);
      toast.error(t('failedToLoadSkills') || 'Failed to load skills');
    }
  }, [profileId]);

  useEffect(() => {
    if (profileId) {
      fetchProfileSkills();
    }
  }, [profileId, fetchProfileSkills]);

  // ----- Predefined skills (pagination) -----
  const fetchSkills = useCallback(async (pageNum: number, search: string, reset: boolean = false) => {
    if (!reset && !hasMore) return;

    setIsLoadingMore(true);
    try {
      const limit = 10;
      const response = await getPredefinedSkillsPaginated(
        pageNum,
        limit,
        search || undefined,
        true // Only active
      );

      const newSkills = response.data || [];
      const isLastPage = newSkills.length < limit;

      if (reset) {
        setSuggestedSkills(newSkills);
      } else {
        setSuggestedSkills(prev => {
          const existingIds = new Set(prev.map(s => s.id));
          const uniqueNew = newSkills.filter((s: PredefinedSkill) => !existingIds.has(s.id));
          return [...prev, ...uniqueNew];
        });
      }

      setHasMore(!isLastPage);
      setPage(pageNum);
    } catch (error) {
      console.error('Error fetching skills:', error);
      toast.error(t('failedToLoadSkills') || 'Failed to load skills');
    } finally {
      setIsLoadingMore(false);
      setInitialLoadDone(true);
    }
  }, [hasMore]);

  // Initial load or search
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setPage(1);
      setHasMore(true);
      fetchSkills(1, searchQuery, true);
    }, 400); // Debounce

    return () => clearTimeout(timeoutId);
  }, [searchQuery]);

  // Infinite scroll observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => {
        if (entries[0].isIntersecting && hasMore && !isLoadingMore && showSuggestions) {
          fetchSkills(page + 1, searchQuery, false);
        }
      },
      { threshold: 0.5 }
    );

    if (observerTarget.current) {
      observer.observe(observerTarget.current);
    }

    return () => {
      if (observerTarget.current) {
        observer.unobserve(observerTarget.current);
      }
    };
  }, [hasMore, isLoadingMore, page, searchQuery, showSuggestions, fetchSkills]);

  const addSkill = (skillName: string) => {
    const trimmed = skillName.trim();
    if (!trimmed) return;
    if (selectedSkills.includes(trimmed)) return;

    onSkillsChange([...selectedSkills, trimmed]);
    setSearchQuery('');
    setShowSuggestions(true);
    // Reset search to show all again
    setPage(1);
    fetchSkills(1, '', true);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      e.preventDefault();
      addSkill(searchQuery);
    }
  };

  const removeSkill = async (skillName: string) => {
    if (selectedSkills.length <= 3) {
      toast.error('Creative profiles must keep at least 3 skills');
      return;
    }
    const updated = selectedSkills.filter((s) => s !== skillName);
    onSkillsChange(updated);

    const fromApi = profileSkills.find((s) => {
      const name = s.skill?.skill_name || s.skill_name || '';
      return name === skillName;
    });

    if (fromApi && profileId) {
      try {
        await deleteProfileSkill(profileId, fromApi.id);
        setProfileSkills((prev) => prev.filter((s) => s.id !== fromApi.id));
      } catch (error) {
        console.error('Failed to delete profile skill:', error);
        // revert
        onSkillsChange(selectedSkills);
        toast.error(t('failedToRemoveSkill') || 'Failed to remove skill');
      }
    }
  };

  const handleFocus = () => {
    setShowSuggestions(true);
    if (suggestedSkills.length === 0 && !isLoadingMore && !initialLoadDone) {
      setPage(1);
      fetchSkills(1, searchQuery, true);
    }
  };

  // ----- CV handlers -----
  // Always allow upload, just use the radio value as isPortfolio
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setIsUploadingCv(true);
      try {
        if (typeof onCvChange === 'function') {
          await onCvChange(e.target.files[0].name, e.target.files[0], cvPortfolioType === 'portfolio');
        }
      } finally {
        setIsUploadingCv(false);
      }
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setIsUploadingCv(true);
      try {
        if (typeof onCvChange === 'function') {
          await onCvChange(e.dataTransfer.files[0].name, e.dataTransfer.files[0], cvPortfolioType === 'portfolio');
        }
      } finally {
        setIsUploadingCv(false);
      }
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  // ----- Render -----
  return (
    <>
      <div className="space-y-8 w-full">
        {/* Skills + CV */}
        <div className="space-y-6">
          <div>
            <p className="text-lg font-semibold text-gray-900 mb-2">{t('skills')}</p>
            <p className="text-sm text-gray-600">{t('addyourskills')} Add at least 3 skills.</p>
          </div>



          {/* Selected skills */}
          {(selectedSkills && selectedSkills.length > 0) && (
            <div>
              <p className="text-sm text-gray-600 mb-2 font-semibold">
                {t('selectedSkills') || 'Selected Skills:'}
              </p>
              <div className="flex flex-wrap gap-2">
                {selectedSkills.map((skill) => (
                  <span
                    key={skill}
                    className="px-3 py-1 bg-primary text-white rounded-full text-sm flex items-center gap-2"
                  >
                    {skill}
                    <button type="button" onClick={() => removeSkill(skill)} className="hover:text-gray-200">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}
          {/* Search input */}
          <div className="relative" ref={dropdownRef}>
            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              onFocus={handleFocus}
              onClick={() => setShowSuggestions(true)}
              placeholder={t('searchPlaceholder') || 'Search skills or type to add a new one...'}
              className="w-full pl-12 pr-12 py-3 border border-gray-200 rounded-full focus:outline-none focus:border-primary focus:ring-2 focus:ring-[#fff0f4]"
            />

            {/* Suggestions */}
            {showSuggestions && (
              <div className="absolute z-20 w-full mt-2 bg-white rounded-lg shadow-lg max-h-60 overflow-y-auto">
                {suggestedSkills.length > 0 ? (
                  <>
                    {suggestedSkills.map((skill) => {
                      const label = (skill as any).skill_name || (skill as any).name || '';
                      if (!label) return null;
                      const isSelected = selectedSkills.includes(label);
                      return (
                        <button
                          key={skill.id}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            if (isSelected) {
                              removeSkill(label);
                            } else {
                              addSkill(label);
                            }
                          }}
                          className="w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors border-b border-gray-50 last:border-none"
                        >
                          <div className="flex items-center gap-3">
                            <input
                              type="checkbox"
                              readOnly
                              checked={isSelected}
                              className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-[#582898]"
                            />
                            <span className="font-medium text-black text-sm flex-1">{label}</span>
                            {isSelected && (
                              <span className="text-xs text-gray-400">({t('alreadyAdded')})</span>
                            )}
                          </div>
                        </button>
                      );
                    })}

                    <div ref={observerTarget} className="h-10 flex items-center justify-center p-2 text-xs text-gray-400">
                      {isLoadingMore ? (
                        <div className="flex items-center gap-2">
                          <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          <span>Loading more...</span>
                        </div>
                      ) : hasMore ? (
                        <span>Scroll for more</span>
                      ) : (
                        <span>No more skills</span>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="p-4">
                    {isLoadingMore ? (
                      <div className="p-4 text-center text-gray-500">Loading...</div>
                    ) : (
                      <>
                        <div className="text-gray-600 mb-2">{t('noMatchingSkillsFound')}</div>
                        <button
                          type="button"
                          onClick={() => addSkill(searchQuery)}
                          className="w-full px-4 py-2 bg-[#d81440] text-white rounded-full hover:bg-primary transition-colors"
                        >
                          {t('add')} "{searchQuery}" {t('asnewskill')}
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Inline radio prompt for CV/Portfolio selection (always visible) */}
          <CvPortfolioRadioPrompt value={cvPortfolioType} setValue={setCvPortfolioType} isUploading={isUploadingCv} />

          {/* CV upload (optional) */}
          <div className="space-y-4">
            <div
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              className="border border-gray-200 rounded-4xl p-4 text-center transition-colors cursor-pointer relative"
            >
              <input
                id="cv-upload"
                type="file"
                accept=".pdf,.doc,.docx"
                className="hidden"
                onChange={handleFileChange}
              />
              <label htmlFor="cv-upload" className="cursor-pointer">
                <div className="flex flex-col items-center gap-4">
                  <div className="relative">
                    <svg
                      className="w-16 h-16 text-gray-400"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                    <div className="absolute -top-2 -right-2 w-8 h-8 bg-gradient-to-br from-[#ff5c86] via-pink-500 to-purple-500 rounded opacity-50" />
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-gray-500 mb-1 italic">(Optional)</p>
                    {cvFileName || resumeFileInfo ? (
                      <div>
                        <p className="text-gray-900 text-sm font-semibold">
                          {cvFileName || resumeFileInfo?.originalName || 'Resume'}
                        </p>
                        {(resumeFileInfo?.fileSize || cvFile?.size) && (
                          <p className="text-gray-500 text-xs mt-1">
                            {(((resumeFileInfo?.fileSize || cvFile?.size || 0) as number) / 1024).toFixed(1)} KB
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="text-gray-600 text-sm">
                        {t('cvUploadText') || 'Drag and drop your CV here or click to upload'}
                      </p>
                    )}
                  </div>
                </div>
              </label>
            </div>
            {cvFileName && onCvDelete && (
              <button
                type="button"
                onClick={onCvDelete}
                className="text-sm text-red-600 hover:text-red-800 underline"
              >
                {t('removeCv') || 'Remove CV'}
              </button>
            )}
          </div>
        </div>

        {/* Work Experience (simple list layout, already handled by parent when saving) */}
        {onWorkExperienceChange && onAddWorkExperience && onRemoveWorkExperience && (
          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-1">{t('workExperience')}</h3>
              <p className="text-sm text-gray-600">{t('addYourWorkExperienceHistory')}</p>
            </div>

            {workExperienceErrors?.workExperience && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                {workExperienceErrors.workExperience}
              </div>
            )}

            <div className="space-y-4">
              {workExperiences.map((exp, index) => (
                <div key={exp.id || `exp-${index}`} className="border border-gray-200 rounded-lg p-4 bg-white">
                  <div className="flex items-start justify-between mb-3">
                    <h4 className="text-xl font-medium text-gray-900 uppercase tracking-wider">
                      {exp.job_title || 'New Work Experience'}
                    </h4>
                    {workExperiences.length > 1 && onRemoveWorkExperience && (
                      <button
                        type="button"
                        onClick={() => onRemoveWorkExperience(index)}
                        className="text-red-600 hover:text-red-800 text-sm font-medium"
                      >
                        {t('remove')}
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        {t('jobTitle')} <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={exp.job_title || ''}
                        onChange={(e) =>
                          onWorkExperienceChange && onWorkExperienceChange(index, 'job_title', e.target.value)
                        }
                        placeholder="e.g., Software Engineer"
                        className="w-full px-4 py-3 border border-gray-200 rounded-full focus:outline-none focus:border-primary focus:ring-2 focus:ring-[#582898]"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        {t('company')} <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={exp.company || ''}
                        onChange={(e) =>
                          onWorkExperienceChange && onWorkExperienceChange(index, 'company', e.target.value)
                        }
                        placeholder="e.g., Tech Company Inc."
                        className="w-full px-4 py-3 border border-gray-200 rounded-full focus:outline-none focus:border-primary focus:ring-2 focus:ring-[#582898]"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        {t('startDate')} <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="date"
                        value={exp.start_date || ''}
                        onChange={(e) =>
                          onWorkExperienceChange && onWorkExperienceChange(index, 'start_date', e.target.value)
                        }
                        className="w-full px-4 py-3 border border-gray-200 rounded-full focus:outline-none focus:border-primary focus:ring-2 focus:ring-[#582898]"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        {t('endDate')} <span className="text-gray-400 text-xs">(Optional)</span>
                      </label>
                      <input
                        type="date"
                        value={exp.end_date || ''}
                        onChange={(e) =>
                          onWorkExperienceChange && onWorkExperienceChange(index, 'end_date', e.target.value)
                        }
                        className="w-full px-4 py-3 border border-gray-200 rounded-full focus:outline-none focus:border-primary focus:ring-2 focus:ring-[#582898]"
                      />
                    </div>
                  </div>

                  <div className="mt-3">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      {t("description")} <span className="text-gray-400 text-xs">(Optional)</span>
                    </label>
                    <textarea
                      value={exp.description || ''}
                      onChange={(e) =>
                        onWorkExperienceChange && onWorkExperienceChange(index, 'description', e.target.value)
                      }
                      rows={3}
                      placeholder={t('jobDescriptionPlaceholder')}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#582898] resize-none"
                    />
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={onAddWorkExperience}
              className="w-full py-2 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-primary hover:text-primary transition-colors font-medium"
            >
              + {t('addWorkExperience')}
            </button>
          </div>
        )}
      </div>
    </>
  );
}
