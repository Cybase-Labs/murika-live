import type { ComponentType, SVGProps } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";

import { Sparkline } from "./charts";

export type MetricTone = "primary" | "orange" | "purple" | "lime" | "neutral";

type MetricCardProps = {
  label: string;
  value: string;
  detail?: string;
  icon?: ComponentType<SVGProps<SVGSVGElement>>;
  tone?: MetricTone;
  trend?: { label: string; positive?: boolean };
  sparkline?: number[];
};

const toneStyles: Record<MetricTone, { badge: string; glow: string; line: string }> = {
  primary: {
    badge: "bg-primary/10 text-primary ring-1 ring-primary/15",
    glow: "from-primary/12",
    line: "#F71849",
  },
  orange: {
    badge: "bg-brand-orange/12 text-brand-orange ring-1 ring-brand-orange/20",
    glow: "from-brand-orange/12",
    line: "#F98D21",
  },
  purple: {
    badge: "bg-murika-purple/12 text-murika-purple ring-1 ring-murika-purple/20",
    glow: "from-murika-purple/12",
    line: "#9867F6",
  },
  lime: {
    badge: "bg-murika-lime/15 text-[#7ea30a] ring-1 ring-murika-lime/25 dark:text-murika-lime",
    glow: "from-murika-lime/12",
    line: "#AED40B",
  },
  neutral: {
    badge: "bg-background-elevated text-text-secondary ring-1 ring-border",
    glow: "from-text-muted/10",
    line: "#606060",
  },
};

export default function MetricCard({
  label,
  value,
  detail,
  icon: Icon,
  tone = "primary",
  trend,
  sparkline,
}: MetricCardProps) {
  const styles = toneStyles[tone];

  return (
    <div className="dashboard-card dashboard-card-hover group relative min-w-0 overflow-hidden p-4 sm:p-5">
      <div
        className={`pointer-events-none absolute -right-10 -top-12 h-28 w-28 rounded-full bg-gradient-to-br ${styles.glow} to-transparent opacity-70 blur-2xl`}
      />

      <div className="relative flex items-start justify-between gap-3">
        <p className="text-[12.5px] font-medium text-text-secondary">{label}</p>

        {Icon && (
          <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl transition-transform duration-300 group-hover:scale-105 ${styles.badge}`}>
            <Icon className="h-[17px] w-[17px]" />
          </span>
        )}
      </div>

      <p className="relative mt-2.5 break-words text-[26px] font-semibold leading-none tracking-tight text-text">
        {value}
      </p>

      {(detail || trend || sparkline) && (
        <div className="relative mt-3 flex items-end justify-between gap-3">
          <div className="min-w-0 space-y-1.5">
            {trend && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                  trend.positive === false
                    ? "bg-brand-orange/10 text-brand-orange"
                    : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                }`}
              >
                {trend.positive === false ? (
                  <ArrowDownRight className="h-3 w-3" />
                ) : (
                  <ArrowUpRight className="h-3 w-3" />
                )}
                {trend.label}
              </span>
            )}
            {detail && <p className="text-[11.5px] leading-4 text-text-muted">{detail}</p>}
          </div>

          {sparkline && sparkline.length > 1 && (
            <div className="w-[84px] shrink-0 pb-0.5">
              <Sparkline values={sparkline} color={styles.line} height={34} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
