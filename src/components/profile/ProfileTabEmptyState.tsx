import type { ReactNode } from "react";

type ProfileTabEmptyStateProps = {
  title: ReactNode;
  description: ReactNode;
  action?: ReactNode;
  className?: string;
};

export default function ProfileTabEmptyState({
  title,
  description,
  action,
  className = "",
}: ProfileTabEmptyStateProps) {
  return (
    <div
      className={`flex flex-col gap-4 rounded-[18px] border border-dashed border-[#dfe3ea] bg-white px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6 ${className}`}
    >
      <div className="min-w-0">
        <h3 className="text-base font-semibold text-[#16181d] sm:text-lg">{title}</h3>
        <p className="mt-1 text-sm leading-6 text-[#667085] sm:text-base">{description}</p>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
