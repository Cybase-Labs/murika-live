'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ChevronDown, Search, Loader2, X } from 'lucide-react';
import { useDebounce } from '@/hooks/useDebounce';

interface PaginatedResponse {
    data: any[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
}

interface SearchableSelectProps {
    value: string;
    onChange: (value: string) => void;
    onBlur?: () => void;
    placeholder?: string;
    error?: string;
    touched?: boolean;
    fetchFunction: (page: number, limit: number, search?: string) => Promise<PaginatedResponse>;
    displayField: string; // Field to display in dropdown (e.g., 'skill_name')
    valueField: string; // Field to use as value (e.g., 'skill_name' or 'id')
    label?: string;
}

export default function SearchableSelect({
    value,
    onChange,
    onBlur,
    placeholder = 'Select...',
    error,
    touched,
    fetchFunction,
    displayField,
    valueField,
    label,
}: SearchableSelectProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [items, setItems] = useState<any[]>([]);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);
    const [isLoading, setIsLoading] = useState(false);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [selectedItem, setSelectedItem] = useState<any>(null);

    const dropdownRef = useRef<HTMLDivElement>(null);
    const observerTarget = useRef<HTMLDivElement>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);

    const debouncedSearchTerm = useDebounce(searchTerm, 500);

    // Fetch items
    const fetchItems = useCallback(async (pageNum: number, search?: string, append: boolean = false) => {
        try {
            if (pageNum === 1) {
                setIsLoading(true);
            } else {
                setIsLoadingMore(true);
            }

            const response = await fetchFunction(pageNum, 10, search);

            if (append) {
                setItems(prev => [...prev, ...response.data]);
            } else {
                setItems(response.data);
            }

            setHasMore(response.hasNextPage);
            setPage(pageNum);
        } catch (error) {
            console.error('Error fetching items:', error);
            setItems([]);
            setHasMore(false);
        } finally {
            setIsLoading(false);
            setIsLoadingMore(false);
        }
    }, [fetchFunction]);

    // Initial load and search
    useEffect(() => {
        if (isOpen) {
            fetchItems(1, debouncedSearchTerm);
        }
    }, [debouncedSearchTerm, isOpen, fetchItems]);

    // Infinite scroll observer
    useEffect(() => {
        if (!isOpen || !hasMore || isLoadingMore) return;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting && hasMore && !isLoadingMore) {
                    fetchItems(page + 1, debouncedSearchTerm, true);
                }
            },
            { threshold: 0.1 }
        );

        const currentTarget = observerTarget.current;
        if (currentTarget) {
            observer.observe(currentTarget);
        }

        return () => {
            if (currentTarget) {
                observer.unobserve(currentTarget);
            }
        };
    }, [isOpen, hasMore, isLoadingMore, page, debouncedSearchTerm, fetchItems]);

    // Click outside to close
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
                onBlur?.();
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen, onBlur]);

    // Focus search input when dropdown opens
    useEffect(() => {
        if (isOpen && searchInputRef.current) {
            searchInputRef.current.focus();
        }
    }, [isOpen]);

    const handleSelect = (item: any) => {
        const selectedValue = item[valueField];
        onChange(selectedValue);
        setSelectedItem(item);
        setIsOpen(false);
        setSearchTerm('');
    };

    const handleClear = (e: React.MouseEvent) => {
        e.stopPropagation();
        onChange('');
        setSelectedItem(null);
        setSearchTerm('');
    };

    const displayValue = selectedItem ? selectedItem[displayField] : value;

    return (
        <div className="relative w-full" ref={dropdownRef}>
            {label && (
                <label className="block text-sm font-medium text-gray-700 mb-1">
                    {label}
                </label>
            )}

            {/* Select Button */}
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className={`w-full px-4 py-2.5 text-left bg-white border rounded-lg flex items-center justify-between transition-all ${error && touched
                        ? 'border-red-500 focus:ring-2 focus:ring-red-200'
                        : 'border-gray-300 focus:border-primary focus:ring-2 focus:ring-[#ffd9e4]'
                    } ${isOpen ? 'ring-2 ring-[#ffd9e4] border-primary' : ''}`}
            >
                <span className={displayValue ? 'text-gray-900' : 'text-gray-400'}>
                    {displayValue || placeholder}
                </span>
                <div className="flex items-center gap-2">
                    {value && (
                        <X
                            className="w-4 h-4 text-gray-400 hover:text-gray-600"
                            onClick={handleClear}
                        />
                    )}
                    <ChevronDown
                        className={`w-5 h-5 text-gray-400 transition-transform ${isOpen ? 'transform rotate-180' : ''
                            }`}
                    />
                </div>
            </button>

            {/* Error Message */}
            {error && touched && (
                <p className="mt-1 text-sm text-red-600">{error}</p>
            )}

            {/* Dropdown */}
            {isOpen && (
                <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-80 overflow-hidden flex flex-col">
                    {/* Search Input */}
                    <div className="p-2 border-b border-gray-200 sticky top-0 bg-white">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <input
                                ref={searchInputRef}
                                type="text"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="Search..."
                                className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#ffd9e4] focus:border-primary"
                            />
                        </div>
                    </div>

                    {/* Items List */}
                    <div className="overflow-y-auto flex-1">
                        {isLoading ? (
                            // Initial loading skeleton
                            <div className="p-2 space-y-1">
                                {[...Array(5)].map((_, i) => (
                                    <div
                                        key={i}
                                        className="h-10 bg-gray-100 rounded animate-pulse"
                                    />
                                ))}
                            </div>
                        ) : items.length === 0 ? (
                            // No results
                            <div className="p-8 text-center text-gray-500">
                                <p className="text-sm">No results found</p>
                                {searchTerm && (
                                    <p className="text-xs mt-1">Try a different search term</p>
                                )}
                            </div>
                        ) : (
                            // Items
                            <>
                                {items.map((item, index) => (
                                    <button
                                        key={item.id || index}
                                        type="button"
                                        onClick={() => handleSelect(item)}
                                        className={`w-full px-4 py-2.5 text-left hover:bg-[#fff0f4] transition-colors ${value === item[valueField]
                                                ? 'bg-[#fff0f4] text-primary font-medium'
                                                : 'text-gray-700'
                                            }`}
                                    >
                                        {item[displayField]}
                                    </button>
                                ))}

                                {/* Loading more indicator */}
                                {isLoadingMore && (
                                    <div className="p-4 flex items-center justify-center">
                                        <Loader2 className="w-5 h-5 text-primary animate-spin" />
                                        <span className="ml-2 text-sm text-gray-500">Loading more...</span>
                                    </div>
                                )}

                                {/* Intersection observer target */}
                                {hasMore && !isLoadingMore && (
                                    <div ref={observerTarget} className="h-4" />
                                )}

                                {/* End of list */}
                                {!hasMore && items.length > 0 && (
                                    <div className="p-3 text-center text-xs text-gray-400 border-t border-gray-100">
                                        No more items
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
