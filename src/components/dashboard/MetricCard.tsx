import type { ComponentType, SVGProps } from "react";

type MetricCardProps = {
  label: string;
  value: string;
  detail?: string;
  icon?: ComponentType<SVGProps<SVGSVGElement>>;
};

export default function MetricCard({ label, value, detail, icon: Icon }: MetricCardProps) {
  return (
    <div className="rounded-[24px] border border-white/10 bg-white/[0.045] p-5 shadow-2xl shadow-black/15">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-zinc-400">{label}</p>
          <p className="mt-3 text-[20px] font-bold leading-tight text-white [letter-spacing:0!important] [overflow-wrap:anywhere]">
            {value}
          </p>
        </div>
        {Icon && (
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-primary/15 text-primary">
            <Icon className="h-5 w-5" />
          </span>
        )}
      </div>
      {detail && <p className="mt-4 text-sm leading-5 text-zinc-500">{detail}</p>}
    </div>
  );
}
