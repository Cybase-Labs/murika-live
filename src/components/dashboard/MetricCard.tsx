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
  compact?: boolean;
  trend?: { label: string; positive?: boolean };
  sparkline?: number[];
};

const toneStyles: Record<MetricTone, { badge: string; line: string }> = {
  primary: {
    badge: "border-primary text-primary",
    line: "#F71849",
  },
  orange: {
    badge: "border-primary text-primary",
    line: "#F71849",
  },
  purple: {
    badge: "border-primary text-primary",
    line: "#F71849",
  },
  lime: {
    badge: "border-primary text-primary",
    line: "#F71849",
  },
  neutral: {
    badge: "border-primary text-primary",
    line: "#F71849",
  },
};

export default function MetricCard({
  label,
  value,
  detail,
  icon: Icon,
  tone = "primary",
  compact = false,
  trend,
  sparkline,
}: MetricCardProps) {
  const styles = toneStyles[tone];

  return (
    <div className={`dashboard-card dashboard-card-hover group relative min-w-0 overflow-hidden ${compact ? "box-border min-h-[112px] p-2.5 sm:px-4" : "min-h-[128px] p-5 sm:px-6"}`}>
      <div className="relative flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-text-secondary">{label}</p>

        {Icon && (
          <span className={`grid shrink-0 place-items-center rounded-xl border bg-transparent transition-transform duration-300 group-hover:scale-105 ${compact ? "h-9 w-9" : "h-10 w-10"} ${styles.badge}`}>
            <Icon className="h-[18px] w-[18px]" />
          </span>
        )}
      </div>

      <p className={`relative break-words font-semibold leading-none tracking-tight text-text ${compact ? "mt-1 text-[24px]" : "mt-2.5 text-[28px]"}`}>
        {value}
      </p>

      {(detail || trend || sparkline) && (
        <div className={`relative flex items-end justify-between gap-3 ${compact ? "mt-1" : "mt-3"}`}>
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

          {sparkline && sparkline.length > 1 && !compact && (
            <div className="w-[84px] shrink-0 pb-0.5">
              <Sparkline values={sparkline} color={styles.line} height={34} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
