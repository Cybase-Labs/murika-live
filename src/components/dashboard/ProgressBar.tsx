type ProgressBarProps = {
  value: number;
  max: number;
  label?: string;
};

export default function ProgressBar({ value, max, label }: ProgressBarProps) {
  const percentage = max > 0 ? Math.min(Math.round((value / max) * 100), 100) : 0;

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3 text-xs font-semibold text-text-muted">
        <span>{label ?? "Progress"}</span>
        <span>{percentage}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-border-subtle">
        <div
          className="h-full rounded-full bg-[linear-gradient(90deg,#f71849,#9867f6)] transition-all"
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
