'use client'

import React, { useEffect, useRef, useState } from 'react'
import { Search, X } from 'lucide-react'
import { useTranslations } from 'next-intl'

interface CategoryOption {
  id: string
  name: string
}

interface PortfolioFilterBarProps {
  searchPlaceholder?: string
  searchValue?: string
  onSearchChange?: (value: string) => void

  categories?: CategoryOption[]
  selectedCategoryIds?: string[]
  onCategoryToggle?: (categoryId: string) => void
  selectedCategoriesLabel?: string
  allCategoriesLabel?: string
  searchCategoriesPlaceholder?: string
  noCategoriesFoundText?: string
  categoriesResultCount?: number

  onClearFilters?: () => void
  clearFiltersLabel?: string
  multiSelectEnabled?: boolean

  filtersTabLabel?: string
  totalResultCount?: number
}

export default function PortfolioFilterBar({
  searchPlaceholder,
  searchValue = '',
  onSearchChange,

  categories = [],
  selectedCategoryIds = [],
  onCategoryToggle,
  selectedCategoriesLabel,
  allCategoriesLabel,
  searchCategoriesPlaceholder,
  noCategoriesFoundText,

  clearFiltersLabel,
  multiSelectEnabled = true,
}: PortfolioFilterBarProps) {
  const t = useTranslations('landing')
  const [catSearch, setCatSearch] = useState('')
  const [pendingCategoryIds, setPendingCategoryIds] = useState<string[]>(selectedCategoryIds)
  const [showCategoryPanel, setShowCategoryPanel] = useState(false)
  const categoriesFieldRef = useRef<HTMLDivElement>(null)
  const categoriesPanelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setPendingCategoryIds(selectedCategoryIds)
  }, [selectedCategoryIds])

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (
        categoriesFieldRef.current &&
        !categoriesFieldRef.current.contains(e.target as Node) &&
        !categoriesPanelRef.current?.contains(e.target as Node)
      ) {
        setShowCategoryPanel(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const labels = {
    searchPlaceholder: searchPlaceholder ?? t('searchPortfoliosPlaceholder'),
    selectedCategoriesLabel: selectedCategoriesLabel ?? t('selectedCategories'),
    allCategoriesLabel: allCategoriesLabel ?? t('eventsAllCategories'),
    searchCategoriesPlaceholder: searchCategoriesPlaceholder ?? t('searchCategoriesPlaceholder'),
    noCategoriesFoundText: noCategoriesFoundText ?? t('noCategoriesFound'),
    clearFiltersLabel: clearFiltersLabel ?? t('clearFilters'),
  }

  const filteredCats = categories.filter(c => c.name.toLowerCase().includes(catSearch.toLowerCase()))
  const selectedCatObjects = selectedCategoryIds
    .map(id => categories.find(c => c.id === id))
    .filter(Boolean) as CategoryOption[]
  const anyPanelOpen = showCategoryPanel

  const applyCategories = () => {
    const toAdd = pendingCategoryIds.filter(id => !selectedCategoryIds.includes(id))
    const toRemove = selectedCategoryIds.filter(id => !pendingCategoryIds.includes(id))
    toRemove.forEach(id => onCategoryToggle?.(id))
    toAdd.forEach(id => onCategoryToggle?.(id))
    setShowCategoryPanel(false)
  }

  const removeCategoryChip = (categoryId: string) => {
    setPendingCategoryIds(prev => prev.filter(id => id !== categoryId))
    if (selectedCategoryIds.includes(categoryId)) {
      onCategoryToggle?.(categoryId)
    }
  }

  return (
    <div className={`relative isolate w-full px-1 sm:px-0 ${anyPanelOpen ? 'z-[80]' : 'z-[20]'}`}>
      <div className="w-full bg-white border border-gray-200 rounded-2xl shadow-sm">
        <div className="relative z-10 flex flex-wrap md:flex-nowrap items-stretch divide-y md:divide-y-0 md:divide-x divide-gray-200 min-h-[60px]">
          <div className="flex-1 w-full min-w-0 sm:min-w-[240px] flex items-center px-4 gap-3">
            <Search className="w-5 h-5 text-gray-400 flex-shrink-0" />
            <input
              type="text"
              placeholder={labels.searchPlaceholder}
              value={searchValue}
              onChange={e => onSearchChange?.(e.target.value)}
              className="flex-1 min-w-0 py-2 text-sm text-gray-900 placeholder-gray-400 outline-none bg-transparent"
            />
          </div>

          {categories.length > 0 && (
            <div className="relative hidden lg:flex w-full min-w-0 sm:min-w-[280px] md:min-w-[380px] items-center px-4 gap-3" ref={categoriesFieldRef}>
              <Search className="w-5 h-5 text-gray-400 flex-shrink-0" />
              <input
                type="text"
                value={catSearch}
                onFocus={() => setShowCategoryPanel(true)}
                onClick={() => setShowCategoryPanel(true)}
                onChange={e => {
                  setCatSearch(e.target.value)
                  setShowCategoryPanel(true)
                }}
                placeholder={`${labels.selectedCategoriesLabel}: ${labels.searchCategoriesPlaceholder || labels.allCategoriesLabel}`}
                className="w-full min-w-0 py-2 text-sm text-gray-900 placeholder-gray-400 outline-none bg-transparent"
              />

              {showCategoryPanel && categories.length > 0 && (
                <div className="absolute top-full right-0 mt-1 z-[60] w-[min(420px,calc(100vw-2rem))] md:w-[min(420px,calc(100vw-4rem))] lg:w-[min(420px,calc(100vw-8rem))] bg-white border border-gray-200 rounded-xl shadow-xl" ref={categoriesPanelRef}>
                  <div className="p-3">
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">{labels.selectedCategoriesLabel}</p>
                    <div className="overflow-y-auto" style={{ maxHeight: '180px' }}>
                      {filteredCats.length > 0 ? (
                        filteredCats.map(cat => {
                          const active = pendingCategoryIds.includes(cat.id)
                          return (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() =>
                                setPendingCategoryIds(prev => {
                                  const active = prev.includes(cat.id)
                                  if (multiSelectEnabled) {
                                    return active ? prev.filter(id => id !== cat.id) : [...prev, cat.id]
                                  }
                                  return active ? [] : [cat.id]
                                })
                              }
                              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all text-left ${active ? 'bg-[#FFF0F3]' : 'hover:bg-gray-50'}`}
                            >
                              <span className={`w-4 h-4 flex-shrink-0 rounded border-2 flex items-center justify-center transition-all ${active ? 'bg-[#F71749] border-[#F71749]' : 'border-gray-300'}`}>
                                {active && (
                                  <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                  </svg>
                                )}
                              </span>
                              <span className={active ? 'text-gray-900 font-medium' : 'text-gray-600'}>{cat.name}</span>
                            </button>
                          )
                        })
                      ) : (
                        <p className="text-sm text-gray-400 py-5 text-center">{labels.noCategoriesFoundText}</p>
                      )}
                    </div>
                    <div className="mt-3 pt-3 border-t border-gray-100 flex gap-2">
                      <button
                        type="button"
                        onClick={() => setPendingCategoryIds([])}
                        className="px-4 py-2 text-sm font-semibold text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                      >
                        {labels.clearFiltersLabel}
                      </button>
                      <button
                        type="button"
                        onClick={applyCategories}
                        className="flex-1 py-2 text-sm font-semibold text-white bg-primary rounded-lg hover:bg-gray-800 transition-colors"
                      >
                        Apply Filters
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {categories.length > 0 && (
          <div className="border-t border-gray-100 px-4 py-3 lg:hidden">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">{labels.selectedCategoriesLabel}</p>
            <div className="overflow-x-auto">
              <div className="flex min-w-max gap-2">
                {categories.map((cat) => {
                  const active = selectedCategoryIds.includes(cat.id)
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => onCategoryToggle?.(cat.id)}
                      className={`whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? 'border-[#F71749] bg-[#F71749] text-white'
                          : 'border-gray-300 bg-white text-gray-700'
                      }`}
                    >
                      {cat.name}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {selectedCatObjects.length > 0 && (
          <div className="border-t border-gray-100 px-4 py-4">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">{labels.selectedCategoriesLabel}</p>
            <div className="flex flex-wrap gap-2 max-h-[100px] overflow-y-auto">
              {selectedCatObjects.map(cat => (
                <span key={cat.id} className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium border-2 bg-[#F71749] border-[#F71749] text-white">
                  <span>{cat.name}</span>
                  <button
                    type="button"
                    onClick={() => removeCategoryChip(cat.id)}
                    className="inline-flex items-center justify-center rounded-full text-white/80 transition-colors hover:text-white focus:outline-none"
                    aria-label={`Remove ${cat.name}`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
