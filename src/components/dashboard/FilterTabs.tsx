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
      <div className="inline-flex min-w-full gap-2 rounded-full bg-white p-1.5 shadow-sm md:min-w-0">
        {tabs.map((tab) => {
          const active = tab.value === activeValue;

          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => onChange(tab.value)}
              className={`whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-bold transition ${
                active
                  ? "bg-stone-950 text-white"
                  : "text-stone-500 hover:bg-[#f6f3f0] hover:text-stone-900"
              }`}
            >
              {tab.label}
              {typeof tab.count === "number" && (
                <span className={active ? "ml-2 text-white/70" : "ml-2 text-stone-400"}>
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
