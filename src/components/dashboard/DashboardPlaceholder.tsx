import type { ComponentType, SVGProps } from "react";
import EmptyState from "./EmptyState";
import PageHeader from "./PageHeader";

type DashboardPlaceholderProps = {
  eyebrow: string;
  title: string;
  description: string;
  emptyTitle: string;
  emptyDescription: string;
  icon?: ComponentType<SVGProps<SVGSVGElement>>;
};

export default function DashboardPlaceholder({
  eyebrow,
  title,
  description,
  emptyTitle,
  emptyDescription,
  icon,
}: DashboardPlaceholderProps) {
  return (
    <section className="space-y-6">
      <PageHeader eyebrow={eyebrow} title={title} description={description} />
      <EmptyState title={emptyTitle} description={emptyDescription} icon={icon} />
    </section>
  );
}
