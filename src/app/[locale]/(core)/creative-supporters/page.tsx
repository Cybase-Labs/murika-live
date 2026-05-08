'use client';

import React, { useEffect, useRef, useState, useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import axios from 'axios';
import { getAuthToken } from '@/services/auth';
import { X, Check, Building2, Users, Handshake, ArrowRight } from 'lucide-react';
import Masonry from 'react-masonry-css';
import { CardsGridSkeleton } from '@/components/common/skeleton';
import InteractiveBackground from '@/components/InteractiveBackground';
import { withAuth } from '@/hoc/withAuth';
import { useInfiniteQuery } from '@tanstack/react-query';
import FilterBar from '@/components/FilterBar';
import { SupporterMasonryCard } from '@/components/SupporterMasonryCard';
import { getStreamUrl } from '@/utils/portfolioHelpers';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

function CreativeSupportersPage() {
  const router = useRouter();
  const t = useTranslations('landing');

  const tm = useTranslations('marketPlace');
  const locale = useLocale();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showVerifiedOnly, setShowVerifiedOnly] = useState(false);
  const [availableSkills, setAvailableSkills] = useState<any[]>([]);
  const [selectedSkillIds, setSelectedSkillIds] = useState<string[]>([]);
  const [skillSearchTerm, setSkillSearchTerm] = useState('');
  const [showSkillDropdown, setShowSkillDropdown] = useState(false);
  const [filterType, setFilterType] = useState('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const skillDropdownRef = useRef<HTMLDivElement>(null);

  const breakpointColumnsObj = useMemo(
    () => (viewMode === 'grid' ? { default: 2, 1100: 2, 700: 1 } : { default: 4, 1100: 3, 700: 2 }),
    [viewMode]
  );

  useEffect(() => {
    const fetchSkills = async () => {
      try {
        const res = await axios.get(`${API_BASE_URL}/v1/skills/predefined`);
        setAvailableSkills(res?.data?.data || []);
      } catch (err) {
        console.error('Failed to fetch skills:', err);
      }
    };
    fetchSkills();
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (skillDropdownRef.current && !skillDropdownRef.current.contains(e.target as Node)) {
        setShowSkillDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    setIsLoggedIn(!!getAuthToken());
  }, [router]);

  const fetchSupporters = async ({ pageParam = 1 }) => {
    const response = await axios.get(`${API_BASE_URL}/v1/profiles/all`, {
      params: {
        limit: 8,
        page: pageParam,
        user_type: ['CREATIVE_SUPPORTER', 'CREATIVE_SUPPORTER_COMPANY'],
      },
      paramsSerializer: { indexes: null },
    });
    const data = response.data.data || [];
    return { portfolios: data, nextPage: data.length === 8 ? pageParam + 1 : undefined };
  };

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
  } = useInfiniteQuery({
    queryKey: ['supporters'],
    queryFn: fetchSupporters,
    getNextPageParam: (lastPage) => lastPage.nextPage,
    initialPageParam: 1,
  });

  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el) return;

    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && hasNextPage && !isFetchingNextPage) {
            fetchNextPage();
          }
        });
      },
      { root: null, rootMargin: '200px', threshold: 0 }
    );

    obs.observe(el);
    return () => obs.disconnect();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  const portfolios = data?.pages.flatMap((p) => p.portfolios) || [];

  const filteredPortfolios = useMemo(() => {
    let filtered = [...portfolios];
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (p) =>
          p.stage_name?.toLowerCase().includes(q) ||
          p.full_name?.toLowerCase().includes(q) ||
          p.official_name?.toLowerCase().includes(q) ||
          p.username?.toLowerCase().includes(q) ||
          p.short_bio?.toLowerCase().includes(q) ||
          p.bio?.toLowerCase().includes(q) ||
          p.company_name?.toLowerCase().includes(q)
      );
    }
    if (showVerifiedOnly) filtered = filtered.filter((p) => p.is_verified);
    if (selectedSkillIds.length > 0) {
      filtered = filtered.filter((p) => {
        const ids = (p.creative_skills || []).map((cs: any) => cs.skill?.id).filter(Boolean);
        return selectedSkillIds.some((id) => ids.includes(id));
      });
    }
    return filtered;
  }, [portfolios, searchQuery, showVerifiedOnly, selectedSkillIds]);

  const handleSearch = (query: string) => setSearchQuery(query.toLowerCase());
  const toggleSkill = (skillId: string) => {
    setSelectedSkillIds((prev) =>
      prev.includes(skillId) ? prev.filter((id) => id !== skillId) : [...prev, skillId]
    );
  };
  const clearFilters = () => {
    setSearchQuery('');
    setShowVerifiedOnly(false);
    setSelectedSkillIds([]);
    setSkillSearchTerm('');
  };

  // Helper functions for Hero Section
  const extractFileIdFromUrl = (url: string | null | undefined): string | null => {
    if (!url) return null;
    try {
      const match = url.match(/\/files\/([a-f0-9-]{36})(?:\/|$|\.)/i);
      if (match && match[1]) return match[1];
      const urlParts = url.split('/');
      const lastPart = urlParts[urlParts.length - 1];
      if (lastPart && /^[a-f0-9-]{36}$/i.test(lastPart)) return lastPart;
    } catch { }
    return null;
  };

  const displayProfilesForHero = useMemo(() => {
    // Pick real profiles if available, otherwise dummies
    const combined = portfolios.length > 0
      ? [...portfolios].sort(() => Math.random() - 0.5)
      : [];
    return combined.slice(0, 9);
  }, [portfolios]);

  // Get initials for profile fallback
  const getInitials = (name: string) => {
    if (!name) return 'S';
    return name
      .split(' ')
      .map((part) => part[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  // Fallback colors for profiles without images
  const fallbackColors = [
    'bg-[#fff0f4]',
    'bg-blue-500',
    'bg-purple-500',
    'bg-pink-500',
    'bg-indigo-500',
    'bg-teal-500'
  ];

  return (
    <div className="min-h-screen bg-white relative z-10 overflow-x-hidden pb-24 md:pb-0">
      <style jsx global>{`
        @keyframes orbit {
          from { transform: rotate(0deg) translateX(var(--orbit-radius)) rotate(0deg); }
          to { transform: rotate(360deg) translateX(var(--orbit-radius)) rotate(-360deg); }
        }
        .orbit-item {
          animation: orbit var(--orbit-duration) linear infinite;
        }
        .orbit-container {
          perspective: 1000px;
        }
        /* Mobile Radii */
        .orbit-item {
          --orbit-radius: 125px; /* Default for mobile */
        }
        .orbit-item-outer {
          --orbit-radius: 225px;
        }
        /* Desktop Radii */
        @media (min-width: 768px) {
          .orbit-item {
            --orbit-radius: 175px;
          }
          .orbit-item-outer {
            --orbit-radius: 275px;
          }
        }
      `}</style>
      {/* <div className="opacity-30">
        <InteractiveBackground />
      </div> */}

      {/* Hero Section - Split Layout */}
      <section className="relative min-h-[300px] lg:min-h-[450px] flex items-center px-8 lg:px-16 py-10 md:py-12 bg-white overflow-hidden">
        {/* <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -right-40 w-[500px] h-[500px] rounded-full bg-[#ffd9e4]/40 blur-3xl animate-pulse"></div>
          <div className="absolute top-1/2 -left-32 w-[420px] h-[420px] rounded-full bg-blue-100/30 blur-3xl animate-pulse" style={{ animationDelay: '1.5s' }}></div>
          <div className="absolute -bottom-20 right-1/3 w-[350px] h-[350px] rounded-full bg-[#ffd9e4]/30 blur-3xl"></div>

          <div className="absolute -top-8 -left-12 w-48 h-48 opacity-40">
            <Image src="/images/landing1.png" alt="" fill className="object-contain" unoptimized />
          </div>
          <div className="absolute -top-6 -right-16 w-56 h-56 opacity-35 hidden lg:block">
            <Image src="/images/landing1.png" alt="" fill className="object-contain" unoptimized />
          </div>
          <div className="absolute -bottom-4 -left-16 w-52 h-52 opacity-30 hidden md:block">
            <Image src="/images/purple.png" alt="" fill className="object-contain" unoptimized />
          </div>
          <div className="absolute -bottom-12 -right-8 w-48 h-48 opacity-35">
            <Image src="/images/landing2.png" alt="" fill className="object-contain" unoptimized />
          </div>
        </div> */}

        <div className="container mx-auto max-w-4xl relative z-10">
          <div className="flex flex-col items-center text-center">

            {/* Center Content */}
            <div className="max-w-3xl space-y-6 md:space-y-8">
              <div>
                <h1 className="text-4xl md:text-5xl lg:text-6xl mb-4 md:mb-5 uppercase">
                  <span className="block">{t('findJobHeroTitle')} </span>
                  <span className="text-primary font-blocklyn font-black tracking-wider"> {t('findJobHeroTitle1')}</span>
                </h1>
              </div>
              <p className='pb-2 md:pb-4'>
                {t('findJobSubtitle')}
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-5 md:gap-4 pt-2">
                <button
                  onClick={() => {
                    const section = document.querySelector('[data-section="supporters"]');
                    section?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className="w-full sm:w-auto px-8 py-4 bg-[#d81440] text-white rounded-2xl font-bold hover:bg-primary transition-all shadow-lg shadow-primary hover:shadow-primary flex items-center justify-center gap-2 group cursor-pointer"
                >
                  Explore Supporters
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </button>
                <Link href={`/${locale}/signup`} className="w-full sm:w-auto">
                  <button className="w-full px-8 py-4 bg-white text-gray-900 border border-[#f71849] rounded-2xl font-bold hover:bg-[#f71849] hover:text-white transition-all cursor-pointer">
                    Join our network
                  </button>
                </Link>
              </div>
            </div>

            {/* Orbit Section - Commented Out */}
            {/* 
            <div className="relative h-[400px] md:h-[500px] lg:h-[600px] flex items-center justify-center pt-10 lg:pt-0">
               <div className="absolute w-[250px] h-[250px] md:w-[350px] md:h-[350px] border border-dashed border-primary/20 rounded-full"></div>
               <div className="absolute w-[450px] h-[450px] md:w-[550px] md:h-[550px] border border-dashed border-primary/10 rounded-full"></div>
               
               <div className="absolute w-[200px] h-[200px] bg-primary/20 rounded-full blur-[80px] animate-pulse"></div>

               <div className="absolute inset-0 flex items-center justify-center orbit-container">
                  {displayProfilesForHero.map((profile, index) => {
                    const isOuter = index >= 4;
                    const duration = isOuter ? '45s' : '30s';
                    const delay = isOuter
                      ? `-${(index - 4) * 9}s`
                      : `-${(index % 4) * 7.5}s`;

                    const profileImageFileId = profile?.profile_image_file_id || extractFileIdFromUrl(profile?.profile_image_url);
                    const profileStreamUrl = profileImageFileId ? getStreamUrl(profileImageFileId) : null;
                    const profileImageSrc = profileStreamUrl || profile?.profile_image_url;
                    
                    const displayName = profile.stage_name || profile.company_name || profile.full_name || 'Supporter';
                    const initials = getInitials(displayName);
                    const fallbackColor = fallbackColors[index % fallbackColors.length];

                    return (
                      <div 
                        key={`${profile.id}-${index}`}
                        className={`absolute orbit-item ${isOuter ? 'orbit-item-outer' : ''}`}
                        style={{ 
                          '--orbit-duration': duration,
                          animationDelay: delay
                        } as any}
                      >
                        <Link 
                          href={`/${locale}/creative/${profile.username}`}
                          className="relative group pointer-events-auto block"
                        >
                          <div className={`w-12 h-12 md:w-16 md:h-16 rounded-full border-2 border-white shadow-xl overflow-hidden transition-all duration-300 group-hover:scale-125 group-hover:z-50 cursor-pointer flex items-center justify-center ${!profileImageSrc ? fallbackColor : 'bg-white'}`}>
                            {profileImageSrc ? (
                              <Image 
                                src={profileImageSrc} 
                                alt={displayName} 
                                fill 
                                className="object-cover" 
                                unoptimized 
                              />
                            ) : (
                              <span className="text-white font-bold text-xs md:text-sm">
                                {initials}
                              </span>
                            )}
                          </div>
                          <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 whitespace-nowrap bg-black/80 text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity z-[60]">
                            {displayName}
                          </div>
                        </Link>
                      </div>
                    );
                  })}
               </div>
            </div>
            */}

          </div>
        </div>
      </section>

      {/* List Section - same pattern as creatives */}
      <section className="px-8 lg:px-16" data-section="supporters">
        <div className="max-w-7xl mx-auto">
          <div className="mb-8">
            <div className="mb-2 flex items-center justify-between gap-3">
              <h2 className="text-3xl md:text-4xl tracking-wider font-semibold text-primary uppercase">{t('creativeSupportersPageTitle')}</h2>
              <div className="inline-flex rounded-full border border-gray-200 bg-white p-1">
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
                    viewMode === 'list' ? 'bg-primary text-white' : 'text-gray-600'
                  }`}
                >
                  List
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
                    viewMode === 'grid' ? 'bg-primary text-white' : 'text-gray-600'
                  }`}
                >
                  Grid
                </button>
              </div>
            </div>
            <p className="mb-6">{t('creativeSupportersPageSubtitle')}</p>

            <FilterBar
              filterSelectEnabled={true}
              filterSelectOptions={[
                { value: 'all', label: t('allCreatives') || 'All Creatives' },
                { value: 'verified', label: t('verifiedOnly') || 'Verified Only' },
              ]}
              filterSelectValue={filterType}
              onFilterSelectChange={setFilterType}
              searchEnabled={true}
              searchPlaceholder={t('searchPlaceholder')}
              searchValue={searchQuery}
              onSearchChange={(value) => setSearchQuery(value.toLowerCase())}
              skillsEnabled={true}
              availableSkills={availableSkills.map(skill => ({
                id: skill.id,
                name: skill.skill_name
              }))}
              selectedSkillIds={selectedSkillIds}
              onSkillToggle={toggleSkill}
              skillsLabel={t('selectedSkills') || 'Skills'}
              allDisciplinesLabel={t('eventsAllDisciplines') || 'All Disciplines'}
              searchSkillsPlaceholder={t('searchSkillsPlaceholder') || 'Search skills...'}
              noSkillsFoundText={t('noSkillsFound') || 'No skills found'}
              skillsSubLabel={t('selectToFilter')}
              onClearFilters={clearFilters}
              clearFiltersLabel={t('clearFilters')}
            />
          </div>

          {isLoading ? (
            <CardsGridSkeleton />
          ) : portfolios.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-gray-400 mb-4">
                <Building2 className="w-16 h-16 mx-auto" />
              </div>
              <p className="text-xl font-semibold text-gray-700 mb-2">{t('noProfilesFound')}</p>
            </div>
          ) : (
            <>
              <Masonry
                breakpointCols={breakpointColumnsObj}
                className="flex -ml-6 w-auto"
                columnClassName="pl-6 bg-clip-padding"
              >
                {filteredPortfolios.map((portfolio: any, index: number) => (
                  <SupporterMasonryCard
                    key={portfolio.id}
                    portfolio={portfolio}
                    locale={locale}
                    index={index}
                    viewMode={viewMode}
                  />
                ))}
              </Masonry>

              {portfolios.length > 0 && filteredPortfolios.length === 0 && (
                <div className="text-center py-12">
                  <p className="text-xl font-semibold text-gray-700 mb-2">{t('noProfilesFound')}</p>
                  <p className="text-gray-500">{t('tryAdjustingSearchOrFilters')}</p>
                </div>
              )}
            </>
          )}

          {hasNextPage && (
            <div className="flex justify-center mt-8 mb-4">
              <div ref={loadMoreRef} aria-hidden className="h-6 w-full max-w-md" />
            </div>
          )}

          {isFetchingNextPage && (
            <div className="flex justify-center items-center py-8">
              <div className="flex flex-col items-center gap-2">
                <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                <p className="text-sm text-gray-500">{t('loading') || 'Loading...'}</p>
              </div>
            </div>
          )}

          {!hasNextPage && portfolios.length > 0 && (
             <div className="text-center my-4 bg-[#d81440] rounded-xl w-fit mx-auto">
                <div className="text-[#fff0f4] text-sm flex items-center gap-2 px-1">
                  <div className="bg-[#f71849] font-bold w-2 h-2 rounded-full" />{' '}
                  {tm('noMoreOpportunities') || 'No more opportunities to load'}{' '}
                  <div className="bg-[#f71849] font-bold w-2 h-2 rounded-full" />
                </div>
              </div>
          )}
        </div>
      </section>
    </div>
  );
}

export default withAuth(CreativeSupportersPage);
