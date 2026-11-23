import type { ComponentType, SVGProps } from "react";

type MetricCardProps = {
  label: string;
  value: string;
  detail?: string;
  icon?: ComponentType<SVGProps<SVGSVGElement>>;
};

export default function MetricCard({ label, value, detail, icon: Icon }: MetricCardProps) {
  return (
    <div className="rounded-[28px] border border-black/[0.05] bg-white p-6 shadow-[0_18px_40px_-28px_rgba(28,25,23,0.35)]">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-stone-500">{label}</p>
          <p className="mt-4 text-[28px] font-bold leading-none tracking-tight text-stone-950 [letter-spacing:0!important]">
            {value}
          </p>
        </div>
        {Icon && (
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#fff1f4] text-primary">
            <Icon className="h-5 w-5" />
          </span>
        )}
      </div>
      {detail && <p className="mt-5 text-sm leading-5 text-stone-400">{detail}</p>}
    </div>
  );
}
