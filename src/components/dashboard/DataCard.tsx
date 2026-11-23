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
    <section className={`rounded-[32px] border border-black/[0.05] bg-white p-6 shadow-[0_18px_40px_-28px_rgba(28,25,23,0.28)] md:p-8 ${className}`}>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-stone-950 [letter-spacing:0!important] [text-transform:none!important]">
            {title}
          </h2>
          {description && <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-500">{description}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      {children}
    </section>
  );
}
