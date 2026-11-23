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
      <div className="inline-flex min-w-full gap-2 rounded-2xl bg-white/10 p-1.5 md:min-w-0">
        {tabs.map((tab) => {
          const active = tab.value === activeValue;

          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => onChange(tab.value)}
              className={`whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                active
                  ? "bg-white text-stone-950"
                  : "text-stone-300 hover:bg-white/10 hover:text-white"
              }`}
            >
              {tab.label}
              {typeof tab.count === "number" && (
                <span className={active ? "ml-2 text-stone-500" : "ml-2 text-stone-500"}>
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
