import { DataCard, DonutChart, chartPalette } from "@/components/dashboard";
import type { CreativeAnalytics } from "@/services/creative-dashboard";

type Props = {
  events: CreativeAnalytics["eventBreakdown"];
  totalViewers: number;
};

const compact = (value: number) =>
  new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(value);

export default function CreativeViewersByEvent({ events, totalViewers }: Props) {
  const viewerSlices = [...events]
    .sort((a, b) => b.viewers - a.viewers)
    .slice(0, 5)
    .map((event, index) => ({
      label: event.title,
      value: event.viewers,
      color: chartPalette[index % chartPalette.length],
    }));

  return (
    <DataCard eyebrow="Audience" title="Viewers by event">
      {viewerSlices.length ? (
        <div className="flex flex-col items-center gap-5 sm:flex-row">
          <DonutChart
            data={viewerSlices}
            centerValue={compact(totalViewers)}
            centerLabel="viewers"
          />
          <ul className="w-full space-y-2">
            {viewerSlices.map((slice, index) => (
              <li key={slice.label} className="flex items-center gap-2.5 text-[12.5px]">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ background: chartPalette[index % chartPalette.length] }}
                />
                <span className="min-w-0 flex-1 truncate text-text-secondary">{slice.label}</span>
                <span className="font-semibold text-text">{slice.value.toLocaleString()}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="py-16 text-center text-sm text-text-muted">
          Viewer distribution will appear after your first streams.
        </p>
      )}
    </DataCard>
  );
}
