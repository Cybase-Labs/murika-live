import type { ReactNode } from "react";

type DataCardProps = {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
};

export default function DataCard({ title, description, action, children, className = "" }: DataCardProps) {
  return (
    <section className={`rounded-3xl border border-white/[0.08] bg-[#12121a] p-6 md:p-8 ${className}`}>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-white [letter-spacing:0!important] [text-transform:none!important]">
            {title}
          </h2>
          {description && <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-300">{description}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      {children}
    </section>
  );
}
