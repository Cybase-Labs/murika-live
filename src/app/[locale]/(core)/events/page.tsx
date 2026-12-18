'use client'
import { API_BASE_URL } from '@/config/api';

import React, { useState, useMemo, useEffect, useRef } from 'react'
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useLocale, useTranslations } from 'next-intl'
import Image from 'next/image'
import Link from 'next/link'
import {
  Plus, Calendar, MapPin, Users, Search, Loader2
} from 'lucide-react'
import { withAuth } from '@/hoc/withAuth'
import FilterBar from '@/components/FilterBar'
import {
  deleteEventSearchPreference,
  Event,
  EventSearchPreference,
  getAllEvents,
  getAllEventTypes,
  getEventSearchPreferences,
  getMyEvents,
  saveEventSearchPreference,
} from '@/services/events'
import { format } from 'date-fns'
import { getStreamUrl } from '@/utils/fileStreaming'
import { CardsGridSkeleton } from '@/components/common/skeleton'
import axios from 'axios'
import { getAuthToken } from '@/services/auth'
import { isCreativeProfileType } from '@/lib/dashboard/auth'


const fetchEvents = async ({ pageParam = 1, queryKey }: any) => {
  const [_, filters] = queryKey
  if (filters.showMyEvents) {
    return getMyEvents({ page: pageParam, limit: 8 })
  }
  return getAllEvents({
    page: pageParam,
    limit: 8,
    typeId: filters.typeId,
    format: filters.format || undefined,
    city: filters.city || undefined,
    dateFrom: filters.dateFrom,
    dateTo: filters.dateTo,
    discipline: filters.discipline,
    ticketMode: filters.ticketMode || undefined,
    sortBy: filters.sortBy || undefined,
    sortOrder: filters.sortOrder || undefined,
    search: filters.search,
  })
}

function EventsPage() {
  const queryClient = useQueryClient()
  const locale = useLocale()
  const t = useTranslations('landing')
  const isLoggedIn = Boolean(getAuthToken())
  const [canHostEvents, setCanHostEvents] = useState(false)

  const [filters, setFilters] = useState({
    search: '',
    typeId: '',
    format: '',
    city: '',
    dateFrom: '',
    dateTo: '',
    discipline: '',
    ticketMode: '',
    sortBy: '',
    sortOrder: '',
    showMyEvents: false,
  })
  const [preferenceName, setPreferenceName] = useState('')
  const [notifyOnMatch, setNotifyOnMatch] = useState(true)
  const [preferenceError, setPreferenceError] = useState('')

  const [availableSkills, setAvailableSkills] = useState<any[]>([])

  const disciplines = useMemo(
    () => availableSkills.map((skill: any) => ({
      id: skill.id,
      name: skill.skill_name,
    })),
    [availableSkills]
  )

  useEffect(() => {
    if (typeof window === 'undefined') return
    const storedProfileType =
      localStorage.getItem('selectedProfileType') ||
      sessionStorage.getItem('selectedProfileType') ||
      localStorage.getItem('profileType') ||
      sessionStorage.getItem('profileType') ||
      localStorage.getItem('userRole')
    setCanHostEvents(isCreativeProfileType(storedProfileType))
  }, [])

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

  const { data: eventTypes = [] } = useQuery({
    queryKey: ['eventTypes'],
    queryFn: getAllEventTypes,
  })

  const { data: savedPreferences = [] } = useQuery({
    queryKey: ['eventSearchPreferences'],
    queryFn: getEventSearchPreferences,
    enabled: isLoggedIn,
  })

  const savePreferenceMutation = useMutation({
    mutationFn: saveEventSearchPreference,
    onSuccess: () => {
      setPreferenceName('')
      setPreferenceError('')
      queryClient.invalidateQueries({ queryKey: ['eventSearchPreferences'] })
    },
  })

  const deletePreferenceMutation = useMutation({
    mutationFn: deleteEventSearchPreference,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['eventSearchPreferences'] })
    },
  })

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
  } = useInfiniteQuery({
    queryKey: ['events', filters],
    queryFn: fetchEvents,
    getNextPageParam: (lastPage, pages) => {
      return lastPage.hasMore ? pages.length + 1 : undefined
    },
    initialPageParam: 1,
  })

  const events = useMemo(() =>
    data?.pages.flatMap(page => page.events) || [],
    [data]
  )

  const clearFilters = () => {
    setFilters({
      search: '',
      typeId: '',
      format: '',
      city: '',
      dateFrom: '',
      dateTo: '',
      discipline: '',
      ticketMode: '',
      sortBy: '',
      sortOrder: '',
      showMyEvents: false,
    })
  }

  const selectedDisciplineIds = useMemo(() => {
    if (!filters.discipline) return []
    const match = disciplines.find((d) => d.name.toLowerCase() === filters.discipline.toLowerCase())
    return match ? [match.id] : []
  }, [disciplines, filters.discipline])

  const eventTypeOptions = useMemo(
    () => [{ value: '', label: t('eventsAllTypes') }, ...eventTypes.map((type: any) => ({ value: type.id, label: type.name }))],
    [eventTypes, t]
  )

  const formatOptions = [
    { id: 'IN_PERSON', name: 'In Person' },
    { id: 'VIRTUAL', name: 'Virtual' },
    { id: 'HYBRID', name: 'Hybrid' },
  ]

  const handleSaveSearchPreference = () => {
    const trimmedName = preferenceName.trim()
    if (!trimmedName) {
      setPreferenceError('Please enter a name for this search preference.')
      return
    }

    const toIsoDate = (value: string) => (value ? new Date(`${value}T00:00:00.000Z`).toISOString() : undefined)

    savePreferenceMutation.mutate({
      name: trimmedName,
      searchQuery: filters.search,
      filters: {
        types: filters.typeId ? [filters.typeId] : [],
        formats: filters.format ? [filters.format as 'IN_PERSON' | 'VIRTUAL' | 'HYBRID'] : [],
        disciplines: filters.discipline ? [filters.discipline] : [],
        dateFrom: toIsoDate(filters.dateFrom),
        dateTo: toIsoDate(filters.dateTo),
        freePaid:
          filters.ticketMode === 'FREE'
            ? 'free'
            : filters.ticketMode === 'PAID'
              ? 'paid'
              : filters.ticketMode === 'INVITE_ONLY'
                ? 'invite_only'
                : undefined,
        city: filters.city || undefined,
      },
      notifyOnMatch,
    })
  }

  const applySavedPreference = (preference: EventSearchPreference) => {
    const prefFilters = preference.filters || {}
    setFilters((prev) => ({
      ...prev,
      search: preference.searchQuery || '',
      typeId: prefFilters.types?.[0] || '',
      format: prefFilters.formats?.[0] || '',
      discipline: prefFilters.disciplines?.[0] || '',
      dateFrom: prefFilters.dateFrom ? prefFilters.dateFrom.slice(0, 10) : '',
      dateTo: prefFilters.dateTo ? prefFilters.dateTo.slice(0, 10) : '',
      city: prefFilters.city || '',
      ticketMode:
        prefFilters.freePaid === 'free'
          ? 'FREE'
          : prefFilters.freePaid === 'paid'
            ? 'PAID'
            : prefFilters.freePaid === 'invite_only'
              ? 'INVITE_ONLY'
              : '',
    }))
    setNotifyOnMatch(Boolean(preference.notifyOnMatch))
  }

  const activeSavedPreference = useMemo(() => {
    if (!savedPreferences.length) return null

    const normalize = {
      search: (filters.search || '').trim().toLowerCase(),
      typeId: filters.typeId || '',
      format: filters.format || '',
      discipline: (filters.discipline || '').trim().toLowerCase(),
      dateFrom: filters.dateFrom || '',
      dateTo: filters.dateTo || '',
      city: (filters.city || '').trim().toLowerCase(),
      ticketMode: filters.ticketMode || '',
    }

    return savedPreferences.find((preference) => {
      const prefFilters = preference.filters || {}
      const prefTypeId = prefFilters.types?.[0] || ''
      const prefFormat = prefFilters.formats?.[0] || ''
      const prefDiscipline = (prefFilters.disciplines?.[0] || '').trim().toLowerCase()
      const prefDateFrom = prefFilters.dateFrom ? prefFilters.dateFrom.slice(0, 10) : ''
      const prefDateTo = prefFilters.dateTo ? prefFilters.dateTo.slice(0, 10) : ''
      const prefCity = (prefFilters.city || '').trim().toLowerCase()
      const prefTicketMode =
        prefFilters.freePaid === 'free'
          ? 'FREE'
          : prefFilters.freePaid === 'paid'
            ? 'PAID'
            : prefFilters.freePaid === 'invite_only'
              ? 'INVITE_ONLY'
              : ''

      return (
        (preference.searchQuery || '').trim().toLowerCase() === normalize.search &&
        prefTypeId === normalize.typeId &&
        prefFormat === normalize.format &&
        prefDiscipline === normalize.discipline &&
        prefDateFrom === normalize.dateFrom &&
        prefDateTo === normalize.dateTo &&
        prefCity === normalize.city &&
        prefTicketMode === normalize.ticketMode
      )
    }) || null
  }, [
    savedPreferences,
    filters.search,
    filters.typeId,
    filters.format,
    filters.discipline,
    filters.dateFrom,
    filters.dateTo,
    filters.city,
    filters.ticketMode,
  ])

  return (
    <div className="min-h-screen bg-white relative">
      <div className="px-4 md:px-8 lg:px-16 py-8">
        <div className="max-w-7xl mx-auto">
          {/* Hero Header */}
          <div className="relative p-24 mb-8 overflow-visible">
            {/* Background Image */}
            <div className="absolute inset-0 rounded-t-3xl overflow-hidden">
              <Image
                src="https://i0.wp.com/www.culturetype.com/wp-content/uploads/2025/09/Sugar-Shack-WSRC-I-Want-You-2-scaled.jpg?fit=2560%2C1833&ssl=1"
                alt={t('eventsBackgroundAlt')}
                fill
                className="object-cover"
                priority
                unoptimized
              />

              {/* Dark overlay for readability */}
              <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/60 to-black/40" />

              {/* Small, late bottom fade */}
              <div
                className="absolute inset-x-0 bottom-0 h-16 pointer-events-none"
                style={{
                  background:
                    "linear-gradient(to top, rgba(255,255,255,1) 0%, rgba(255,255,255,0.4) 40%, rgba(255,255,255,0) 100%)",
                }}
              />
            </div>

            {/* Content */}
            <div className="relative z-10 flex items-center justify-between flex-col sm:flex-row">
              <div className="max-w-2xl">
                <h1 className="page-title text-white">
                  {t('eventsHeroTitleLine1')}
                  <br />
                  {t('eventsHeroTitleLine2')}
                </h1>
                <p className="text-white/90">
                  {t('eventsHeroSubtitle')}
                </p>
              </div>

              {canHostEvents && (
                <Link href={`/${locale}/events/create`}>
                  <button className="hidden lg:flex items-center gap-2 px-8 py-4 bg-white text-[#d81440] rounded-2xl hover:shadow-2xl transition-all duration-300 font-semibold hover:scale-105">
                    <Plus className="w-4 h-4" />
                    {t('eventsCreateEvent')}
                  </button>
                </Link>
              )}
            </div>
          </div>


          {/* Mobile Create Button */}
          {canHostEvents && (
            <Link href={`/${locale}/events/create`}>
              <button className="lg:hidden w-full mb-6 flex items-center justify-center gap-2 px-6 py-3 bg-[#d81440] text-white rounded-xl hover:bg-primary transition-colors">
                <Plus className="w-4 h-4" />
                {t('eventsCreateEvent')}
              </button>
            </Link>
          )}

          {/* Filters */}
          <div className="space-y-3 mb-8">
            {/* Row 1: Type, Search, Disciplines, Format */}
            <FilterBar
              filterSelectEnabled={true}
              filterSelectOptions={eventTypeOptions}
              filterSelectValue={filters.typeId}
              onFilterSelectChange={(value) => setFilters((prev) => ({ ...prev, typeId: value }))}
              searchEnabled={true}
              searchPlaceholder={t('eventsSearchPlaceholder')}
              searchValue={filters.search}
              onSearchChange={(value) => setFilters((prev) => ({ ...prev, search: value }))}
              skillsEnabled={disciplines.length > 0}
              availableSkills={disciplines}
              selectedSkillIds={selectedDisciplineIds}
              skillsMultiSelectEnabled={false}
              onSkillToggle={(skillId) => {
                const selected = disciplines.find((skill) => skill.id === skillId)
                if (!selected) return
                setFilters((prev) => ({
                  ...prev,
                  discipline: prev.discipline === selected.name ? '' : selected.name,
                }))
              }}
              skillsLabel="Disciplines"
              allDisciplinesLabel="All disciplines"
              searchSkillsPlaceholder="Search disciplines..."
              noSkillsFoundText="No disciplines found"
              categoriesEnabled={true}
              availableCategories={formatOptions}
              selectedCategoryIds={filters.format ? [filters.format] : []}
              categoriesMultiSelectEnabled={false}
              onCategoryToggle={(formatId) =>
                setFilters((prev) => ({
                  ...prev,
                  format: prev.format === formatId ? '' : formatId,
                }))
              }
              categoryLabel="Format"
              allCategoriesLabel="All formats"
              searchCategoriesPlaceholder="Search formats..."
              noCategoriesFoundText="No formats found"
              onClearFilters={clearFilters}
              clearFiltersLabel={t('eventsClearFilters')}
            />

            {/* Row 2: Date range, City, Ticket mode, Sort order */}
            <FilterBar
              searchEnabled={false}
              skillsEnabled={false}
              categoriesEnabled={false}
              dateFromEnabled={true}
              dateFromValue={filters.dateFrom}
              onDateFromChange={(value) => setFilters((prev) => ({ ...prev, dateFrom: value }))}
              dateFromLabel={t('eventsFromDate')}
              dateToEnabled={true}
              dateToValue={filters.dateTo}
              onDateToChange={(value) => setFilters((prev) => ({ ...prev, dateTo: value }))}
              dateToLabel={t('eventsToDate')}
              cityEnabled={true}
              cityValue={filters.city}
              onCityChange={(value) => setFilters((prev) => ({ ...prev, city: value }))}
              cityPlaceholder="City"
              ticketModeEnabled={true}
              ticketModeOptions={[
                { value: '', label: 'All ticket modes' },
                { value: 'FREE', label: 'Free' },
                { value: 'PAID', label: 'Paid' },
                { value: 'INVITE_ONLY', label: 'Invite Only' },
              ]}
              ticketModeValue={filters.ticketMode}
              onTicketModeChange={(value) => setFilters((prev) => ({ ...prev, ticketMode: value }))}
              ticketModeLabel="Ticket mode"
              sortOrderEnabled={true}
              sortOrderOptions={[
                { value: '', label: 'Sort order' },
                { value: 'ASC', label: 'Ascending' },
                { value: 'DESC', label: 'Descending' },
              ]}
              sortOrderValue={filters.sortOrder}
              onSortOrderChange={(value) => setFilters((prev) => ({ ...prev, sortOrder: value }))}
              sortOrderLabel="Sort order"
              dateRangeCompact={true}
              onClearFilters={clearFilters}
              clearFiltersLabel={t('eventsClearFilters')}
            />



            {isLoggedIn && (
              <div className="rounded-xl border border-gray-200 p-4 space-y-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <input
                    type="text"
                    value={preferenceName}
                    onChange={(e) => {
                      setPreferenceName(e.target.value)
                      if (preferenceError) setPreferenceError('')
                    }}
                    className="flex-1 min-w-[220px] px-4 py-2.5 border border-gray-200 rounded-lg outline-none focus:border-primary"
                    placeholder="Name this search preference"
                  />
                  <label className="inline-flex items-center gap-2 text-sm text-gray-700">
                    <input
                      type="checkbox"
                      checked={notifyOnMatch}
                      onChange={(e) => setNotifyOnMatch(e.target.checked)}
                    />
                    Notify on new matches
                  </label>
                  <button
                    type="button"
                    onClick={handleSaveSearchPreference}
                    disabled={savePreferenceMutation.isPending}
                    className="px-4 py-2.5 rounded-lg bg-primary text-white text-sm font-semibold disabled:opacity-60"
                  >
                    {savePreferenceMutation.isPending ? 'Saving...' : 'Save Search'}
                  </button>
                </div>

                {(preferenceError || savePreferenceMutation.isError) && (
                  <p className="text-sm text-red-600">
                    {preferenceError || 'Failed to save preference. Please try again.'}
                  </p>
                )}

                {savedPreferences.length > 0 && (
                  <div className="space-y-2">
                    {activeSavedPreference && (
                      <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 text-emerald-700 px-3 py-1 text-xs font-semibold border border-emerald-200">
                        Active Saved Preference: {activeSavedPreference.name}
                      </div>
                    )}
                    <div className="flex flex-wrap gap-2">
                      {savedPreferences.map((preference) => (
                        <div
                          key={preference.id}
                          className={`inline-flex items-center rounded-full pr-1 border ${activeSavedPreference?.id === preference.id
                              ? 'bg-primary/10 border-primary/40'
                              : 'border-gray-200 bg-gray-50'
                            }`}
                        >
                          <button
                            type="button"
                            onClick={() => applySavedPreference(preference)}
                            className={`px-3 py-1.5 text-xs font-medium ${activeSavedPreference?.id === preference.id ? 'text-primary' : 'text-gray-700'
                              }`}
                          >
                            {preference.name}
                          </button>
                          <button
                            type="button"
                            onClick={() => deletePreferenceMutation.mutate(preference.id)}
                            className="px-2 py-1.5 text-xs text-gray-500 hover:text-red-600"
                            aria-label={`Delete ${preference.name}`}
                          >
                            x
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Events Grid */}
          {isLoading ? (
            <div>
              <CardsGridSkeleton />
            </div>
          ) : events.length === 0 ? (
            <div className="bg-white rounded-2xl shadow-sm p-12 text-center">
              <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-xl font-semibold text-gray-700 mb-2">
                {t('eventsNoEventsFound')}
              </p>
              <p className="text-gray-500">
                {filters.showMyEvents
                  ? t('eventsNoMyEvents')
                  : t('eventsAdjustFilters')}
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {events.map((event: Event) => (
                  <Link
                    href={`/${locale}/events/${event.id}`}
                    key={event.id}
                    className="bg-white rounded-2xl overflow-hidden group"
                  >
                    {/* Cover Image */}
                    <div className="relative h-64 bg-gradient-to-br from-[#ff5c86] to-pink-500">
                      {(() => {
                        const eventStreamUrl = event.coverImageFileId ? getStreamUrl(event.coverImageFileId) : null
                        const eventImageSrc = eventStreamUrl || ''
                        return eventImageSrc ? (
                          <>
                            <Image
                              src={eventImageSrc}
                              alt={event.title}
                              fill
                              className="object-cover"
                              unoptimized
                            />

                            <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-white to-transparent pointer-events-none" />
                          </>
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Calendar className="w-16 h-16 text-white/50" />
                          </div>
                        )
                      })()}

                      {/* Ticket Badge */}
                      <div className={`absolute top-3 right-3 px-3 py-1 rounded-full text-xs font-bold backdrop-blur-sm ${event.ticketMode === 'FREE'
                          ? 'border border-pink-500/90 text-white'
                          : 'border border-yellow-500/90 text-white'
                        }`}>
                        {event.ticketMode === 'FREE' ? t('eventsFree') : t('eventsPaid')}
                      </div>
                    </div>

                    {/* Event Details */}
                    <div className="p-3">
                      <p className="text-2xl text-gray-900 mb-2 line-clamp-1 group-hover:text-primary transition-colors">
                        {event.title}
                      </p>

                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-lg font-medium text-primary rounded-lg">
                          <Calendar className="w-4 h-4" />
                          <p>{format(new Date(event.startAt), 'MMM dd, yyyy')}</p>
                        </div>

                        {(event.city || event.district || event.address) && (
                          <div className="flex items-center gap-2 text-gray-600">
                            <MapPin className="w-3.5 h-3.5 text-gray-400" />
                            <p className="truncate">{event.city}, {event.district}{event.address ? `, ${event.address}` : ''}</p>
                          </div>
                        )}

                        <div className="flex items-center gap-2 text-gray-600">
                          <Users className="w-3.5 h-3.5 text-gray-400" />
                          <p>{event.registrationsCount || 0} / {event.capacity} {t('eventsRegistered')}</p>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>


              {/* Load More */}
              {hasNextPage && (
                <div className="flex justify-center mt-8">
                  <button
                    onClick={() => fetchNextPage()}
                    disabled={isFetchingNextPage}
                    className="px-8 py-3 bg-gradient-to-r from-[#fff0f4] to-pink-500 text-white rounded-full hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
                  >
                    {isFetchingNextPage ? (
                      <span className="flex items-center gap-2">
                        <Loader2 className="w-5 h-5 animate-spin" />
                        {t('eventsLoading')}
                      </span>
                    ) : (
                      t('eventsLoadMore')
                    )}
                  </button>
                </div>
              )}
            </>
          )}
        </div>

      </div>
    </div>
  )
}

export default withAuth(EventsPage)
