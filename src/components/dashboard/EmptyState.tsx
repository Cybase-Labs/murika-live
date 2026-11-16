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
    <div className="flex flex-col gap-4 rounded-3xl border border-white/10 bg-white/[0.04] p-5 shadow-xl shadow-black/15 sm:flex-row sm:items-center sm:p-6">
      <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/[0.06] text-primary">
        <Icon className="h-6 w-6" />
      </div>
      <div className="min-w-0 flex-1">
        <h2 className="text-lg font-bold text-white [letter-spacing:0!important] [text-transform:none!important]">
          {title}
        </h2>
        <p className="mt-1.5 max-w-2xl text-sm leading-6 text-zinc-400">{description}</p>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
