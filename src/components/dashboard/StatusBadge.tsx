type StatusBadgeTone = "green" | "yellow" | "red" | "blue" | "purple" | "gray";

type StatusBadgeProps = {
  label: string;
  tone?: StatusBadgeTone;
};

const toneClasses: Record<StatusBadgeTone, string> = {
  green: "border-emerald-400/25 bg-emerald-400/10 text-emerald-300",
  yellow: "border-yellow-400/25 bg-yellow-400/10 text-yellow-200",
  red: "border-red-400/25 bg-red-400/10 text-red-300",
  blue: "border-sky-400/25 bg-sky-400/10 text-sky-300",
  purple: "border-murika-purple/25 bg-murika-purple/10 text-purple-200",
  gray: "border-white/10 bg-white/[0.06] text-zinc-300",
};

export default function StatusBadge({ label, tone = "gray" }: StatusBadgeProps) {
  return (
    <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold ${toneClasses[tone]}`}>
      {label}
    </span>
  );
}
