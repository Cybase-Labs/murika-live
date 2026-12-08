"use client";

export type FilterTab = {
  label: string;
  value: string;
  count?: number;
};

type FilterTabsProps = {
  tabs: FilterTab[];
  activeValue: string;
  onChange: (value: string) => void;
};

export default function FilterTabs({ tabs, activeValue, onChange }: FilterTabsProps) {
  return (
    <div className="overflow-x-auto pb-2 scrollbar-hide">
      <div className="inline-flex min-w-full gap-2 md:min-w-0">
        {tabs.map((tab) => {
          const active = tab.value === activeValue;

          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => onChange(tab.value)}
              className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition ${
                active
                  ? "bg-text text-background-card shadow-sm"
                  : "border border-border bg-background-card text-text-secondary hover:bg-background-elevated hover:text-text"
              }`}
            >
              {tab.label}
              {typeof tab.count === "number" && (
                <span className="ml-2 text-text-muted">
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
