'use client';

import { useEffect, RefObject } from 'react';

/**
 * Custom hook to handle click outside events
 * @param ref - Ref to the element to detect clicks outside of
 * @param handler - Callback function to execute when click is outside
 * @param enabled - Whether the listener should be active
 */
export function useClickOutside<T extends HTMLElement = HTMLElement>(
  ref: RefObject<T | null>,
  handler: (event: MouseEvent) => void,
  enabled: boolean = true
) {
  useEffect(() => {
    if (!enabled) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        handler(event);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [ref, handler, enabled]);
}

