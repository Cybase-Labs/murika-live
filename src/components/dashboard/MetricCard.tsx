import type { ComponentType, SVGProps } from "react";

type MetricCardProps = {
  label: string;
  value: string;
  detail?: string;
  icon?: ComponentType<SVGProps<SVGSVGElement>>;
};

export default function MetricCard({ label, value, detail, icon: Icon }: MetricCardProps) {
  return (
    <div className="rounded-3xl border border-white/[0.08] bg-[#12121a] p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-stone-300">{label}</p>
          <p className="mt-4 text-[28px] font-bold leading-none tracking-tight text-white [letter-spacing:0!important]">
            {value}
          </p>
        </div>
        {Icon && (
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/10 text-primary">
            <Icon className="h-5 w-5" />
          </span>
        )}
      </div>
      {detail && <p className="mt-5 text-sm leading-5 text-stone-400">{detail}</p>}
    </div>
  );
}
