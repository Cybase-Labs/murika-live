import type { ReactNode } from "react";

type DataCardProps = {
  title: string;
  description?: string;
  eyebrow?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
};

export default function DataCard({
  title,
  description,
  eyebrow,
  action,
  children,
  className = "",
  bodyClassName = "",
}: DataCardProps) {
  return (
    <section className={`dashboard-card-flat min-w-0 ${className}`}>
      <div className="flex flex-col gap-3 border-b border-border-subtle px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="min-w-0">
          {eyebrow && (
            <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.16em] text-primary">
              {eyebrow}
            </p>
          )}
          <h2 className="text-[15px] font-semibold text-text">{title}</h2>
          {description && (
            <p className="mt-0.5 max-w-2xl text-[12.5px] leading-5 text-text-muted">{description}</p>
          )}
        </div>

        {action && <div className="shrink-0">{action}</div>}
      </div>

      <div className={`p-4 sm:p-5 ${bodyClassName}`}>{children}</div>
    </section>
  );
}
