import type { ComponentType, SVGProps } from "react";
import { Inbox } from "lucide-react";

type EmptyStateProps = {
  title: string;
  description: string;
  icon?: ComponentType<SVGProps<SVGSVGElement>>;
};

export default function EmptyState({ title, description, icon: Icon = Inbox }: EmptyStateProps) {
  return (
    <div className="rounded-[28px] border border-white/10 bg-white/[0.04] p-8 text-center shadow-2xl shadow-black/20">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-white/[0.06] text-primary">
        <Icon className="h-6 w-6" />
      </div>
      <h2 className="mt-5 text-xl font-bold text-white [letter-spacing:0!important] [text-transform:none!important]">
        {title}
      </h2>
      <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-zinc-400">{description}</p>
    </div>
  );
}
