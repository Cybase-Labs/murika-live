type DashboardSkeletonProps = {
  variant?: "metrics" | "list" | "cards" | "detailed";
  count?: number;
};

const blockClass =
  "animate-pulse rounded-[20px] border border-border bg-background-elevated motion-reduce:animate-none";

export default function DashboardSkeleton({
  variant = "list",
  count = 4,
}: DashboardSkeletonProps) {
  const items = Array.from({ length: count }, (_, index) => index);

  const blocks = (() => {
    if (variant === "metrics") {
      return (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {items.map((item) => (
            <div key={item} className={`${blockClass} h-[132px]`} />
          ))}
        </div>
      );
    }

    if (variant === "cards") {
      return (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <div key={item} className={`${blockClass} h-[280px]`} />
          ))}
        </div>
      );
    }

    if (variant === "detailed") {
      return (
        <div className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }, (_, item) => (
              <div key={item} className={`${blockClass} h-[132px]`} />
            ))}
          </div>
          <div className="grid gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
            <div className={`${blockClass} h-[320px]`} />
            <div className={`${blockClass} h-[320px]`} />
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-3">
        {items.map((item) => (
          <div key={item} className={`${blockClass} h-[76px]`} />
        ))}
      </div>
    );
  })();

  return (
    <div role="status" aria-label="Loading">
      <span className="sr-only">Loading</span>
      <div aria-hidden="true">{blocks}</div>
    </div>
  );
}
