"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Search, X } from "lucide-react";
import type { EventType } from "@/services/events";

type SearchableEventTypeSelectProps = {
  options: EventType[];
  values: string[];
  loading: boolean;
  loadError: boolean;
  onChange: (values: string[]) => void;
  label?: string;
  className?: string;
};

export default function SearchableEventTypeSelect({
  options,
  values,
  loading,
  loadError,
  onChange,
  label = "Event type",
  className = "",
}: SearchableEventTypeSelectProps) {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const selected = options.filter((option) => values.includes(option.id));
  const filteredOptions = useMemo(() => {
    const query = search.trim().toLowerCase();
    return options.filter((option) => option.name.toLowerCase().includes(query));
  }, [options, search]);

  useEffect(() => {
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, []);

  return (
    <div ref={rootRef} className={`relative min-w-0 ${className}`}>
      <label htmlFor="event-type-search" className="mb-2 block text-sm font-semibold text-text-secondary">
        {label}
      </label>
      {selected.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-2">
          {selected.map((option) => (
            <span key={option.id} className="inline-flex items-center gap-2 rounded-full bg-primary px-3 py-1.5 text-sm font-semibold text-white">
              {option.name}
              <button
                type="button"
                onClick={() => onChange(values.filter((id) => id !== option.id))}
                className="rounded-full p-0.5 transition hover:bg-white/15"
                aria-label={`Remove ${option.name}`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
        <input
          id="event-type-search"
          role="combobox"
          aria-expanded={open}
          aria-controls="event-type-options"
          aria-autocomplete="list"
          autoComplete="off"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(event) => {
            if (event.key === "Escape") setOpen(false);
            if (event.key === "Enter" && open) {
              event.preventDefault();
              const firstAvailable = filteredOptions.find((option) => !values.includes(option.id));
              if (firstAvailable) {
                onChange([...values, firstAvailable.id]);
                setSearch("");
                setOpen(true);
              }
            }
          }}
          placeholder="Search event types..."
          className="w-full rounded-2xl border border-border bg-background-elevated py-3 pl-11 pr-4 text-sm text-text outline-none transition placeholder:text-text-muted focus:border-primary/60"
        />
      </div>
      {open && (
        <div
          id="event-type-options"
          role="listbox"
          aria-label="Event types"
          className="absolute left-0 top-full z-30 mt-2 max-h-64 w-full overflow-y-auto rounded-2xl border border-border bg-background-card p-1.5 shadow-xl"
        >
          {loading ? (
            <p className="px-3 py-4 text-sm text-text-muted">Loading event types…</p>
          ) : loadError ? (
            <p className="px-3 py-4 text-sm text-text-muted">Could not load event types. Try again shortly.</p>
          ) : filteredOptions.length ? (
            filteredOptions.map((option) => (
              <button
                key={option.id}
                type="button"
                role="option"
                aria-selected={values.includes(option.id)}
                disabled={values.includes(option.id)}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  onChange([...values, option.id]);
                  setSearch("");
                  setOpen(true);
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm text-text transition hover:bg-border-subtle disabled:cursor-default disabled:text-text-muted"
              >
                {option.name}
                {values.includes(option.id) && <Check className="h-4 w-4 text-primary" />}
              </button>
            ))
          ) : (
            <p className="px-3 py-4 text-sm text-text-muted">No matching event types.</p>
          )}
        </div>
      )}
    </div>
  );
}
