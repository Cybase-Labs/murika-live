'use client';

import React from 'react';
import {
  AsYouType,
  getCountries,
  getCountryCallingCode,
  parsePhoneNumberFromString,
  type CountryCode,
} from 'libphonenumber-js';

// ─── Shared helpers ──────────────────────────────────────────────────────────

const countryNameFormatter =
  typeof Intl !== 'undefined' && typeof Intl.DisplayNames === 'function'
    ? new Intl.DisplayNames(['en'], { type: 'region' })
    : null;

const countryCodeToFlag = (code: string): string => {
  if (!code || code.length !== 2) return '';
  return code
    .toUpperCase()
    .split('')
    .map((c) => String.fromCodePoint(127397 + c.charCodeAt(0)))
    .join('');
};

interface CountryOption {
  countryCode: CountryCode;
  countryName: string;
  dialCode: string;
  flag: string;
}

const countryOptions: CountryOption[] = getCountries()
  .map((country) => {
    const countryCode = country as CountryCode;
    return {
      countryCode,
      countryName: countryNameFormatter?.of(countryCode) ?? countryCode,
      dialCode: `+${getCountryCallingCode(countryCode)}`,
      flag: countryCodeToFlag(countryCode),
    };
  })
  .sort((a, b) => a.countryName.localeCompare(b.countryName));

// ─── BaseInput ───────────────────────────────────────────────────────────────

interface BaseInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  touched?: boolean;
  isValidating?: boolean;
}

export const BaseInput = ({
  label,
  error,
  touched,
  isValidating,
  className,
  id,
  ...props
}: BaseInputProps) => {
  const hasError = touched && !!error;
  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={id}
          className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-widest"
        >
          {label}
        </label>
      )}
      <div className="relative">
        <input
          id={id}
          className={`
            w-full px-4 py-2.5 text-sm text-gray-900 bg-white border rounded-full
            focus:outline-none focus:ring-2 focus:ring-[#F71749]/30 focus:border-[#F71749]
            transition-colors placeholder:text-gray-500
            disabled:bg-gray-50 disabled:text-gray-600 disabled:cursor-not-allowed disabled:opacity-100
            ${hasError ? 'border-red-400 ring-2 ring-red-100' : 'border-gray-200 hover:border-gray-300'}
            ${isValidating ? 'pr-10' : ''}
            ${className ?? ''}
          `}
          {...props}
        />
        {isValidating && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            <div className="w-4 h-4 border-2 border-[#F71749] border-t-transparent rounded-full animate-spin" />
          </div>
        )}
      </div>
      {hasError && (
        <p className="mt-1.5 text-xs text-red-500 flex items-center gap-1.5">
          <span className="w-1 h-1 rounded-full bg-red-500 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
};

// ─── CountryDropdown ─────────────────────────────────────────────────────────

interface CountryDropdownProps {
  value: CountryCode;
  onChange: (country: CountryCode) => void;
  disabled?: boolean;
}

const CountryDropdown = ({ value, onChange, disabled }: CountryDropdownProps) => {
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const dropdownRef = React.useRef<HTMLDivElement>(null);
  const searchRef = React.useRef<HTMLInputElement>(null);
  const listRef = React.useRef<HTMLUListElement>(null);

  const selected = countryOptions.find((c) => c.countryCode === value) ?? countryOptions[0];

  const filtered = React.useMemo(() => {
    const q = search.toLowerCase();
    if (!q) return countryOptions;
    return countryOptions.filter(
      (c) =>
        c.countryName.toLowerCase().includes(q) ||
        c.dialCode.includes(q) ||
        c.countryCode.toLowerCase().includes(q)
    );
  }, [search]);

  // Close on outside click
  React.useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
        setSearch('');
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Focus search when opened
  React.useEffect(() => {
    if (open) setTimeout(() => searchRef.current?.focus(), 50);
  }, [open]);

  const handleSelect = (code: CountryCode) => {
    onChange(code);
    setOpen(false);
    setSearch('');
  };

  return (
    <div ref={dropdownRef} className="relative shrink-0">
      {/* Trigger button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        className={`
          flex items-center gap-1.5 h-full pl-3 pr-2 rounded-l-full
          border-r border-gray-200 bg-transparent
          text-sm text-gray-700 font-medium
          focus:outline-none transition-colors
          ${disabled ? 'cursor-not-allowed opacity-50' : 'hover:bg-gray-50 cursor-pointer'}
        `}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Select country"
      >
        <span className="text-base leading-none">{selected.flag}</span>
        <span className="text-gray-500 text-xs tabular-nums">{selected.dialCode}</span>
        {/* chevron */}
        <svg
          className={`w-3 h-3 text-gray-400 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          viewBox="0 0 12 12"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <path d="M2 4l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {/* Dropdown panel */}
      {open && (
        <div
          className="
            absolute left-0 top-[calc(100%+6px)] z-50 w-72
            bg-white border border-gray-200 rounded-2xl shadow-xl shadow-black/8
            overflow-hidden
            animate-in fade-in slide-in-from-top-1 duration-150
          "
          role="listbox"
        >
          {/* Search */}
          <div className="p-2 border-b border-gray-100">
            <div className="relative">
              <svg
                className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <circle cx="7" cy="7" r="5" />
                <path d="M11 11l3 3" strokeLinecap="round" />
              </svg>
              <input
                ref={searchRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search country or code…"
                className="
                  w-full pl-8 pr-3 py-2 text-xs bg-gray-50 border border-gray-200
                  rounded-xl focus:outline-none focus:border-[#F71749] focus:ring-1
                  focus:ring-[#F71749]/20 placeholder:text-gray-500 transition-colors
                "
              />
            </div>
          </div>

          {/* List */}
          <ul
            ref={listRef}
            className="max-h-56 overflow-y-auto py-1 scrollbar-thin scrollbar-thumb-gray-200"
          >
            {filtered.length === 0 ? (
              <li className="px-4 py-3 text-xs text-gray-400 text-center">No countries found</li>
            ) : (
              filtered.map((country) => {
                const isSelected = country.countryCode === value;
                return (
                  <li
                    key={country.countryCode}
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelect(country.countryCode)}
                    className={`
                      flex items-center gap-3 px-3 py-2.5 cursor-pointer transition-colors
                      ${isSelected
                        ? 'bg-[#F71749]/6 text-[#F71749]'
                        : 'hover:bg-gray-50 text-gray-700'}
                    `}
                  >
                    <span className="text-lg leading-none w-7 text-center shrink-0">
                      {country.flag}
                    </span>
                    <span className="flex-1 text-xs font-medium truncate">
                      {country.countryName}
                    </span>
                    <span
                      className={`text-xs tabular-nums shrink-0 ${
                        isSelected ? 'text-[#F71749]' : 'text-gray-400'
                      }`}
                    >
                      {country.dialCode}
                    </span>
                    {isSelected && (
                      <svg
                        className="w-3.5 h-3.5 text-[#F71749] shrink-0"
                        viewBox="0 0 14 14"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <path d="M2 7l3.5 3.5L12 3" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
};

// ─── PhoneInputWithCountry ───────────────────────────────────────────────────

interface PhoneInputWithCountryProps {
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  label?: string;
  error?: string;
  touched?: boolean;
  isValidating?: boolean;
  placeholder?: string;
  id?: string;
  defaultCountry?: CountryCode;
  disabled?: boolean;
  showCountrySelector?: boolean;
}

export const PhoneInputWithCountry = ({
  value,
  onChange,
  onBlur,
  label,
  error,
  touched,
  isValidating,
  placeholder,
  id,
  defaultCountry = 'RW',
  disabled,
  showCountrySelector = true,
}: PhoneInputWithCountryProps) => {
  const hasError = touched && !!error;
  const [selectedCountry, setSelectedCountry] = React.useState<CountryCode>(defaultCountry);

  React.useEffect(() => {
    const trimmedValue = value?.trim() || '';
    if (!trimmedValue) return;

    const parsed = parsePhoneNumberFromString(trimmedValue);
    if (parsed?.country && parsed.country !== selectedCountry) {
      setSelectedCountry(parsed.country);
    }
  }, [value, selectedCountry]);

  const handlePhoneInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputValue = e.target.value;
    const isInternational = inputValue.trim().startsWith('+');
    const asYouType = isInternational
      ? new AsYouType()
      : new AsYouType(showCountrySelector ? selectedCountry : defaultCountry);
    onChange(asYouType.input(inputValue));
  };

  const handleCountryChange = (nextCountry: CountryCode) => {
    setSelectedCountry(nextCountry);
    if (!value?.trim()) return;
    const asYouType = new AsYouType(nextCountry);
    onChange(asYouType.input(value));
  };

  const handleBlur = () => {
    const trimmedValue = value?.trim() || '';
    if (!trimmedValue) { onBlur?.(); return; }

    const isInternational = trimmedValue.startsWith('+');
    const parseCountry = isInternational
      ? undefined
      : showCountrySelector ? selectedCountry : defaultCountry;

    const parsed = parsePhoneNumberFromString(trimmedValue, parseCountry);
    if (parsed?.isValid()) {
      if (parsed.country) setSelectedCountry(parsed.country);
      onChange(parsed.number);
    }
    onBlur?.();
  };

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={id}
          className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-widest"
        >
          {label}
        </label>
      )}

      <div
        className={`
          relative flex items-center bg-white border rounded-full transition-all duration-200
          ${hasError
            ? 'border-red-400 ring-2 ring-red-100'
            : 'border-gray-200 hover:border-gray-300 focus-within:border-[#F71749] focus-within:ring-2 focus-within:ring-[#F71749]/20'}
          ${disabled ? 'bg-gray-50' : ''}
        `}
      >
        {showCountrySelector && (
          <CountryDropdown
            value={selectedCountry}
            onChange={handleCountryChange}
            disabled={disabled}
          />
        )}

        <input
          id={id}
          type="tel"
          value={value}
          onChange={handlePhoneInput}
          onBlur={handleBlur}
          disabled={disabled}
          placeholder={placeholder ?? (showCountrySelector ? 'Phone number' : 'e.g. +1 404 345 6676')}
          className={`
            w-full py-2.5 text-sm bg-transparent focus:outline-none
            placeholder:text-gray-500 text-gray-900
            ${showCountrySelector ? 'px-3 rounded-r-full' : 'px-4 rounded-full'}
            ${isValidating ? 'pr-10' : ''}
            ${disabled ? 'text-gray-600 cursor-not-allowed opacity-100' : ''}
          `}
        />

        {isValidating && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            <div className="w-4 h-4 border-2 border-[#F71749] border-t-transparent rounded-full animate-spin" />
          </div>
        )}
      </div>

      {hasError && (
        <p className="mt-1.5 text-xs text-red-500 flex items-center gap-1.5">
          <span className="w-1 h-1 rounded-full bg-red-500 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
};

// ─── BaseTextArea ─────────────────────────────────────────────────────────────

interface BaseTextAreaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  touched?: boolean;
  maxLength?: number;
}

export const BaseTextArea = ({
  label,
  error,
  touched,
  maxLength,
  className,
  id,
  rows = 3,
  ...props
}: BaseTextAreaProps) => {
  const hasError = touched && !!error;
  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={id}
          className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-widest"
        >
          {label}
        </label>
      )}
      <textarea
        id={id}
        rows={rows}
        className={`
          w-full px-4 py-2.5 text-sm text-gray-900 bg-white border rounded-2xl
          focus:outline-none focus:ring-2 focus:ring-[#F71749]/20 focus:border-[#F71749]
          resize-y min-h-[60px] transition-colors placeholder:text-gray-500
          disabled:bg-gray-50 disabled:text-gray-600 disabled:cursor-not-allowed disabled:opacity-100
          ${hasError ? 'border-red-400 ring-2 ring-red-100' : 'border-gray-200 hover:border-gray-300'}
          ${className ?? ''}
        `}
        {...props}
      />
      {hasError && (
        <p className="mt-1.5 text-xs font-medium text-red-500 flex items-center gap-1.5">
          <span className="w-1 h-1 rounded-full bg-red-500 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
};

// ─── CheckboxField ────────────────────────────────────────────────────────────

interface CheckboxFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
}

export const CheckboxField = ({ label, className, id, ...props }: CheckboxFieldProps) => (
  <div className="flex items-center gap-3 group cursor-pointer">
    <input
      type="checkbox"
      id={id}
      className={`
        w-4 h-4 rounded border border-gray-300 text-[#F71749] accent-[#F71749]
        cursor-pointer transition-all duration-200
        ${className ?? ''}
      `}
      {...props}
    />
    <label
      htmlFor={id}
      className="text-sm text-gray-500 cursor-pointer group-hover:text-gray-900 transition-colors select-none"
    >
      {label}
    </label>
  </div>
);
