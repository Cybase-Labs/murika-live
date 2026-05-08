'use client';

interface ProgressBarProps {
  completionScore: number | null;
  progress: number;
  show: boolean;
}

export default function ProgressBar({ completionScore, progress, show }: ProgressBarProps) {
  if (!show) return null;

  const displayProgress = completionScore !== null ? completionScore : progress;

  return (
    <div className="mb-6">
      <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
        <span>Profile completion</span>
        <span>{Math.round(displayProgress)}%</span>
      </div>
      <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
        <div
          className="h-full bg-primary rounded-full transition-all"
          style={{ width: `${displayProgress}%` }}
        />
      </div>
    </div>
  );
}

