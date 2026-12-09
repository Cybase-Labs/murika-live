import type { InputHTMLAttributes } from "react";

type TextInputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
};

export default function TextInput({ label, error, className = "", ...props }: TextInputProps) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-2 block text-sm font-semibold text-text-secondary">{label}</span>
      <input
        {...props}
        className={`w-full rounded-2xl border bg-background-elevated px-4 py-3 text-sm text-text outline-none transition placeholder:text-text-muted focus:border-primary/60 ${
          error ? "border-red-400/50" : "border-border"
        }`}
      />
      {error && <span className="mt-2 block text-xs font-semibold text-red-500 dark:text-red-300">{error}</span>}
    </label>
  );
}
