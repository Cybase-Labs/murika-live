import type { TextareaHTMLAttributes } from "react";

type TextAreaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string;
  error?: string;
};

export default function TextArea({ label, error, className = "", ...props }: TextAreaProps) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-2 block text-sm font-semibold text-text-secondary">{label}</span>
      <textarea
        {...props}
        className={`min-h-28 w-full rounded-2xl border bg-background-elevated px-4 py-3 text-sm text-text outline-none transition placeholder:text-text-muted focus:border-primary/60 ${
          error ? "border-red-400/50" : "border-border"
        }`}
      />
      {error && <span className="mt-2 block text-xs font-semibold text-red-500 dark:text-red-300">{error}</span>}
    </label>
  );
}
