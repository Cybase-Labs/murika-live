import type { ComponentType, ReactNode, SVGProps } from "react";
import { Inbox } from "lucide-react";

type EmptyStateProps = {
  title: string;
  description: string;
  icon?: ComponentType<SVGProps<SVGSVGElement>>;
  action?: ReactNode;
  className?: string;
};

export default function EmptyState({
  title,
  description,
  icon: Icon = Inbox,
  action,
  className = "",
}: EmptyStateProps) {
  return (
    <div className={`flex min-h-[220px] flex-col items-center justify-center gap-4 px-6 py-10 text-center ${className}`}>
      <div className="grid h-12 w-12 place-items-center rounded-xl text-primary">
        <Icon className="h-5 w-5" />
      </div>
      <div className="max-w-md">
        <h2 className="text-lg font-bold text-text">{title}</h2>
        <p className="mt-1.5 text-sm leading-6 text-text-secondary">{description}</p>
      </div>
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  );
}
