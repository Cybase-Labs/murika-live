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
    <section className={`rounded-[28px] border border-white/10 bg-white/[0.045] p-5 shadow-2xl shadow-black/15 md:p-6 ${className}`}>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-white [letter-spacing:0!important] [text-transform:none!important]">
            {title}
          </h2>
          {description && <p className="mt-2 text-sm leading-6 text-zinc-400">{description}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      {children}
    </section>
  );
}
