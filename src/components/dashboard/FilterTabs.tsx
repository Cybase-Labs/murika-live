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
      <div className="inline-flex min-w-full gap-2 rounded-[22px] border border-white/10 bg-white/[0.04] p-2 md:min-w-0">
        {tabs.map((tab) => {
          const active = tab.value === activeValue;

          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => onChange(tab.value)}
              className={`whitespace-nowrap rounded-2xl px-4 py-2.5 text-sm font-bold transition ${
                active
                  ? "bg-white text-zinc-950 shadow-lg shadow-black/20"
                  : "text-zinc-400 hover:bg-white/[0.06] hover:text-white"
              }`}
            >
              {tab.label}
              {typeof tab.count === "number" && (
                <span className={active ? "ml-2 text-zinc-500" : "ml-2 text-zinc-600"}>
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
