"use client";

import { useId } from "react";

export type ChartDatum = {
  label: string;
  value: number;
  color?: string;
};

export const chartPalette = ["#F71849", "#F98D21", "#9867F6", "#AED40B", "#5B8DEF"];

function compactNumber(value: number) {
  if (!Number.isFinite(value)) return "0";
  if (Math.abs(value) >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (Math.abs(value) >= 1_000) return `${(value / 1_000).toFixed(1)}k`;
  return String(Math.round(value));
}

export function Sparkline({
  values,
  color = "#F71849",
  height = 44,
  className = "",
}: {
  values: number[];
  color?: string;
  height?: number;
  className?: string;
}) {
  const gradientId = useId().replace(/:/g, "");
  const safe = values.length > 1 ? values : [0, 0];
  const max = Math.max(...safe, 1);
  const min = Math.min(...safe, 0);
  const span = max - min || 1;
  const width = 120;
  const step = width / (safe.length - 1);
  const points = safe.map((value, index) => {
    const x = index * step;
    const y = height - 4 - ((value - min) / span) * (height - 10);
    return [x, y] as const;
  });
  const line = points.map(([x, y]) => `${x},${y}`).join(" ");
  const area = `M0,${height} L${points.map(([x, y]) => `${x},${y}`).join(" L")} L${width},${height} Z`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className={className}
      style={{ height, width: "100%" }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`spark-${gradientId}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.2" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#spark-${gradientId})`} />
      <polyline
        points={line}
        fill="none"
        stroke={color}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export function BarChart({
  data,
  height = 180,
  accent = "#F71849",
  formatValue = compactNumber,
  className = "",
}: {
  data: ChartDatum[];
  height?: number;
  accent?: string;
  formatValue?: (value: number) => string;
  className?: string;
}) {
  const max = Math.max(...data.map((item) => item.value), 1);

  return (
    <div className={className} style={{ height }}>
      <div className="flex h-full items-end gap-2 sm:gap-3">
        {data.map((item, index) => {
          const percent = Math.max(4, Math.round((item.value / max) * 100));
          const color = item.color ?? (index === data.length - 1 ? accent : `${accent}`);
          const isEmpty = item.value <= 0;

          return (
            <div key={`${item.label}-${index}`} className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2">
              <span className="text-[10px] font-semibold text-text-muted opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                {formatValue(item.value)}
              </span>
              <div className="flex w-full flex-1 items-end">
                <div
                  title={`${item.label}: ${formatValue(item.value)}`}
                  className="w-full rounded-t-[7px] transition-all duration-300 ease-out"
                  style={{
                    height: `${isEmpty ? 4 : percent}%`,
                    background: isEmpty
                      ? "var(--murika-background-elevated)"
                      : `linear-gradient(180deg, ${color} 0%, ${color}b3 100%)`,
                    opacity: index === data.length - 1 ? 1 : 0.8,
                  }}
                />
              </div>
              <span className="w-full truncate text-center text-[10px] font-medium text-text-muted">
                {item.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function DonutChart({
  data,
  size = 168,
  thickness = 18,
  centerLabel,
  centerValue,
  className = "",
}: {
  data: ChartDatum[];
  size?: number;
  thickness?: number;
  centerLabel?: string;
  centerValue?: string;
  className?: string;
}) {
  const total = data.reduce((sum, item) => sum + Math.max(item.value, 0), 0);
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className={`relative shrink-0 ${className}`} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--murika-background-elevated)"
          strokeWidth={thickness}
        />
        {total > 0 &&
          data.map((item, index) => {
            const value = Math.max(item.value, 0);
            const length = (value / total) * circumference;
            const dash = `${Math.max(length - 4, 0)} ${circumference}`;
            const circle = (
              <circle
                key={`${item.label}-${index}`}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={item.color ?? chartPalette[index % chartPalette.length]}
                strokeWidth={thickness}
                strokeLinecap="round"
                strokeDasharray={dash}
                strokeDashoffset={-offset}
                className="transition-all duration-500"
              >
                <title>{`${item.label}: ${compactNumber(value)}`}</title>
              </circle>
            );
            offset += length;
            return circle;
          })}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        {centerValue ? (
          <span className="text-lg font-bold leading-none tracking-tight text-text">{centerValue}</span>
        ) : null}
        {centerLabel ? (
          <span className="mt-1 text-[10px] font-medium uppercase tracking-wide text-text-muted">
            {centerLabel}
          </span>
        ) : null}
      </div>
    </div>
  );
}

export function AreaChart({
  data,
  height = 190,
  color = "#F71849",
  formatValue = compactNumber,
  className = "",
}: {
  data: ChartDatum[];
  height?: number;
  color?: string;
  formatValue?: (value: number) => string;
  className?: string;
}) {
  const gradientId = useId().replace(/:/g, "");
  const width = 640;
  const chartHeight = height;
  const max = Math.max(...data.map((item) => item.value), 1);
  const step = data.length > 1 ? width / (data.length - 1) : width;
  const points = data.map((item, index) => {
    const x = index * step;
    const y = chartHeight - 18 - (item.value / max) * (chartHeight - 36);
    return { x, y };
  });
  const linePath = points
    .map((point, index) => {
      if (index === 0) return `M ${point.x} ${point.y}`;
      const previous = points[index - 1];
      const controlX = (previous.x + point.x) / 2;
      return `C ${controlX} ${previous.y}, ${controlX} ${point.y}, ${point.x} ${point.y}`;
    })
    .join(" ");
  const areaPath = `${linePath} L ${width} ${chartHeight} L 0 ${chartHeight} Z`;

  return (
    <div className={className}>
      <svg
        viewBox={`0 0 ${width} ${chartHeight}`}
        preserveAspectRatio="none"
        style={{ width: "100%", height }}
        role="img"
        aria-label="Trend chart"
      >
        <defs>
          <linearGradient id={`area-${gradientId}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.24" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((ratio) => (
          <line
            key={ratio}
            x1="0"
            x2={width}
            y1={chartHeight * ratio}
            y2={chartHeight * ratio}
            stroke="var(--murika-border-subtle)"
            strokeDasharray="4 6"
            vectorEffect="non-scaling-stroke"
          />
        ))}
        <path d={areaPath} fill={`url(#area-${gradientId})`} />
        <path
          d={linePath}
          fill="none"
          stroke={color}
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        {points.map((point, index) => (
          <circle key={index} cx={point.x} cy={point.y} r="3" fill="var(--murika-background-card)" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke">
            <title>{`${data[index].label}: ${formatValue(data[index].value)}`}</title>
          </circle>
        ))}
      </svg>
      <div className="mt-2 flex items-center justify-between gap-1">
        {data.map((item, index) => (
          <span key={`${item.label}-${index}`} className="text-[10px] font-medium text-text-muted">
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}
