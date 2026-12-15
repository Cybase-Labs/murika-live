import type { ComponentType, SVGProps } from "react";

export type RadioCardOption = {
  label: string;
  value: string;
  description?: string;
  icon?: ComponentType<SVGProps<SVGSVGElement>>;
};

type RadioCardGroupProps = {
  label: string;
  value: string;
  options: RadioCardOption[];
  onChange: (value: string) => void;
  error?: string;
  columns?: 2 | 3;
};

export default function RadioCardGroup({
  label,
  value,
  options,
  onChange,
  error,
  columns = 3,
}: RadioCardGroupProps) {
  const columnClass = columns === 2 ? "md:grid-cols-2" : "md:grid-cols-3";

  return (
    <div>
      <p className="mb-3 text-sm font-semibold text-text-secondary">{label}</p>
      <div className={`grid gap-3 ${columnClass}`}>
        {options.map((option) => {
          const active = option.value === value;
          const Icon = option.icon;

          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onChange(option.value)}
              className={`rounded-2xl border p-4 text-left transition ${
                active
                  ? "border-primary/70 bg-primary/15"
                  : "border-subtle bg-background-card hover:bg-background-elevated"
              }`}
            >
              <span className="flex items-start gap-3">
                {Icon && (
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-border-subtle text-primary">
                    <Icon className="h-5 w-5" />
                  </span>
                )}
                <span>
                  <span className="block text-sm font-bold text-text">{option.label}</span>
                  {option.description && (
                    <span className="mt-1 block text-sm leading-5 text-text-secondary">{option.description}</span>
                  )}
                </span>
              </span>
            </button>
          );
        })}
      </div>
      {error && <span className="mt-2 block text-xs font-semibold text-red-500 dark:text-red-300">{error}</span>}
    </div>
  );
}
