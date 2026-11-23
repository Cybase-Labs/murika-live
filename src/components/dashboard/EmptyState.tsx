import type { ComponentType, ReactNode, SVGProps } from "react";
import { Inbox } from "lucide-react";

type EmptyStateProps = {
  title: string;
  description: string;
  icon?: ComponentType<SVGProps<SVGSVGElement>>;
  action?: ReactNode;
};

export default function EmptyState({
  title,
  description,
  icon: Icon = Inbox,
  action,
}: EmptyStateProps) {
  return (
    <div className="flex min-h-[280px] flex-col items-start justify-between gap-6 rounded-[28px] border border-black/[0.06] bg-white p-6 shadow-[0_18px_40px_-28px_rgba(28,25,23,0.35)] sm:p-8 md:flex-row md:items-center">
      <div className="flex min-w-0 items-start gap-4">
        <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[#fff1f4] text-primary">
          <Icon className="h-6 w-6" />
        </div>
        <div className="min-w-0">
          <h2 className="text-xl font-bold text-stone-950 [letter-spacing:0!important] [text-transform:none!important]">
            {title}
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-stone-500">{description}</p>
        </div>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
