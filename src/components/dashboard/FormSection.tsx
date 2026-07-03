import type { ReactNode } from "react";

type FormSectionProps = {
  title: string;
  description?: string;
  children: ReactNode;
};

export default function FormSection({ title, description, children }: FormSectionProps) {
  return (
    <section className="rounded-[28px] border border-white/10 bg-white/[0.045] p-5 shadow-2xl shadow-black/15 md:p-6">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-white [letter-spacing:0!important] [text-transform:none!important]">
          {title}
        </h2>
        {description && <p className="mt-2 text-sm leading-6 text-zinc-400">{description}</p>}
      </div>
      {children}
    </section>
  );
}
