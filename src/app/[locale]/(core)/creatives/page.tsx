'use client'

import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useTranslations, useLocale } from 'next-intl'
import axios from 'axios'
import { getAuthToken } from '@/services/auth'
import { Zap, X, Check } from 'lucide-react'
import Masonry from 'react-masonry-css'
import { CardsGridSkeleton } from '@/components/common/skeleton'
import InteractiveBackground from '@/components/InteractiveBackground'
import { withAuth } from '@/hoc/withAuth'
import { useInfiniteQuery } from '@tanstack/react-query'
import FilterBar from '@/components/FilterBar'
import { getStreamUrl } from '@/utils/portfolioHelpers'
import { CREATIVES_CARD_COLORS } from '@/constants/creativeCardColors'
import { ProfessionalCategory } from '@/services/categories.service'

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL
const FILE_BASE_URL = process.env.NEXT_PUBLIC_API_FILE_URL

const INITIAL_FETCH_LIMIT = 20
const INITIAL_DISPLAY_COUNT = 12
const DISPLAY_COUNT_INCREMENT = 12

interface ProfessionalTitle {
  id: string
  title_name: string
  description?: string | null
  category_id?: string
  is_active?: boolean
  created_at?: string
  updated_at?: string
}

interface Portfolio {
  id: string
  user_id?: string
  profile_picture?: string
  full_name?: string
  bio?: string
  portfolio_items?: any[]
  stage_name?: string
  username?: string
  short_bio?: string
  profile_image_url?: string
  profile_image_file_id?: string
  user_type?: string
  is_verified?: boolean
  title?: string
  professional_titles?: ProfessionalTitle[],
  professional_categories?: ProfessionalCategory[],
  work_experience?: any[]
  creative_skills?: Array<{
    id: string
    skill: {
      id: string
      skill_name: string
    }
  }>
  banner_image_url?: string
  banner_image_file_id?: string
}

// Helper function to get skill colors
const getSkillColor = (skillName: string) => {
  const colors = [
    { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
    { bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200' },
    { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' },
    { bg: 'bg-pink-50', text: 'text-pink-700', border: 'border-pink-200' },
    { bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200' },
    { bg: 'bg-yellow-50', text: 'text-yellow-700', border: 'border-yellow-200' },
    { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200' },
    { bg: 'bg-teal-50', text: 'text-teal-700', border: 'border-teal-200' },
  ]

  const hash = skillName.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)
  return colors[hash % colors.length]
}

// Card image with initials fallback on load error (same as HomeClient portfolios section)
function CreativeCardImage({
  portfolio,
  profileImageSrc,
  gradient,
}: {
  portfolio: Portfolio
  profileImageSrc: string
  gradient: string
}) {
  const [imageLoadFailed, setImageLoadFailed] = useState(false)
  const initials = (
    portfolio?.stage_name?.trim?.().split(/\s+/).map((n: string) => n[0]).join('').slice(0, 2) ||
    portfolio?.full_name?.trim?.().split(/\s+/).map((n: string) => n[0]).join('').slice(0, 2) ||
    '?'
  ).toUpperCase()
  if (!profileImageSrc || imageLoadFailed) {
    return (
      <div className={`w-full h-[240px] flex items-center justify-center text-white text-5xl font-bold bg-gradient-to-br ${gradient}`}>
        {initials}
      </div>
    )
  }
  return (
    <img
      src={profileImageSrc}
      alt={portfolio.stage_name || ''}
      className="w-full h-auto block"
      onError={() => setImageLoadFailed(true)}
    />
  )
}

function CreativesPage() {
  const router = useRouter()
  const t = useTranslations('landing')
  const tm = useTranslations('marketPlace')
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [shuffledPortfolios, setShuffledPortfolios] = useState<Portfolio[]>([])
  const locale = useLocale()

  // Filter states
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('')
  const [filterType, setFilterType] = useState('all')
  const [availableSkills, setAvailableSkills] = useState<any[]>([])
  const [selectedSkillIds, setSelectedSkillIds] = useState<string[]>([])
  const [visibleCount, setVisibleCount] = useState(INITIAL_DISPLAY_COUNT)
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list')

  const breakpointColumnsObj = useMemo(
    () => (viewMode === 'grid' ? { default: 2, 1100: 2, 700: 1 } : { default: 4, 1100: 3, 700: 2 }),
    [viewMode]
  )

  // Fetch available skills
  useEffect(() => {
    const fetchSkills = async () => {
      try {
        const response = await axios.get(`${API_BASE_URL}/v1/skills/predefined`)
        setAvailableSkills(response?.data?.data || [])
      } catch (err) {
        console.error('Failed to fetch skills:', err)
      }
    }
    fetchSkills()
  }, [])

  const toggleSkill = (skillId: string) => {
    setSelectedSkillIds(prev =>
      prev.includes(skillId)
        ? prev.filter(id => id !== skillId)
        : [...prev, skillId]
    )
  }

  const clearFilters = () => {
    setSearchQuery('')
    setFilterType('all')
    setSelectedSkillIds([])
  }

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery.trim())
    }, 350)
    return () => clearTimeout(timeoutId)
  }, [searchQuery])

  // Helper function to extract file ID from URL
  const extractFileIdFromUrl = (url: string | null | undefined): string | null => {
    if (!url) return null
    try {
      const match = url.match(/\/files\/([a-f0-9-]{36})(?:\/|$|\.)/i)
      if (match && match[1]) {
        return match[1]
      }
      const urlParts = url.split('/')
      const lastPart = urlParts[urlParts.length - 1]
      if (lastPart && /^[a-f0-9-]{36}$/i.test(lastPart)) {
        return lastPart
      }
    } catch {
      return null
    }
    return null
  }

  useEffect(() => {
    const token = getAuthToken()
    setIsLoggedIn(!!token)
  }, [router])

  const fetchPortfolios = async ({ pageParam = 1 }: { pageParam?: number }) => {
    const response = await axios.get(`${API_BASE_URL}/v1/profiles/all`, {
      params: {
        limit: INITIAL_FETCH_LIMIT,
        page: pageParam,
        user_type: ['CREATIVE_ARTIST'],
        ...(debouncedSearchQuery ? { search: debouncedSearchQuery } : {}),
      },
      paramsSerializer: {
        indexes: null
      }
    })
    const data = response.data.data || []
    return {
      portfolios: data,
      nextPage: data.length === INITIAL_FETCH_LIMIT ? pageParam + 1 : undefined,
    }
  }

  const {
    data,
    isLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ['portfolios', debouncedSearchQuery],
    queryFn: fetchPortfolios,
    getNextPageParam: (lastPage) => lastPage.nextPage,
    initialPageParam: 1,
  })

  const portfolios = data?.pages.flatMap((page) => page.portfolios) ?? []

  useEffect(() => {
    setVisibleCount(INITIAL_DISPLAY_COUNT)
  }, [searchQuery, filterType, selectedSkillIds])

  const observerTarget = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (portfolios.length > 0 && shuffledPortfolios.length === 0) {
      setShuffledPortfolios([...portfolios].sort(() => Math.random() - 0.5))
    }
  }, [portfolios, shuffledPortfolios.length])

  const filteredPortfolios = useMemo(() => {
    let filtered = [...portfolios]

    // Apply filter type
    if (filterType === 'verified') {
      filtered = filtered.filter(portfolio => portfolio.is_verified)
    } else if (filterType === 'portfolio') {
      filtered = filtered.filter(portfolio =>
        portfolio.portfolio_items && portfolio.portfolio_items.length > 0
      )
    } else if (filterType === 'experience') {
      filtered = filtered.filter(portfolio =>
        portfolio.work_experience && portfolio.work_experience.length > 0
      )
    }

    if (selectedSkillIds.length > 0) {
      filtered = filtered.filter(portfolio => {
        if (!portfolio.creative_skills || !Array.isArray(portfolio.creative_skills)) {
          return false
        }

        const profileSkillIds = portfolio.creative_skills
          .map((cs: any) => cs.skill?.id)
          .filter(Boolean)

        return selectedSkillIds.some(selectedId =>
          profileSkillIds.includes(selectedId)
        )
      })
    }

    return filtered
  }, [portfolios, filterType, selectedSkillIds])

  const hasMoreFromCache = visibleCount < filteredPortfolios.length
  const hasShownAllLoaded = visibleCount >= filteredPortfolios.length && filteredPortfolios.length > 0
  const shouldFetchNextPage =
    hasShownAllLoaded &&
    portfolios.length >= INITIAL_FETCH_LIMIT &&
    hasNextPage &&
    !isFetchingNextPage

  useEffect(() => {
    if (!observerTarget.current) return
    const el = observerTarget.current
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting) return
        if (hasMoreFromCache && !isLoading) {
          setVisibleCount((prev) =>
            Math.min(prev + DISPLAY_COUNT_INCREMENT, filteredPortfolios.length)
          )
          return
        }
        if (shouldFetchNextPage) {
          fetchNextPage()
        }
      },
      { root: null, rootMargin: '100px', threshold: 0.1 }
    )
    observer.observe(el)
    return () => observer.unobserve(el)
  }, [
    hasMoreFromCache,
    shouldFetchNextPage,
    isLoading,
    filteredPortfolios.length,
    portfolios.length,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  ])

  const handleNavigation = (path: string) => {
    const publicRoutes = ['/resource-learning', '/jobs-and-opportunities', '/resources', '/creative']
    const isPublicRoute = publicRoutes.some(route => path.includes(route))

    if (isPublicRoute || isLoggedIn) {
      router.push(path)
    } else {
      router.push(`/${locale}/signup`)
    }
  }

  return (
    <div className="relative z-10 min-h-screen bg-white pb-24 md:pb-0">
      {/* <InteractiveBackground /> */}

      {/* Hero Section */}
      <section className="relative px-8 lg:px-16 py-4 overflow-hidden">
        {/* <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/8 w-px h-full bg-gray-200" />
          <div className="absolute top-0 left-2/8 w-px h-full bg-gray-200" />
          <div className="absolute top-0 left-3/8 w-px h-full bg-gray-200" />
          <div className="absolute top-0 left-4/8 w-px h-full bg-gray-200" />
          <div className="absolute top-0 left-5/8 w-px h-full bg-gray-200" />
          <div className="absolute top-0 left-6/8 w-px h-full bg-gray-200" />
          <div className="absolute top-7/8 left-0 w-full h-px bg-gray-200" />
          <div className="absolute top-8/8 left-0 w-full h-px bg-gray-200" />
        </div> */}

        {/* Decorative shapes */}
        {/* <div className="hidden md:block absolute top-7 left-20 w-32 h-32 opacity-20">
          <img src="/images/purple.png" alt="" />
        </div>
        <div className="absolute top-7 left-1/3 w-32 h-32 opacity-20">
          <img src="/images/orange.png" alt="" />
        </div>
        <div className="absolute bottom-20 left-1/3 w-32 h-32 opacity-50">
          <img src="/images/triangle.png" alt="" />
        </div> */}

        <div className="w-full lg:max-w-7xl mx-auto relative">
          {(() => {
            const displayProfiles = [...shuffledPortfolios]
            const dummyProfiles = [
              { id: 'dummy-1', stage_name: 'Martin G.', title: 'Data Scientist', profile_image_url: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQq1R5ELTU-QgMVn3WuesY7zROd0JIZ_rpzMg&s" },
              { id: 'dummy-2', stage_name: 'Konstantin V.', title: 'Sr. Web Designer', profile_image_url: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRjcrxEeTk65aM_dz-gXTryIWUA_oJ1mdHCbQ&s" },
              { id: 'dummy-3', stage_name: 'Mike R.', title: 'Lead Software Engineer', profile_image_url: "https://wordpress.wbur.org/wp-content/uploads/2020/07/Emmanuel-1000x776.jpg" },
              { id: 'dummy-4', stage_name: 'Jane S.', title: 'AI Engineer', profile_image_url: "https://img.freepik.com/free-photo/portrait-happy-young-woman_23-2149309250.jpg?semt=ais_hybrid&w=740&q=80" },
              { id: 'dummy-5', stage_name: 'Vanessa J.', title: 'Virtual Assistant', profile_image_url: "https://img.freepik.com/free-photo/portrait-happy-young-woman_23-2149309250.jpg?semt=ais_hybrid&w=740&q=80" },
              { id: 'dummy-6', stage_name: 'Fernando B.', title: 'Sr. Product Manager', profile_image_url: "https://img.freepik.com/free-photo/handsome-man-smiling-happy-face-portrait-close-up_53876-139608.jpg?semt=ais_hybrid&w=740&q=80" },
            ]

            // while (displayProfiles.length < 6) {
            //   displayProfiles.push(dummyProfiles[displayProfiles.length])
            // }

            const profilesToShow = displayProfiles.slice(0, 4)
            const positions = [
              'absolute top-0 left-8 sm:left-8 hidden md:block',
              'absolute top-0 right-8 sm:right-8 hidden md:block',
              // 'absolute top-1/3 left-0 md:left-0 hidden lg:block',
              'absolute bottom-4 lg:bottom-12 left-8 sm:left-0 hidden md:block',
              'absolute bottom-4 lg:bottom-12 right-8 sm:right-0 hidden md:block',
              // 'absolute top-1/3 right-0 md:right-0 hidden lg:block',
            ]

            return profilesToShow.map((portfolio, index) => {
              const profileImageFileId = portfolio?.profile_image_file_id || extractFileIdFromUrl(portfolio?.profile_image_url)
              const profileStreamUrl = profileImageFileId ? getStreamUrl(profileImageFileId) : null
              const profileImageSrc = profileStreamUrl || portfolio?.profile_image_url || ''
              const bandColor =
                portfolio.professional_categories?.[0]?.category_color ??
                (portfolio as Portfolio & { category_color?: string }).category_color ??
                CREATIVES_CARD_COLORS[index % CREATIVES_CARD_COLORS.length]

              return (
                <div key={portfolio.id} className={`${positions[index]} z-10`}>
                  <div className="rounded-2xl shadow-lg p-4 w-40 hover:shadow-xl transition-shadow" style={{ backgroundColor: bandColor }}>
                    <div className="flex flex-col items-center text-center">
                      <div className="w-16 h-16 rounded-full overflow-hidden bg-gradient-to-br from-gray-200 to-gray-300 flex items-center justify-center mb-3">
                        {profileImageSrc ? (
                          <Image
                            src={profileImageSrc}
                            alt={portfolio.stage_name || ''}
                            width={64}
                            height={64}
                            unoptimized={true}
                            className="object-cover w-full h-full"
                          />
                        ) : (
                          <span className="text-white font-bold text-xl">
                            {portfolio?.stage_name?.split(' ').map((n: any) => n[0]).join('') || ''}
                          </span>
                        )}
                      </div>
                      <p className="font-medium text-white text-sm mb-1">
                        {portfolio.stage_name || portfolio.full_name}
                      </p>
                      <p className="text-xs text-white line-clamp-1">
                        {portfolio?.professional_titles?.[0]?.title_name || portfolio?.title || 'Creative Professional'}
                      </p>
                    </div>
                  </div>
                </div>
              )
            })
          })()}

          {/* Center Content */}
          <div className="flex justify-center items-center min-h-[500px] md:min-h-[400px] relative z-10">
            <div className="text-center max-w-3xl px-4">
              <h1 className="text-1xl md:text-2xl lg:text-3xl text-gray-900 mt-12 lg:mt-0 mb-6 w-full md:max-w-2xl uppercase">
                <span className="block ">{t('creativeHeroTitle')} </span>

                {/* <span className="text-primary font-blocklyn font-black tracking-wider"> {t('creativeHeroTitle2')}</span> */}

              </h1>
              <p className="text-sm mb-8 lg:max-w-2xl mx-auto">
                {t('creativeSubtitle')}
              </p>

              <div className="flex justify-center gap-4">
                <Link href={`/${locale}/signup`}>
                  <button className="px-8 py-4 bg-primary cursor-pointer text-white rounded-lg hover:bg-green-700 transition-colors font-semibold">
                    {t('createProfile')}
                  </button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Portfolio Section */}
      <section className="px-8 lg:px-16">
        <div className="max-w-7xl mx-auto">
          <div className="mb-8">
            <div className="mb-2 flex items-center justify-between gap-3">
              <h1 className="text-3xl md:text-4xl tracking-wider font-semibold text-primary uppercase">
                {t('creativesPageTitle')}
              </h1>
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
            <p className="mb-6">{t('creativesPageSubtitle')}</p>

            <FilterBar
              // Filter Select (before search)
              filterSelectEnabled={true}
              filterSelectOptions={[
                { value: 'all', label: t('allCreatives') || 'All Creatives' },
                { value: 'verified', label: t('verifiedOnly') || 'Verified Only' },
                { value: 'portfolio', label: t('withPortfolio') || 'With Portfolio' },
                { value: 'experience', label: t('withExperience') || 'With Experience' },
              ]}
              filterSelectValue={filterType}
              onFilterSelectChange={setFilterType}

              // Search
              searchEnabled={true}
              searchPlaceholder={t('searchPlaceholder')}
              searchValue={searchQuery}
              onSearchChange={(value) => setSearchQuery(value.toLowerCase())}

              // Skills
              skillsEnabled={true}
              availableSkills={availableSkills.map(skill => ({
                id: skill.id,
                name: skill.skill_name
              }))}
              selectedSkillIds={selectedSkillIds}
              onSkillToggle={toggleSkill}
              skillsLabel={t('selectedSkills') || 'Skills'}
              searchSkillsPlaceholder={t('searchSkillsPlaceholder') || 'Search skills...'}
              noSkillsFoundText={t('noSkillsFound') || 'No skills found'}
              skillsSubLabel={t('selectToFilter')}

              // Clear filters
              onClearFilters={clearFilters}
              clearFiltersLabel={t('clearFilters')}
            />
          </div>

          {/* Loading State */}
          {isLoading ? (
            <div className="">
              <CardsGridSkeleton />
            </div>
          ) : portfolios.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-gray-400 mb-4">
                <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <p className="font-semibold mb-2">{t('noProfilesFound')}</p>
            </div>
          ) : (
            <>
              {/* Pinterest Portfolio Grid */}
              <Masonry
                breakpointCols={breakpointColumnsObj}
                className="flex -ml-6 w-auto"
                columnClassName="pl-6 bg-clip-padding"
              >
                {filteredPortfolios.slice(0, visibleCount).map((portfolio, index) => {
                  const getCardSize = () => {
                    const sizes = [
                      { avatarSize: 'w-10 h-10', textSize: 'text-base', iconSize: 'w-4 h-4', padding: 'p-4' },
                      { avatarSize: 'w-9 h-9', textSize: 'text-base', iconSize: 'w-3.5 h-3.5', padding: 'p-4' },
                      { avatarSize: 'w-8 h-8', textSize: 'text-base', iconSize: 'w-3.5 h-3.5', padding: 'p-3' },
                      { avatarSize: 'w-10 h-10', textSize: 'text-base', iconSize: 'w-4 h-4', padding: 'p-4' },
                      { avatarSize: 'w-8 h-8', textSize: 'text-base', iconSize: 'w-3 h-3', padding: 'p-3' },
                      { avatarSize: 'w-10 h-10', textSize: 'text-base', iconSize: 'w-4 h-4', padding: 'p-4' },
                    ]
                    return sizes[index % sizes.length]
                  }

                  const cardSize = getCardSize()

                  const getGradient = () => {
                    const gradients = [
                      'from-blue-500 to-purple-500',
                      'from-teal-400 to-cyan-500',
                      'from-pink-500 to-[#fff0f4]',
                      'from-green-400 to-emerald-500',
                      'from-amber-400 to-[#ff5c86]',
                      'from-indigo-400 to-purple-400',
                    ]
                    return gradients[index % gradients.length]
                  }

                  const gradient = getGradient()
                  const bandColor =
                    portfolio.professional_categories?.[0]?.category_color ??
                    (portfolio as Portfolio & { category_color?: string }).category_color ??
                    CREATIVES_CARD_COLORS[index % CREATIVES_CARD_COLORS.length]

                  return (
                    <Link href={`/${locale}/creative/${portfolio.username}`} key={portfolio.id}>
                      <div
                        className={`bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-300 cursor-pointer mb-6 ${
                          viewMode === 'grid' ? 'flex items-stretch' : ''
                        }`}
                        style={{ backgroundColor: bandColor }}
                      >
                        {/* Image Container - full height of image */}
                        <div className={`relative bg-gray-100 ${viewMode === 'grid' ? 'min-h-[140px] w-[42%] shrink-0' : 'w-full'}`}>
                          {(() => {
                            const profileImageFileId = portfolio?.profile_image_file_id || extractFileIdFromUrl(portfolio?.profile_image_url)
                            const profileStreamUrl = profileImageFileId ? getStreamUrl(profileImageFileId) : null
                            const profileImageSrc = profileStreamUrl || portfolio?.profile_image_url || ''
                            if (viewMode === 'grid') {
                              const initials = (
                                portfolio?.stage_name?.trim?.().split(/\s+/).map((n: string) => n[0]).join('').slice(0, 2) ||
                                portfolio?.full_name?.trim?.().split(/\s+/).map((n: string) => n[0]).join('').slice(0, 2) ||
                                '?'
                              ).toUpperCase()
                              return profileImageSrc ? (
                                <img src={profileImageSrc} alt={portfolio.stage_name || ''} className="h-full w-full object-cover" />
                              ) : (
                                <div className={`w-full h-full flex items-center justify-center text-white text-4xl font-bold bg-gradient-to-br ${gradient}`}>
                                  {initials}
                                </div>
                              )
                            }
                            return <CreativeCardImage portfolio={portfolio} profileImageSrc={profileImageSrc} gradient={gradient} />
                          })()}
                        </div>

                        {/* Card Content */}
                        <div className={`${cardSize.padding} text-white flex flex-1 flex-col justify-center min-h-0`} style={{ backgroundColor: bandColor }}>
                          {/* Profile Info */}
                          <div className="flex items-center gap-3 mb-3">
                            <div className={`${cardSize.avatarSize} rounded-full bg-gray-200 flex items-center justify-center overflow-hidden flex-shrink-0`}>
                              {(() => {
                                const bannerImageFileId = portfolio?.banner_image_file_id || extractFileIdFromUrl(portfolio?.banner_image_url)
                                const profileStreamUrl = bannerImageFileId ? getStreamUrl(bannerImageFileId) : null
                                const profileImageSrc = profileStreamUrl || portfolio?.banner_image_url || ''

                                return profileImageSrc ? (
                                  <Image
                                    src={profileImageSrc}
                                    alt={portfolio.stage_name || ''}
                                    width={parseInt(cardSize.avatarSize.split('-')[1])}
                                    height={parseInt(cardSize.avatarSize.split('-')[2])}
                                    unoptimized={true}
                                    className="object-cover w-full h-full"
                                  />
                                ) : (
                                  <span className="text-white font-semibold">
                                    {portfolio?.stage_name?.charAt(0) || portfolio?.full_name?.charAt(0) || ''}
                                  </span>
                                )
                              })()}
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <div className={`font-semibold text-white truncate ${cardSize.textSize} uppercase`}>
                                  {portfolio?.stage_name || portfolio?.full_name || 'Anonymous'}
                                </div>
                                {portfolio?.is_verified && (
                                  <div className={`flex-shrink-0 ${cardSize.iconSize} rounded-full bg-white/30 flex items-center justify-center`}>
                                    <Check className={`${cardSize.iconSize === 'w-4 h-4' ? 'w-2.5 h-2.5' : 'w-2 h-2'} text-white`} strokeWidth={3} />
                                  </div>
                                )}
                              </div>
                              <div className={`text-white/95 line-clamp-2 overflow-hidden ${cardSize.textSize === 'text-base' ? 'text-sm max-h-12' : 'text-xs max-h-10'
                                }`}>
                                {portfolio?.professional_titles?.length
                                  ? portfolio.professional_titles.map((t: ProfessionalTitle) => t.title_name).filter(Boolean).join(', ')
                                  : portfolio?.title || 'Murika Creative'}
                              </div>
                            </div>
                          </div>

                          {/* Skills Tags */}
                          {portfolio?.creative_skills && portfolio.creative_skills.length > 0 && (
                            <div className="overflow-x-auto scrollbar-hide -mx-1 px-1">
                              <div className={`flex gap-2 pb-1 ${cardSize.padding === 'p-3' ? 'gap-1.5' : 'gap-2'
                                }`}>
                                {portfolio.creative_skills.slice(0, 5).map((cs: any) => {
                                  const skillName = cs.skill?.skill_name || ''
                                  const colors = getSkillColor(skillName)
                                  return (
                                    <span
                                      key={cs.id}
                                      className={`whitespace-nowrap rounded-full border ${cardSize.padding === 'p-3' ? 'text-sm px-2.5 py-1' : 'text-sm px-3 py-1.5'
                                        } ${colors.bg} ${colors.text} ${colors.border}`}
                                    >
                                      {skillName}
                                    </span>
                                  )
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </Link>
                  )
                })}
              </Masonry>

              {/* No Results Message */}
              {portfolios.length > 0 && filteredPortfolios.length === 0 && (
                <div className="text-center py-12">
                  <div className="text-gray-400 mb-4">
                    <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <p className="text-xl font-semibold text-gray-700 mb-2">{t('noProfilesFound')}</p>
                  <p className="text-gray-500">{t('tryAdjustingSearchOrFilters')}</p>
                </div>
              )}
            </>
          )}

          {/* Observer target: reveal from cache first; fetch next page only when all loaded are shown */}
          <div ref={observerTarget} className="h-10 min-h-[40px]" aria-hidden />
          {isFetchingNextPage && (
            <div className="flex justify-center items-center py-8">
              <div className="flex flex-col items-center gap-2">
                <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                <p className="text-sm text-gray-500">{t('loading')}</p>
              </div>
            </div>
          )}
          {!hasMoreFromCache && !hasNextPage && portfolios.length > 0 && (
            <div className="text-center py-4">
              <p className="text-gray-400 text-sm font-medium italic">
                {tm('noMoreOpportunities') || "No more creatives to show"}
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

export default withAuth(CreativesPage)
