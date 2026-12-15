"use client";

import { useCallback, useEffect, useRef, type TextareaHTMLAttributes } from "react";

type TextAreaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string;
  error?: string;
  autoResize?: boolean;
};

export default function TextArea({
  label,
  error,
  autoResize = false,
  className = "",
  onInput,
  value,
  ...props
}: TextAreaProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const resizeTextarea = useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea || !autoResize) return;

    const maxHeight = 480;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, maxHeight)}px`;
    textarea.style.overflowY = textarea.scrollHeight > maxHeight ? "auto" : "hidden";
  }, [autoResize]);

  useEffect(() => {
    resizeTextarea();
  }, [resizeTextarea, value]);

  return (
    <label className={`block ${className}`}>
      <span className="mb-2 block text-sm font-semibold text-text-secondary">{label}</span>
      <textarea
        ref={textareaRef}
        {...props}
        value={value}
        onInput={(event) => {
          resizeTextarea();
          onInput?.(event);
        }}
        className={`min-h-28 w-full rounded-2xl border bg-background-elevated px-4 py-3 text-sm text-text outline-none transition placeholder:text-text-muted focus:border-primary/60 ${autoResize ? "resize-none overflow-hidden" : ""} ${
          error ? "border-red-400/50" : "border-border"
        }`}
      />
      {error && <span className="mt-2 block text-xs font-semibold text-red-500 dark:text-red-300">{error}</span>}
    </label>
  );
}
