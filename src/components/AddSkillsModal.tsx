"use client"

import { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, Loader2 } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  getPredefinedSkills, 
  PredefinedSkill, 
  getProfileSkills, 
  deleteProfileSkill, 
  ProfileSkill,
  addSkillsBulk,
  SkillItem,
  addSkillToProfile
} from '@/services/profile';
import Loading from './Loading';

interface AddSkillsModalProps {
  isOpen: boolean;
  onClose: () => void;
  profileId: string;
  existingSkills?: string[];
  isClient?: boolean;
}

export default function AddSkillsModal({ isOpen, onClose, profileId, existingSkills = [], isClient = false }: AddSkillsModalProps) {
    // Pagination and suggestions state
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [hasMore, setHasMore] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [predefinedSkills, setPredefinedSkills] = useState<PredefinedSkill[]>([]);
  const [profileSkills, setProfileSkills] = useState<ProfileSkill[]>([]);
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();

  // Use React Query to fetch existing profile skills (prevents duplicate calls)
  const { data: profileSkillsData, isLoading: isLoadingProfileSkillsQuery } = useQuery({
    queryKey: ['profileSkills', profileId],
    queryFn: async () => {
      if (!profileId) return [];
      const response = await getProfileSkills(profileId);
      return response.data || [];
    },
    enabled: isOpen && !!profileId,
    staleTime: 1000 * 60 * 2, // 2 minutes
  });

  // Update local state when profile skills data changes OR when modal opens
  useEffect(() => {
    if (profileSkillsData && isOpen) {
      setProfileSkills(profileSkillsData);
      // Extract skill names from profile skills
      const skillNames = profileSkillsData.map(skill => {
        const name = skill.skill?.skill_name || skill.skill_name || '';
        return name;
      }).filter(Boolean);
      setSelectedSkills(skillNames);
    }
  }, [profileSkillsData, isOpen]);

  // Reset search state when modal closes (but keep selectedSkills for next open)
  useEffect(() => {
    if (!isOpen) {
      setSearchQuery('');
      setPredefinedSkills([]);
      setPage(1);
      setShowSuggestions(false);
    }
  }, [isOpen]);

  // Load all skills when field is focused
  const loadAllSkills = useCallback(async () => {
    setLoading(true);
    try {
      const response = await getPredefinedSkills();

      setPredefinedSkills(response.data || []);
      setTotalPages(1);
      setHasMore(false);
      setShowSuggestions(true);
    } catch (error) {
      console.error('Error fetching all skills:', error);
      setPredefinedSkills([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch predefined skills from API (when searching)
  const fetchSkills = useCallback(async (pageNum: number = 1, search: string = '') => {
    if (!search.trim()) {
      // If no search, load all skills
      await loadAllSkills();
      return;
    }

    setLoading(true);
    try {
      const response = await getPredefinedSkills(search);

      // API returns data as direct array
      setPredefinedSkills(response.data || []);
      setTotalPages(1);
      setHasMore(false);
      setShowSuggestions(true);
    } catch (error) {
      console.error('Error fetching skills:', error);
      setPredefinedSkills([]);
    } finally {
      setLoading(false);
    }
  }, [loadAllSkills]);

  // Search with debounce - wait longer for multi-word skills
  useEffect(() => {
    if (searchQuery.trim()) {
      // Calculate delay based on number of words (longer for multi-word skills)
      const wordCount = searchQuery.trim().split(/\s+/).length;
      const delay = wordCount > 1 ? 1000 : 800; // 1 second for multi-word, 800ms for single word

      const timer = setTimeout(() => {
        setPage(1);
        fetchSkills(1, searchQuery);
      }, delay);

      return () => clearTimeout(timer);
    } else if (showSuggestions) {
      // If suggestions are showing but no search query, reload all skills
      loadAllSkills();
    }
  }, [searchQuery, fetchSkills, loadAllSkills, showSuggestions]);


  // Filter skills based on search (for display)
  const filteredSkills = (predefinedSkills || []).filter(skill => {
    const skillName = skill.skill_name || '';
    return skillName.toLowerCase().includes(searchQuery.toLowerCase());
  });

  const addSkill = (skillName: string) => {
    const trimmed = skillName.trim();
    if (!trimmed) return;
    if (selectedSkills.includes(trimmed)) return;
    setSelectedSkills([...selectedSkills, trimmed]);
    setSearchQuery('');
    setShowSuggestions(true);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      e.preventDefault();
      addSkill(searchQuery);
    }
  };


  const removeSkill = async (skillName: string) => {
    // Update UI immediately (optimistic update)
    const updatedSkills = selectedSkills.filter(s => s !== skillName);
    setSelectedSkills(updatedSkills);

    // Check if it's a profile skill (has ID) and delete via API
    const profileSkill = profileSkills.find(skill => {
      const skillNameFromApi = skill.skill?.skill_name || skill.skill_name || '';
      return skillNameFromApi === skillName;
    });

    if (profileSkill && profileId) {
      try {
        await deleteProfileSkill(profileId, profileSkill.id);
        setProfileSkills(prev => prev.filter(s => s.id !== profileSkill.id));
        queryClient.invalidateQueries({ queryKey: ['profileSkills', profileId] });
        queryClient.invalidateQueries({ queryKey: ['currentUserProfile'] });
        queryClient.invalidateQueries({ queryKey: ['profileCompleteness'] });
      } catch (error: any) {
        setSelectedSkills(selectedSkills);
        alert('Failed to delete skill. Please try again.');
      }
    }
  };

  const loadMore = () => {
    if (hasMore && !loading && page < totalPages && searchQuery.trim()) {
      const nextPage = page + 1;
      setPage(nextPage);
      fetchSkills(nextPage, searchQuery);
    }
  };

  // Add skills mutation
  const addSkillsMutation = useMutation({
    mutationFn: async (skillsToAdd: string[]) => {
      // Separate predefined skills (by ID) and custom skills (by name)
      const skillItems: SkillItem[] = skillsToAdd.map(skillName => {
        // Check if it's a predefined skill
        const predefinedSkill = predefinedSkills.find(s => 
          (s.skill_name || '').toLowerCase() === skillName.toLowerCase()
        );
        
        if (predefinedSkill) {
          return { skill_id: predefinedSkill.id };
        } else {
          return { skill_name: skillName };
        }
      });

      // Use bulk add if multiple skills, otherwise use individual add
      if (skillItems.length > 0) {
        await addSkillsBulk(profileId, skillItems);
      }
    },
    onSuccess: () => {
      // Invalidate all related queries to refresh data
      queryClient.invalidateQueries({ queryKey: ['profileSkills', profileId] });
      queryClient.invalidateQueries({ queryKey: ['currentUserProfile'] });
      queryClient.invalidateQueries({ queryKey: ['profileCompleteness'] });
      setSelectedSkills([]);
      setSearchQuery('');
      onClose();
    },
  });

  const handleSave = () => {
    // Get only newly added skills (not in profileSkills)
    const existingSkillNames = profileSkills.map(skill => {
      return skill.skill?.skill_name || skill.skill_name || '';
    }).filter(Boolean);

    const newSkills = selectedSkills.filter(skillName => 
      !existingSkillNames.includes(skillName)
    );

    if (newSkills.length > 0) {
      addSkillsMutation.mutate(newSkills);
    } else {
      // No new skills to add, just close
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white rounded-lg max-w-2xl w-full flex flex-col">
        {/* Header */}
        <div className="flex-shrink-0 border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900 uppercase tracking-wider">
            Add {isClient ? 'Interests' : 'Skills'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content (make relative for dropdown layering) */}
        <div className="flex-1 overflow-y-auto p-6 relative">
          {/* Selected skills chips */}
          {selectedSkills.length > 0 && (
            <div className="mb-4">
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
          {/* Search Input */}
          <div className="relative mb-4" ref={dropdownRef}>
            <div className="pointer-events-none absolute left-3 top-0 bottom-0 flex items-center z-10">
              <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search skills or type to add a new one..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              onFocus={() => {
                setShowSuggestions(true);
                if (!searchQuery.trim()) {
                  loadAllSkills();
                }
              }}
              onBlur={() => {
                setTimeout(() => setShowSuggestions(false), 200);
              }}
              className="w-full pl-10 pr-4 py-3 border border-primary rounded-full focus:outline-none focus:border-primary focus:ring-2 focus:ring-[#fff0f4] transition-shadow"
              style={{ minHeight: 48 }}
            />
            {/* Suggestions Dropdown - rendered in a portal above modal footer to avoid being hidden */}
            {showSuggestions && typeof window !== 'undefined' && dropdownRef.current && createPortal(
              <div
                className="z-[200] w-full mt-2 bg-white rounded-lg shadow-lg max-h-60 overflow-y-auto"
                style={{
                  position: 'absolute',
                  left: dropdownRef.current.getBoundingClientRect().left + window.scrollX,
                  top: dropdownRef.current.getBoundingClientRect().bottom + window.scrollY,
                  width: dropdownRef.current.offsetWidth,
                }}
              >
                {loading ? (
                  <div className="p-4 text-center text-gray-500">Loading...</div>
                ) : filteredSkills.length > 0 ? (
                  <>
                    {filteredSkills.map((skill) => {
                      const skillName = skill.skill_name || '';
                      const isSelected = selectedSkills.includes(skillName);
                      return (
                        <button
                          key={skill.id}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            if (!isSelected) {
                              addSkill(skillName);
                            }
                          }}
                          className={`w-full text-left px-4 py-2 hover:bg-gray-100 transition-colors ${
                            isSelected ? 'bg-gray-50 text-gray-400 cursor-not-allowed' : 'text-black cursor-pointer'
                          }`}
                        >
                          {skillName}
                          {isSelected && <span className="ml-2 text-xs text-gray-400">(already added)</span>}
                        </button>
                      );
                    })}
                  </>
                ) : (
                  <div className="p-4">
                    <div className="text-gray-600 mb-2">No matching skills found.</div>
                    <button
                      type="button"
                      onClick={() => addSkill(searchQuery)}
                      className="w-full px-4 py-2 bg-[#d81440] text-white rounded-full hover:bg-primary transition-colors"
                    >
                      Add "{searchQuery}" as a new skill
                    </button>
                  </div>
                )}
              </div>,
              document.body
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 px-6 py-4 flex items-center justify-end gap-3 bg-white border-t border-gray-200 z-10">
          <button
            onClick={onClose}
            className="px-5 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 hover:border-gray-400 transition-all font-semibold flex items-center gap-2"
            disabled={addSkillsMutation.isPending}
          >
            <X className="w-4 h-4" />
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={addSkillsMutation.isPending}
            className="px-5 py-2.5 bg-gradient-to-r from-[#d81440] to-[#f71849] text-white rounded-lg hover:shadow-lg hover:scale-[1.02] transition-all font-semibold flex items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:scale-100"
          >
            {addSkillsMutation.isPending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Saving...
              </>
            ) : (
              'Save Changes'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
