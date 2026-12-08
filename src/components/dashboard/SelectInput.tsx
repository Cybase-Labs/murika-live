import type { SelectHTMLAttributes } from "react";

export type SelectOption = {
  label: string;
  value: string;
};

type SelectInputProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  options: SelectOption[];
  error?: string;
};

export default function SelectInput({ label, options, error, className = "", ...props }: SelectInputProps) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-2 block text-sm font-semibold text-text-secondary">{label}</span>
      <select
        {...props}
        className={`w-full rounded-2xl border bg-background-elevated px-4 py-3 text-sm text-text outline-none transition focus:border-primary/60 ${
          error ? "border-red-400/50" : "border-border"
        }`}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error && <span className="mt-2 block text-xs font-semibold text-red-500 dark:text-red-300">{error}</span>}
    </label>
  );
}
