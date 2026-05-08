'use client'

import React, { useEffect, useRef, useState } from 'react'
import { Search, ChevronDown, X } from 'lucide-react'

interface FilterOption {
  id: string
  name: string
}

interface SelectOption {
  value: string
  label: string
}

interface FilterBarProps {
  filterSelectEnabled?: boolean
  filterSelectOptions?: SelectOption[]
  onFilterSelectChange?: (value: string) => void
  filterSelectValue?: string

  searchEnabled?: boolean
  searchPlaceholder?: string
  onSearchChange?: (value: string) => void
  searchValue?: string

  skillsEnabled?: boolean
  availableSkills?: FilterOption[]
  selectedSkillIds?: string[]
  onSkillToggle?: (skillId: string) => void
  skillsLabel?: string
  skillsSubLabel?: string
  allDisciplinesLabel?: string
  searchSkillsPlaceholder?: string
  noSkillsFoundText?: string
  skillsResultCount?: number

  priceRangeEnabled?: boolean
  priceRangeMin?: number | null
  priceRangeMax?: number | null
  onPriceRangeChange?: (min: number | null, max: number | null) => void
  priceRangeLabel?: string
  priceRangeMinLimit?: number
  priceRangeMaxLimit?: number
  priceRangeStep?: number
  priceRangeCurrency?: string

  categoriesEnabled?: boolean
  availableCategories?: FilterOption[]
  selectedCategoryIds?: string[]
  onCategoryToggle?: (categoryId: string) => void
  categoryLabel?: string
  allCategoriesLabel?: string
  searchCategoriesPlaceholder?: string
  noCategoriesFoundText?: string
  categoryModalSubtitle?: string
  categoriesResultCount?: number

  dateFromEnabled?: boolean
  dateFromValue?: string
  onDateFromChange?: (value: string) => void
  dateFromLabel?: string

  dateToEnabled?: boolean
  dateToValue?: string
  onDateToChange?: (value: string) => void
  dateToLabel?: string

  cityEnabled?: boolean
  cityValue?: string
  onCityChange?: (value: string) => void
  cityPlaceholder?: string

  statusesEnabled?: boolean
  statusesOptions?: SelectOption[]
  statusesValue?: string
  onStatusesChange?: (value: string) => void
  statusesLabel?: string

  visibilitiesEnabled?: boolean
  visibilitiesOptions?: SelectOption[]
  visibilitiesValue?: string
  onVisibilitiesChange?: (value: string) => void
  visibilitiesLabel?: string

  isFeaturedEnabled?: boolean
  isFeaturedOptions?: SelectOption[]
  isFeaturedValue?: string
  onIsFeaturedChange?: (value: string) => void
  isFeaturedLabel?: string

  privateLinkTokenEnabled?: boolean
  privateLinkTokenValue?: string
  onPrivateLinkTokenChange?: (value: string) => void
  privateLinkTokenPlaceholder?: string

  userIdEnabled?: boolean
  userIdValue?: string
  onUserIdChange?: (value: string) => void
  userIdPlaceholder?: string

  ticketModeEnabled?: boolean
  ticketModeOptions?: SelectOption[]
  ticketModeValue?: string
  onTicketModeChange?: (value: string) => void
  ticketModeLabel?: string

  sortByEnabled?: boolean
  sortByOptions?: SelectOption[]
  sortByValue?: string
  onSortByChange?: (value: string) => void
  sortByLabel?: string

  sortOrderEnabled?: boolean
  sortOrderOptions?: SelectOption[]
  sortOrderValue?: string
  onSortOrderChange?: (value: string) => void
  sortOrderLabel?: string

  onClearFilters?: () => void
  clearFiltersLabel?: string

  columnsPerRow?: number
  multiSelectEnabled?: boolean
  skillsMultiSelectEnabled?: boolean
  categoriesMultiSelectEnabled?: boolean
  dateRangeCompact?: boolean

  filtersTabLabel?: string
  filtersTabSummary?: string
  totalResultCount?: number
}

const EMPTY_FILTER_OPTIONS: FilterOption[] = []
const EMPTY_SELECT_OPTIONS: SelectOption[] = []
const EMPTY_STRING_ARRAY: string[] = []

const FIELD_HEIGHT = 'h-[64px] min-h-[64px]'

export default function FilterBar({
  filterSelectEnabled = false,
  filterSelectOptions = EMPTY_SELECT_OPTIONS,
  onFilterSelectChange,
  filterSelectValue = '',

  searchEnabled = true,
  searchPlaceholder = 'Search...',
  onSearchChange,
  searchValue = '',

  skillsEnabled = true,
  availableSkills = EMPTY_FILTER_OPTIONS,
  selectedSkillIds = EMPTY_STRING_ARRAY,
  onSkillToggle,
  skillsLabel = 'Skills',
  allDisciplinesLabel = 'All Disciplines',
  searchSkillsPlaceholder = 'Search skills...',
  noSkillsFoundText = 'No skills found',

  priceRangeEnabled = false,
  priceRangeMin = null,
  priceRangeMax = null,
  onPriceRangeChange,
  priceRangeLabel = 'Budget range',
  priceRangeMinLimit = 0,
  priceRangeMaxLimit = 30_000_000,
  priceRangeStep = 50_000,

  categoriesEnabled = false,
  availableCategories = EMPTY_FILTER_OPTIONS,
  selectedCategoryIds = EMPTY_STRING_ARRAY,
  onCategoryToggle,
  categoryLabel = 'Category',
  allCategoriesLabel = 'All categories',
  searchCategoriesPlaceholder = 'Search categories...',
  noCategoriesFoundText = 'No categories found',

  dateFromEnabled = false,
  dateFromValue = '',
  onDateFromChange,
  dateFromLabel = 'Start date',

  dateToEnabled = false,
  dateToValue = '',
  onDateToChange,
  dateToLabel = 'End date',

  cityEnabled = false,
  cityValue = '',
  onCityChange,
  cityPlaceholder = 'City',

  statusesEnabled = false,
  statusesOptions = EMPTY_SELECT_OPTIONS,
  statusesValue = '',
  onStatusesChange,
  statusesLabel = 'Statuses',

  visibilitiesEnabled = false,
  visibilitiesOptions = EMPTY_SELECT_OPTIONS,
  visibilitiesValue = '',
  onVisibilitiesChange,
  visibilitiesLabel = 'Visibilities',

  isFeaturedEnabled = false,
  isFeaturedOptions = EMPTY_SELECT_OPTIONS,
  isFeaturedValue = '',
  onIsFeaturedChange,
  isFeaturedLabel = 'Featured',

  privateLinkTokenEnabled = false,
  privateLinkTokenValue = '',
  onPrivateLinkTokenChange,
  privateLinkTokenPlaceholder = 'Private link token',

  userIdEnabled = false,
  userIdValue = '',
  onUserIdChange,
  userIdPlaceholder = 'User ID',

  ticketModeEnabled = false,
  ticketModeOptions = EMPTY_SELECT_OPTIONS,
  ticketModeValue = '',
  onTicketModeChange,
  ticketModeLabel = 'Ticket mode',

  sortByEnabled = false,
  sortByOptions = EMPTY_SELECT_OPTIONS,
  sortByValue = '',
  onSortByChange,
  sortByLabel = 'Sort by',

  sortOrderEnabled = false,
  sortOrderOptions = EMPTY_SELECT_OPTIONS,
  sortOrderValue = '',
  onSortOrderChange,
  sortOrderLabel = 'Sort order',

  onClearFilters,
  clearFiltersLabel = 'Clear',
  columnsPerRow,
  multiSelectEnabled = true,
  skillsMultiSelectEnabled,
  categoriesMultiSelectEnabled,
  dateRangeCompact = false,
}: FilterBarProps) {
  const [priceOpen, setPriceOpen] = useState(false)
  const [dateOpen, setDateOpen] = useState(false)
  const [cityOpen, setCityOpen] = useState(false)
  const [statusesOpen, setStatusesOpen] = useState(false)
  const [visibilitiesOpen, setVisibilitiesOpen] = useState(false)
  const [isFeaturedOpen, setIsFeaturedOpen] = useState(false)
  const [selectOpen, setSelectOpen] = useState(false)
  const [ticketModeOpen, setTicketModeOpen] = useState(false)
  const [sortByOpen, setSortByOpen] = useState(false)
  const [sortOrderOpen, setSortOrderOpen] = useState(false)
  const [skillSearch, setSkillSearch] = useState('')
  const [catSearch, setCatSearch] = useState('')

  const [pendingSkillIds, setPendingSkillIds] = useState<string[]>(selectedSkillIds)
  const [pendingCategoryIds, setPendingCategoryIds] = useState<string[]>(selectedCategoryIds)
  const [showSkillsPanel, setShowSkillsPanel] = useState(false)
  const [showCategoriesPanel, setShowCategoriesPanel] = useState(false)

  const priceRef = useRef<HTMLDivElement>(null)
  const dateRef = useRef<HTMLDivElement>(null)
  const cityRef = useRef<HTMLDivElement>(null)
  const statusesRef = useRef<HTMLDivElement>(null)
  const visibilitiesRef = useRef<HTMLDivElement>(null)
  const isFeaturedRef = useRef<HTMLDivElement>(null)
  const selectRef = useRef<HTMLDivElement>(null)
  const ticketModeRef = useRef<HTMLDivElement>(null)
  const sortByRef = useRef<HTMLDivElement>(null)
  const sortOrderRef = useRef<HTMLDivElement>(null)
  const skillsFieldRef = useRef<HTMLDivElement>(null)
  const categoriesFieldRef = useRef<HTMLDivElement>(null)
  const skillsPanelRef = useRef<HTMLDivElement>(null)
  const categoriesPanelRef = useRef<HTMLDivElement>(null)

  const [tempPriceMin, setTempPriceMin] = useState<number | null>(priceRangeMin)
  const [tempPriceMax, setTempPriceMax] = useState<number | null>(priceRangeMax)
  const [tempDateFrom, setTempDateFrom] = useState(dateFromValue)
  const [tempDateTo, setTempDateTo] = useState(dateToValue)
  const [tempCity, setTempCity] = useState(cityValue)

  useEffect(() => {
    setPendingSkillIds(selectedSkillIds)
  }, [selectedSkillIds])

  useEffect(() => {
    setPendingCategoryIds(selectedCategoryIds)
  }, [selectedCategoryIds])

  useEffect(() => {
    setTempPriceMin(priceRangeMin)
    setTempPriceMax(priceRangeMax)
  }, [priceRangeMin, priceRangeMax])

  useEffect(() => {
    setTempDateFrom(dateFromValue)
    setTempDateTo(dateToValue)
  }, [dateFromValue, dateToValue])

  useEffect(() => {
    setTempCity(cityValue)
  }, [cityValue])

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (priceRef.current && !priceRef.current.contains(e.target as Node)) setPriceOpen(false)
      if (dateRef.current && !dateRef.current.contains(e.target as Node)) setDateOpen(false)
      if (cityRef.current && !cityRef.current.contains(e.target as Node)) setCityOpen(false)
      if (statusesRef.current && !statusesRef.current.contains(e.target as Node)) setStatusesOpen(false)
      if (visibilitiesRef.current && !visibilitiesRef.current.contains(e.target as Node)) setVisibilitiesOpen(false)
      if (isFeaturedRef.current && !isFeaturedRef.current.contains(e.target as Node)) setIsFeaturedOpen(false)
      if (selectRef.current && !selectRef.current.contains(e.target as Node)) setSelectOpen(false)
      if (ticketModeRef.current && !ticketModeRef.current.contains(e.target as Node)) setTicketModeOpen(false)
      if (sortByRef.current && !sortByRef.current.contains(e.target as Node)) setSortByOpen(false)
      if (sortOrderRef.current && !sortOrderRef.current.contains(e.target as Node)) setSortOrderOpen(false)

      if (
        skillsFieldRef.current &&
        !skillsFieldRef.current.contains(e.target as Node) &&
        !skillsPanelRef.current?.contains(e.target as Node)
      ) {
        setShowSkillsPanel(false)
      }

      if (
        categoriesFieldRef.current &&
        !categoriesFieldRef.current.contains(e.target as Node) &&
        !categoriesPanelRef.current?.contains(e.target as Node)
      ) {
        setShowCategoriesPanel(false)
      }
    }

    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const filteredSkills = availableSkills.filter((s) =>
    s.name.toLowerCase().includes(skillSearch.toLowerCase())
  )

  const filteredCats = availableCategories.filter((c) =>
    c.name.toLowerCase().includes(catSearch.toLowerCase())
  )

  const selectedSkillObjects = pendingSkillIds
    .map((id) => availableSkills.find((s) => s.id === id))
    .filter(Boolean) as FilterOption[]

  const selectedCatObjects = pendingCategoryIds
    .map((id) => availableCategories.find((c) => c.id === id))
    .filter(Boolean) as FilterOption[]

  const applySkills = () => {
    const toAdd = pendingSkillIds.filter((id) => !selectedSkillIds.includes(id))
    const toRemove = selectedSkillIds.filter((id) => !pendingSkillIds.includes(id))

    toRemove.forEach((id) => onSkillToggle?.(id))
    toAdd.forEach((id) => onSkillToggle?.(id))
    setShowSkillsPanel(false)
  }

  const applyCategories = () => {
    const toAdd = pendingCategoryIds.filter((id) => !selectedCategoryIds.includes(id))
    const toRemove = selectedCategoryIds.filter((id) => !pendingCategoryIds.includes(id))

    toRemove.forEach((id) => onCategoryToggle?.(id))
    toAdd.forEach((id) => onCategoryToggle?.(id))
    setShowCategoriesPanel(false)
  }

  const removeSkillChip = (skillId: string) => {
    setPendingSkillIds((prev) => prev.filter((id) => id !== skillId))

    if (selectedSkillIds.includes(skillId)) {
      onSkillToggle?.(skillId)
    }
  }

  const removeCategoryChip = (categoryId: string) => {
    setPendingCategoryIds((prev) => prev.filter((id) => id !== categoryId))

    if (selectedCategoryIds.includes(categoryId)) {
      onCategoryToggle?.(categoryId)
    }
  }

  const priceDisplay =
    priceRangeMin != null || priceRangeMax != null
      ? `${priceRangeMin != null ? priceRangeMin.toLocaleString() : '0'} – ${
          priceRangeMax != null ? priceRangeMax.toLocaleString() : 'Any'
        }`
      : 'Select'

  const dateDisplay =
    dateFromValue || dateToValue
      ? `${dateFromValue || 'From'} – ${dateToValue || 'To'}`
      : 'Select'

  const cityDisplay = cityValue?.trim() ? cityValue : 'Select'

  const cellClass = columnsPerRow
    ? `bg-white ${FIELD_HEIGHT}`
    : FIELD_HEIGHT

  const allowSkillMultiSelect = skillsMultiSelectEnabled ?? multiSelectEnabled
  const allowCategoryMultiSelect = categoriesMultiSelectEnabled ?? multiSelectEnabled

  const anyPanelOpen =
    selectOpen ||
    showSkillsPanel ||
    showCategoriesPanel ||
    priceOpen ||
    dateOpen ||
    cityOpen ||
    statusesOpen ||
    visibilitiesOpen ||
    isFeaturedOpen ||
    ticketModeOpen ||
    sortByOpen ||
    sortOrderOpen

  const buttonBaseClass =
    'flex h-[64px] min-h-[64px] w-full flex-col justify-center gap-0.5 px-5 py-3 text-left transition-colors hover:bg-gray-50'

  const dropdownClass =
    'absolute top-full left-0 mt-1 z-[60] w-[220px] max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl'

  const renderSelectDropdown = ({
    enabled,
    options,
    value,
    onChange,
    label,
    open,
    setOpen,
    ref,
    widthClass = 'md:w-[190px]',
    roundedLeft = false,
  }: {
    enabled: boolean
    options: SelectOption[]
    value: string
    onChange?: (value: string) => void
    label: string
    open: boolean
    setOpen: React.Dispatch<React.SetStateAction<boolean>>
    ref: React.RefObject<HTMLDivElement | null>
    widthClass?: string
    roundedLeft?: boolean
  }) => {
    if (!enabled || options.length === 0) return null

    const selectedLabel = options.find((o) => o.value === value)?.label ?? options[0]?.label

    return (
      <div className={`relative w-full ${widthClass} md:flex-shrink-0 ${cellClass}`} ref={ref}>
        <button
          type="button"
          onClick={() => setOpen((p) => !p)}
          className={`${buttonBaseClass} ${roundedLeft ? 'md:rounded-l-2xl' : ''} ${
            open ? 'bg-gray-50' : ''
          }`}
        >
          <span className="whitespace-nowrap text-xs font-medium text-gray-500">
            {label}
          </span>

          <div className="flex min-w-0 items-center gap-1.5">
            <span className="truncate text-sm font-semibold text-gray-900">
              {selectedLabel}
            </span>

            <ChevronDown
              className={`h-4 w-4 shrink-0 text-gray-500 transition-transform ${
                open ? 'rotate-180' : ''
              }`}
            />
          </div>
        </button>

        {open && (
          <div className={dropdownClass}>
            {options.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange?.(opt.value)
                  setOpen(false)
                }}
                className={`flex w-full items-center justify-between px-4 py-3 text-left text-sm transition-colors hover:bg-[#FFECDC] ${
                  value === opt.value
                    ? 'bg-[#FFECDC] font-medium text-[#F71749]'
                    : 'text-gray-700'
                }`}
              >
                {opt.label}

                {value === opt.value && (
                  <span className="h-2 w-2 rounded-full bg-[#F71749]" />
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className={`relative isolate w-full px-1 sm:px-0 ${anyPanelOpen ? 'z-[80]' : 'z-[20]'}`}>
      <div className="w-full overflow-visible rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div
          className={
            columnsPerRow
              ? 'grid gap-px bg-gray-200'
              : 'relative z-10 flex min-h-[64px] flex-wrap items-stretch divide-y divide-gray-200 overflow-visible md:flex-nowrap md:divide-x md:divide-y-0'
          }
          style={
            columnsPerRow
              ? { gridTemplateColumns: `repeat(${columnsPerRow}, minmax(0, 1fr))` }
              : undefined
          }
        >
          {renderSelectDropdown({
            enabled: filterSelectEnabled,
            options: filterSelectOptions,
            value: filterSelectValue,
            onChange: onFilterSelectChange,
            label: 'Type',
            open: selectOpen,
            setOpen: setSelectOpen,
            ref: selectRef,
            roundedLeft: true,
          })}

          {searchEnabled && (
            <div
              className={`flex min-w-0 flex-[1_1_100%] items-center gap-3 px-4 md:flex-[2_1_520px] ${cellClass}`}
            >
              <Search className="h-5 w-5 shrink-0 text-gray-400" />

              <input
                type="text"
                placeholder={searchPlaceholder}
                value={searchValue}
                onChange={(e) => onSearchChange?.(e.target.value)}
                className="min-w-0 flex-1 bg-transparent py-2 text-sm text-gray-900 outline-none placeholder:text-gray-400"
              />

              {searchValue && (
                <button
                  type="button"
                  onClick={() => onSearchChange?.('')}
                  className="shrink-0 text-gray-400 hover:text-gray-600"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          )}

          {skillsEnabled && availableSkills.length > 0 && (
            <div
              className={`relative hidden min-w-0 flex-[1_1_100%] items-center gap-3 px-4 lg:flex md:flex-[0_0_320px] ${cellClass}`}
              ref={skillsFieldRef}
            >
              <Search className="h-5 w-5 shrink-0 text-gray-400" />

              <input
                type="text"
                value={skillSearch}
                onFocus={() => {
                  setShowSkillsPanel(true)
                  setShowCategoriesPanel(false)
                }}
                onClick={() => {
                  setShowSkillsPanel(true)
                  setShowCategoriesPanel(false)
                }}
                onChange={(e) => {
                  setSkillSearch(e.target.value)
                  setShowSkillsPanel(true)
                  setShowCategoriesPanel(false)
                }}
                placeholder={`${skillsLabel}: ${searchSkillsPlaceholder || allDisciplinesLabel}`}
                className="min-w-0 flex-1 bg-transparent py-2 text-sm text-gray-900 outline-none placeholder:text-gray-400"
              />

              {showSkillsPanel && (
                <div
                  className="absolute left-0 top-full z-[60] mt-1 w-[min(420px,calc(100vw-1.5rem))] rounded-xl border border-gray-200 bg-white shadow-xl"
                  ref={skillsPanelRef}
                >
                  <div className="p-3">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      {skillsLabel}
                    </p>

                    <div className="max-h-[180px] overflow-y-auto">
                      {filteredSkills.length > 0 ? (
                        filteredSkills.map((skill) => {
                          const active = pendingSkillIds.includes(skill.id)

                          return (
                            <button
                              key={skill.id}
                              type="button"
                              onClick={() => {
                                if (allowSkillMultiSelect) {
                                  setPendingSkillIds((prev) =>
                                    prev.includes(skill.id)
                                      ? prev.filter((id) => id !== skill.id)
                                      : [...prev, skill.id]
                                  )
                                } else {
                                  setPendingSkillIds(active ? [] : [skill.id])
                                }
                              }}
                              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-all ${
                                active ? 'bg-[#FFF0F3]' : 'hover:bg-gray-50'
                              }`}
                            >
                              <span
                                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border-2 transition-all ${
                                  active
                                    ? 'border-[#F71749] bg-[#F71749]'
                                    : 'border-gray-300'
                                }`}
                              >
                                {active && (
                                  <svg
                                    className="h-2.5 w-2.5 text-white"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                    strokeWidth={3}
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      d="M5 13l4 4L19 7"
                                    />
                                  </svg>
                                )}
                              </span>

                              <span className={active ? 'font-medium text-gray-900' : 'text-gray-600'}>
                                {skill.name}
                              </span>
                            </button>
                          )
                        })
                      ) : (
                        <p className="py-5 text-center text-sm text-gray-400">
                          {noSkillsFoundText}
                        </p>
                      )}
                    </div>

                    <div className="mt-3 flex gap-2 border-t border-gray-100 pt-3">
                      <button
                        type="button"
                        onClick={() => setPendingSkillIds([])}
                        className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50"
                      >
                        {clearFiltersLabel}
                      </button>

                      <button
                        type="button"
                        onClick={applySkills}
                        className="flex-1 rounded-lg bg-primary py-2 text-sm font-semibold text-white transition-colors hover:bg-primary/90"
                      >
                        Apply Filters
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {categoriesEnabled && availableCategories.length > 0 && (
            <div
              className={`relative hidden min-w-0 flex-[1_1_100%] items-center gap-3 px-4 lg:flex md:flex-[0_0_320px] ${cellClass}`}
              ref={categoriesFieldRef}
            >
              <Search className="h-5 w-5 shrink-0 text-gray-400" />

              <input
                type="text"
                value={catSearch}
                onFocus={() => {
                  setShowCategoriesPanel(true)
                  setShowSkillsPanel(false)
                }}
                onClick={() => {
                  setShowCategoriesPanel(true)
                  setShowSkillsPanel(false)
                }}
                onChange={(e) => {
                  setCatSearch(e.target.value)
                  setShowCategoriesPanel(true)
                  setShowSkillsPanel(false)
                }}
                placeholder={`${categoryLabel}: ${searchCategoriesPlaceholder || allCategoriesLabel}`}
                className="min-w-0 flex-1 bg-transparent py-2 text-sm text-gray-900 outline-none placeholder:text-gray-400"
              />

              {showCategoriesPanel && (
                <div
                  className="absolute right-0 top-full z-[60] mt-1 w-[min(420px,calc(100vw-1.5rem))] rounded-xl border border-gray-200 bg-white shadow-xl"
                  ref={categoriesPanelRef}
                >
                  <div className="p-3">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      {categoryLabel}
                    </p>

                    <div className="max-h-[180px] overflow-y-auto">
                      {filteredCats.length > 0 ? (
                        filteredCats.map((cat) => {
                          const active = pendingCategoryIds.includes(cat.id)

                          return (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => {
                                if (allowCategoryMultiSelect) {
                                  setPendingCategoryIds((prev) =>
                                    prev.includes(cat.id)
                                      ? prev.filter((id) => id !== cat.id)
                                      : [...prev, cat.id]
                                  )
                                } else {
                                  setPendingCategoryIds(active ? [] : [cat.id])
                                }
                              }}
                              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-all ${
                                active ? 'bg-[#FFF0F3]' : 'hover:bg-gray-50'
                              }`}
                            >
                              <span
                                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border-2 transition-all ${
                                  active
                                    ? 'border-[#F71749] bg-[#F71749]'
                                    : 'border-gray-300'
                                }`}
                              >
                                {active && (
                                  <svg
                                    className="h-2.5 w-2.5 text-white"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                    strokeWidth={3}
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      d="M5 13l4 4L19 7"
                                    />
                                  </svg>
                                )}
                              </span>

                              <span className={active ? 'font-medium text-gray-900' : 'text-gray-600'}>
                                {cat.name}
                              </span>
                            </button>
                          )
                        })
                      ) : (
                        <p className="py-5 text-center text-sm text-gray-400">
                          {noCategoriesFoundText}
                        </p>
                      )}
                    </div>

                    <div className="mt-3 flex gap-2 border-t border-gray-100 pt-3">
                      <button
                        type="button"
                        onClick={() => setPendingCategoryIds([])}
                        className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50"
                      >
                        {clearFiltersLabel}
                      </button>

                      <button
                        type="button"
                        onClick={applyCategories}
                        className="flex-1 rounded-lg bg-primary py-2 text-sm font-semibold text-white transition-colors hover:bg-primary/90"
                      >
                        Apply Filters
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {priceRangeEnabled && (
            <div className={`relative w-full md:w-[220px] md:flex-shrink-0 ${cellClass}`} ref={priceRef}>
              <button
                type="button"
                onClick={() => setPriceOpen((p) => !p)}
                className={`${buttonBaseClass} ${priceOpen ? 'bg-gray-50' : ''}`}
              >
                <span className="whitespace-nowrap text-xs font-medium text-gray-500">
                  {priceRangeLabel}
                </span>

                <div className="flex items-center gap-1.5">
                  <span className="whitespace-nowrap text-sm font-semibold text-gray-900">
                    {priceDisplay}
                  </span>

                  <ChevronDown
                    className={`h-4 w-4 text-gray-500 transition-transform ${
                      priceOpen ? 'rotate-180' : ''
                    }`}
                  />
                </div>
              </button>

              {priceOpen && (
                <div className="absolute left-0 top-full z-[60] mt-1 w-[min(300px,calc(100vw-1.5rem))] rounded-xl border border-gray-200 bg-white p-4 shadow-xl sm:left-auto sm:right-0">
                  <div className="mb-4 grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1.5 block text-xs text-gray-500">From</label>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={priceRangeMinLimit}
                        max={priceRangeMaxLimit}
                        step={priceRangeStep}
                        value={tempPriceMin ?? ''}
                        onChange={(e) =>
                          setTempPriceMin(e.target.value === '' ? null : Number(e.target.value))
                        }
                        placeholder="0"
                        className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#F71749]"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs text-gray-500">Up to</label>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={priceRangeMinLimit}
                        max={priceRangeMaxLimit}
                        step={priceRangeStep}
                        value={tempPriceMax ?? ''}
                        onChange={(e) =>
                          setTempPriceMax(e.target.value === '' ? null : Number(e.target.value))
                        }
                        placeholder="Any"
                        className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#F71749]"
                      />
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setTempPriceMin(null)
                        setTempPriceMax(null)
                        onPriceRangeChange?.(null, null)
                        setPriceOpen(false)
                      }}
                      className="rounded-xl border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
                    >
                      Clear
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onPriceRangeChange?.(tempPriceMin, tempPriceMax)
                        setPriceOpen(false)
                      }}
                      className="flex-1 rounded-xl bg-primary py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary/90"
                    >
                      Apply Filters
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {(dateFromEnabled || dateToEnabled) && (
            <div className={`relative w-full md:w-[240px] md:flex-shrink-0 ${cellClass}`} ref={dateRef}>
              <button
                type="button"
                onClick={() => setDateOpen((p) => !p)}
                className={`${buttonBaseClass} ${dateOpen ? 'bg-gray-50' : ''}`}
              >
                <span className="whitespace-nowrap text-xs font-medium text-gray-500">
                  {dateFromEnabled && dateToEnabled ? 'Date range' : dateFromEnabled ? dateFromLabel : dateToLabel}
                </span>

                <div className="flex items-center gap-1.5">
                  <span className="whitespace-nowrap text-sm font-semibold text-gray-900">
                    {dateDisplay}
                  </span>

                  <ChevronDown
                    className={`h-4 w-4 text-gray-500 transition-transform ${
                      dateOpen ? 'rotate-180' : ''
                    }`}
                  />
                </div>
              </button>

              {dateOpen && (
                <div className="absolute left-0 top-full z-[60] mt-1 w-[min(320px,calc(100vw-1.5rem))] rounded-xl border border-gray-200 bg-white p-4 shadow-xl">
                  <div className={`mb-4 grid gap-3 ${dateFromEnabled && dateToEnabled ? 'grid-cols-2' : 'grid-cols-1'}`}>
                    {dateFromEnabled && (
                      <div>
                        <label className="mb-1.5 block text-xs text-gray-500">
                          {dateFromLabel}
                        </label>

                        <input
                          type="date"
                          value={tempDateFrom}
                          onChange={(e) => setTempDateFrom(e.target.value)}
                          className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#F71749]"
                        />
                      </div>
                    )}

                    {dateToEnabled && (
                      <div>
                        <label className="mb-1.5 block text-xs text-gray-500">
                          {dateToLabel}
                        </label>

                        <input
                          type="date"
                          value={tempDateTo}
                          onChange={(e) => setTempDateTo(e.target.value)}
                          className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#F71749]"
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setTempDateFrom('')
                        setTempDateTo('')
                        onDateFromChange?.('')
                        onDateToChange?.('')
                        setDateOpen(false)
                      }}
                      className="rounded-xl border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
                    >
                      Clear
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onDateFromChange?.(tempDateFrom)
                        onDateToChange?.(tempDateTo)
                        setDateOpen(false)
                      }}
                      className="flex-1 rounded-xl bg-primary py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary/90"
                    >
                      Apply Filters
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {cityEnabled && (
            <div className={`relative w-full md:w-[180px] md:flex-shrink-0 ${cellClass}`} ref={cityRef}>
              <button
                type="button"
                onClick={() => setCityOpen((p) => !p)}
                className={`${buttonBaseClass} ${cityOpen ? 'bg-gray-50' : ''}`}
              >
                <span className="whitespace-nowrap text-xs font-medium text-gray-500">
                  {cityPlaceholder || 'City'}
                </span>

                <div className="flex items-center gap-1.5">
                  <span className="whitespace-nowrap text-sm font-semibold text-gray-900">
                    {cityDisplay}
                  </span>

                  <ChevronDown
                    className={`h-4 w-4 text-gray-500 transition-transform ${
                      cityOpen ? 'rotate-180' : ''
                    }`}
                  />
                </div>
              </button>

              {cityOpen && (
                <div className="absolute left-0 top-full z-[60] mt-1 w-[min(280px,calc(100vw-1.5rem))] rounded-xl border border-gray-200 bg-white p-4 shadow-xl sm:left-auto sm:right-0">
                  <label className="mb-1.5 block text-xs text-gray-500">
                    {cityPlaceholder || 'City'}
                  </label>

                  <input
                    type="text"
                    placeholder={cityPlaceholder}
                    value={tempCity}
                    onChange={(e) => setTempCity(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#F71749]"
                  />

                  <div className="mt-4 flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setTempCity('')
                        onCityChange?.('')
                        setCityOpen(false)
                      }}
                      className="rounded-xl border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
                    >
                      Clear
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onCityChange?.(tempCity)
                        setCityOpen(false)
                      }}
                      className="flex-1 rounded-xl bg-primary py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary/90"
                    >
                      Apply Filters
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {renderSelectDropdown({
            enabled: statusesEnabled,
            options: statusesOptions,
            value: statusesValue,
            onChange: onStatusesChange,
            label: statusesLabel,
            open: statusesOpen,
            setOpen: setStatusesOpen,
            ref: statusesRef,
          })}

          {renderSelectDropdown({
            enabled: visibilitiesEnabled,
            options: visibilitiesOptions,
            value: visibilitiesValue,
            onChange: onVisibilitiesChange,
            label: visibilitiesLabel,
            open: visibilitiesOpen,
            setOpen: setVisibilitiesOpen,
            ref: visibilitiesRef,
          })}

          {renderSelectDropdown({
            enabled: isFeaturedEnabled,
            options: isFeaturedOptions,
            value: isFeaturedValue,
            onChange: onIsFeaturedChange,
            label: isFeaturedLabel,
            open: isFeaturedOpen,
            setOpen: setIsFeaturedOpen,
            ref: isFeaturedRef,
          })}

          {privateLinkTokenEnabled && (
            <div className={`flex min-w-[230px] items-center gap-3 px-4 ${cellClass}`}>
              <input
                type="text"
                placeholder={privateLinkTokenPlaceholder}
                value={privateLinkTokenValue}
                onChange={(e) => onPrivateLinkTokenChange?.(e.target.value)}
                className="min-w-0 flex-1 bg-transparent py-2 text-sm text-gray-900 outline-none placeholder:text-gray-400"
              />
            </div>
          )}

          {userIdEnabled && (
            <div className={`flex min-w-[230px] items-center gap-3 px-4 ${cellClass}`}>
              <input
                type="text"
                placeholder={userIdPlaceholder}
                value={userIdValue}
                onChange={(e) => onUserIdChange?.(e.target.value)}
                className="min-w-0 flex-1 bg-transparent py-2 text-sm text-gray-900 outline-none placeholder:text-gray-400"
              />
            </div>
          )}

          {renderSelectDropdown({
            enabled: ticketModeEnabled,
            options: ticketModeOptions,
            value: ticketModeValue,
            onChange: onTicketModeChange,
            label: ticketModeLabel,
            open: ticketModeOpen,
            setOpen: setTicketModeOpen,
            ref: ticketModeRef,
            widthClass: 'md:w-[220px]',
          })}

          {renderSelectDropdown({
            enabled: sortByEnabled,
            options: sortByOptions,
            value: sortByValue,
            onChange: onSortByChange,
            label: sortByLabel,
            open: sortByOpen,
            setOpen: setSortByOpen,
            ref: sortByRef,
          })}

          {renderSelectDropdown({
            enabled: sortOrderEnabled,
            options: sortOrderOptions,
            value: sortOrderValue,
            onChange: onSortOrderChange,
            label: sortOrderLabel,
            open: sortOrderOpen,
            setOpen: setSortOrderOpen,
            ref: sortOrderRef,
          })}

          {onClearFilters && (
            <div className={`flex items-center px-3 ${cellClass}`}>
              <button
                type="button"
                onClick={onClearFilters}
                className="h-10 rounded-xl border border-gray-200 px-4 text-sm font-semibold text-gray-600 transition hover:border-primary/30 hover:text-primary"
              >
                {clearFiltersLabel}
              </button>
            </div>
          )}
        </div>

        {skillsEnabled && availableSkills.length > 0 && (
          <div className="border-t border-gray-100 px-4 py-3 lg:hidden">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
              {skillsLabel}
            </p>

            <div className="overflow-x-auto">
              <div className="flex min-w-max gap-2">
                {availableSkills.map((skill) => {
                  const active = selectedSkillIds.includes(skill.id)

                  return (
                    <button
                      key={skill.id}
                      type="button"
                      onClick={() => onSkillToggle?.(skill.id)}
                      className={`whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? 'border-[#F71749] bg-[#F71749] text-white'
                          : 'border-gray-300 bg-white text-gray-700'
                      }`}
                    >
                      {skill.name}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {categoriesEnabled && availableCategories.length > 0 && (
          <div className="border-t border-gray-100 px-4 py-3 lg:hidden">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
              {categoryLabel}
            </p>

            <div className="overflow-x-auto">
              <div className="flex min-w-max gap-2">
                {availableCategories.map((category) => {
                  const active = selectedCategoryIds.includes(category.id)

                  return (
                    <button
                      key={category.id}
                      type="button"
                      onClick={() => onCategoryToggle?.(category.id)}
                      className={`whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? 'border-[#F71749] bg-[#F71749] text-white'
                          : 'border-gray-300 bg-white text-gray-700'
                      }`}
                    >
                      {category.name}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {(selectedSkillObjects.length > 0 || selectedCatObjects.length > 0) && (
          <div className="space-y-4 border-t border-gray-100 px-4 py-4">
            {selectedSkillObjects.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                  {skillsLabel}
                </p>

                <div className="flex max-h-[100px] flex-wrap gap-2 overflow-y-auto">
                  {selectedSkillObjects.map((skill) => (
                    <span
                      key={skill.id}
                      className="inline-flex items-center gap-2 rounded-full border-2 border-[#F71749] bg-[#F71749] px-4 py-2 text-sm font-medium text-white"
                    >
                      <span>{skill.name}</span>

                      <button
                        type="button"
                        onClick={() => removeSkillChip(skill.id)}
                        className="inline-flex items-center justify-center rounded-full text-white/80 transition-colors hover:text-white focus:outline-none"
                        aria-label={`Remove ${skill.name}`}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {selectedCatObjects.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                  {categoryLabel}
                </p>

                <div className="flex max-h-[100px] flex-wrap gap-2 overflow-y-auto">
                  {selectedCatObjects.map((cat) => (
                    <span
                      key={cat.id}
                      className="inline-flex items-center gap-2 rounded-full border-2 border-[#F71749] bg-[#F71749] px-4 py-2 text-sm font-medium text-white"
                    >
                      <span>{cat.name}</span>

                      <button
                        type="button"
                        onClick={() => removeCategoryChip(cat.id)}
                        className="inline-flex items-center justify-center rounded-full text-white/80 transition-colors hover:text-white focus:outline-none"
                        aria-label={`Remove ${cat.name}`}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}