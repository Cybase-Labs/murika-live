import type { ReactNode } from "react";

type PageHeaderProps = {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
};

export default function PageHeader({
  title,
  description,
  action,
  className = "",
}: PageHeaderProps) {
  return (
    <div
      className={`flex flex-col gap-4 md:flex-row md:items-end md:justify-between ${className}`}
    >
      <div className="max-w-3xl">
        <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.025em] text-text sm:text-[34px]">
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 max-w-2xl text-[14px] leading-6 text-text-secondary">
            {description}
          </p>
        )}
      </div>
      {action && (
        <div className="flex w-full flex-col gap-3 md:w-auto md:flex-row md:flex-wrap md:items-center md:shrink-0 md:[&>*]:w-auto [&>*]:w-full">
          {action}
        </div>
      )}
    </div>
  );
}
