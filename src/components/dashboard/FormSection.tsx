"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

type FormSectionProps = {
  title: string;
  description?: string;
  children: ReactNode;
  collapsible?: boolean;
  defaultCollapsed?: boolean;
};

export default function FormSection({
  title,
  description,
  children,
  collapsible = false,
  defaultCollapsed = false,
}: FormSectionProps) {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const contentVisible = !collapsible || !collapsed;

  return (
    <section className="rounded-[28px] border border-white/10 bg-white/[0.045] p-5 shadow-2xl shadow-black/15 md:p-6">
      <div className={contentVisible ? "mb-6" : ""}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-white [letter-spacing:0!important] [text-transform:none!important]">
              {title}
            </h2>
            {description && <p className="mt-2 text-sm leading-6 text-zinc-400">{description}</p>}
          </div>
          {collapsible && (
            <button
              type="button"
              onClick={() => setCollapsed((current) => !current)}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl border border-white/10 bg-white/[0.05] text-zinc-300 transition hover:bg-white/[0.08] hover:text-white"
              aria-label={collapsed ? `Expand ${title}` : `Collapse ${title}`}
            >
              <ChevronDown className={`h-5 w-5 transition ${collapsed ? "" : "rotate-180"}`} />
            </button>
          )}
        </div>
      </div>
      {contentVisible && children}
    </section>
  );
}
