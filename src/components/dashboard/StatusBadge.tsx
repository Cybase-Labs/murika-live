type StatusBadgeTone = "green" | "yellow" | "red" | "blue" | "purple" | "gray";

type StatusBadgeProps = {
  label: string;
  tone?: StatusBadgeTone;
};

const toneClasses: Record<StatusBadgeTone, string> = {
  green: "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  yellow: "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400",
  red: "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400",
  blue: "border-sky-500/30 bg-sky-500/10 text-sky-600 dark:text-sky-400",
  purple: "border-purple-500/30 bg-purple-500/10 text-purple-600 dark:text-purple-400",
  gray: "border-stone-500/30 bg-stone-500/10 text-stone-500 dark:text-stone-400",
};

export default function StatusBadge({ label, tone = "gray" }: StatusBadgeProps) {
  return (
    <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold ${toneClasses[tone]}`}>
      {label}
    </span>
  );
}
