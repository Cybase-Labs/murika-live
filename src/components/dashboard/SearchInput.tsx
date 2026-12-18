import { Search } from "lucide-react";
import type { InputHTMLAttributes } from "react";

type SearchInputProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  inline?: boolean;
};

export default function SearchInput({
  label = "Search",
  className = "",
  inline = false,
  ...props
}: SearchInputProps) {
  return (
    <label className={`block ${inline ? "min-w-0" : ""} ${className}`}>
      <span
        className={
          inline ? "sr-only" : "mb-2 block text-sm font-semibold text-text-secondary"
        }
      >
        {label}
      </span>
      <span
        className={`flex items-center gap-3 border border-border bg-background-elevated px-4 focus-within:border-primary/60 ${
          inline ? "h-10 rounded-xl" : "rounded-2xl py-3"
        }`}
      >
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
