import { Search } from "lucide-react";
import type { InputHTMLAttributes } from "react";

type SearchInputProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
};

export default function SearchInput({ label = "Search", className = "", ...props }: SearchInputProps) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-2 block text-sm font-semibold text-text-secondary">{label}</span>
      <span className="flex items-center gap-3 rounded-2xl border border-border bg-background-elevated px-4 py-3 focus-within:border-primary/60">
        <Search className="h-4 w-4 shrink-0 text-text-muted" />
        <input
          {...props}
          type="search"
          className="w-full bg-transparent text-sm text-text outline-none placeholder:text-text-muted"
        />
      </span>
    </label>
  );
}
