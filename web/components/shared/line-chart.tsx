"use client";

import { useId } from "react";

/**
 * Generic multi-series SVG line chart, extracted from tracked-assets-chart.tsx
 * so a second domain (eval-signal trend) doesn't reimplement the same hand-rolled
 * path math. No chart library in this repo — deliberately, see web/package.json.
 */

const WIDTH = 640;
const HEIGHT = 220;
const PAD_L = 4;
const PAD_R = 4;
const PAD_T = 12;
const PAD_B = 4;

export interface LineChartSeries {
  label: string;
  color: string;
  values: (number | null)[]; // aligned with `labels`; null breaks the line
}

export function LineChart({
  labels,
  series,
  fillFirstSeries = false,
  onHover,
  onSelect,
  hoverIndex,
  zeroBaseline = true,
  markers = false,
  gridlines = false,
  showYAxis = false,
  xPositions,
  yDomain,
}: {
  labels: string[];
  series: LineChartSeries[];
  /** Draw an area fill under the first series when it has no gaps. */
  fillFirstSeries?: boolean;
  onHover?: (index: number | null) => void;
  onSelect?: (index: number) => void;
  hoverIndex?: number | null;
  /** false fits the scale to the observed range, so a large total with small
   * moves is not drawn as a flat line. The caller must say the axis is not zero-based. */
  zeroBaseline?: boolean;
  /** Dot every observation; use for sparse series so the reader sees real points, not interpolation. */
  markers?: boolean;
  gridlines?: boolean;
  /** Show three labeled reference values within the plotted range. */
  showYAxis?: boolean;
  /** Optional chronological positions, normalized to the chart width. */
  xPositions?: number[];
  /** Use a shared scale for metrics with a fixed range. */
  yDomain?: readonly [number, number];
}) {
  const fillId = useId();
  const n = labels.length;
  const allValues = series.flatMap((s) => s.values).filter(value => value !== null);
  const includeZero = zeroBaseline || !allValues.length;
  const min = yDomain?.[0] ?? (includeZero ? Math.min(...allValues, 0) : Math.min(...allValues));
  const max = yDomain?.[1] ?? (includeZero ? Math.max(...allValues, 0) : Math.max(...allValues));
  const span = max - min || Math.max(1, max * 0.02 || 1);
  const yPad = span * 0.15;

  const innerW = WIDTH - PAD_L - PAD_R;
  const innerH = HEIGHT - PAD_T - PAD_B;
  const baseline = PAD_T + innerH;

  const x = (i: number) => PAD_L + (xPositions?.[i] ?? (n <= 1 ? 0 : i / (n - 1))) * innerW;
  const y = (v: number) =>
    PAD_T + innerH - ((v - (min - yPad)) / (span + yPad * 2)) * innerH;

  const linePath = (values: LineChartSeries["values"]) =>
    values
      .map((v, i) => v === null ? "" : `${values[i - 1] == null ? "M" : "L"}${x(i).toFixed(1)},${y(v).toFixed(1)}`)
      .join(" ");

  function nearestPoint(e: React.MouseEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * WIDTH;
    let nearest = 0;
    let nearestDist = Infinity;
    for (let i = 0; i < n; i++) {
      const dist = Math.abs(x(i) - relX);
      if (dist < nearestDist) {
        nearestDist = dist;
        nearest = i;
      }
    }
    return nearest;
  }

  const first = series[0];
  const showFill = fillFirstSeries && first?.values.length && first.values.every(value => value !== null);
  const midpoint = (min + max) / 2;
  const roundMidpoint = !yDomain && Number.isInteger(min) && Number.isInteger(max);
  const ticks = showYAxis ? [...new Set([min, roundMidpoint ? Math.round(midpoint) : midpoint, max])] : [];

  const chart = (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className="w-full touch-pan-y"
      role="img"
      aria-label={`${series.map((s) => s.label).join(", ")} — ${labels[0] ?? ""} 至 ${labels[n - 1] ?? ""}`}
      onMouseMove={onHover && n ? event => onHover(nearestPoint(event)) : undefined}
      onClick={n && (onHover || onSelect) ? event => {
        const nearest = nearestPoint(event);
        onHover?.(nearest);
        onSelect?.(nearest);
      } : undefined}
      onMouseLeave={() => onHover?.(null)}
      tabIndex={onHover ? 0 : undefined}
      onBlur={() => onHover?.(null)}
      onKeyDown={event => {
        if (n === 0) return;
        const index = hoverIndex ?? n - 1;
        if (event.key === "Enter" && onSelect) {
          event.preventDefault();
          onSelect(index);
        }
        const next = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: n - 1 };
        const target = next[event.key as keyof typeof next];
        if (onHover && typeof target === "number") {
          event.preventDefault();
          onHover(Math.min(n - 1, Math.max(0, target)));
        }
      }}
    >
      <defs>
        {showFill ? (
          <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={first.color} stopOpacity="0.18" />
            <stop offset="100%" stopColor={first.color} stopOpacity="0" />
          </linearGradient>
        ) : null}
      </defs>

      {gridlines && [0, 0.25, 0.5, 0.75].map(fraction => (
        <line key={fraction} x1={PAD_L} x2={WIDTH - PAD_R} y1={PAD_T + fraction * innerH} y2={PAD_T + fraction * innerH}
          stroke="var(--color-border)" strokeDasharray="3 4" />
      ))}
      {ticks.map(value => (
        <line key={value} x1={PAD_L} x2={WIDTH - PAD_R} y1={y(value)} y2={y(value)}
          stroke="var(--color-border)" strokeDasharray="3 4" />
      ))}

      <line
        x1={PAD_L}
        y1={baseline}
        x2={WIDTH - PAD_R}
        y2={baseline}
        stroke="var(--color-border)"
        strokeWidth="1"
      />

      {showFill ? (
        <path
          d={`${linePath(first.values)} L${x(n - 1).toFixed(1)},${baseline} L${x(0).toFixed(1)},${baseline} Z`}
          fill={`url(#${fillId})`}
          stroke="none"
        />
      ) : null}

      {series.map((s) => (
        <path
          key={s.label}
          d={linePath(s.values)}
          fill="none"
          stroke={s.color}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}

      {markers && series.map((s) => s.values.map((v, i) => v !== null && (
        <circle key={`${s.label}-${i}`} cx={x(i)} cy={y(v)} r="3.5" fill="var(--color-background-card)" stroke={s.color} strokeWidth="2" />
      )))}

      {hoverIndex !== null && hoverIndex !== undefined && n > 0 && (
        <>
          <line
            x1={x(hoverIndex)}
            y1={PAD_T}
            x2={x(hoverIndex)}
            y2={baseline}
            stroke="var(--color-text-secondary)"
            strokeWidth="1"
            strokeDasharray="3,3"
          />
          {series.map((s) => {
            const value = s.values[hoverIndex];
            return value != null && <circle
              key={s.label}
              cx={x(hoverIndex)}
              cy={y(value)}
              r="4"
              fill={s.color}
              stroke="var(--color-background-card)"
              strokeWidth="2"
            />;
          })}
        </>
      )}
    </svg>
  );
  if (!showYAxis) return chart;

  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-2">
      <div aria-hidden="true" className="num relative grid text-right text-xs text-muted-foreground">
        {ticks.map(value => <span key={value} className="relative col-start-1 row-start-1 -translate-y-1/2 self-start" style={{ top: `${y(value) / HEIGHT * 100}%` }}>
          {value.toLocaleString("en")}
        </span>)}
      </div>
      {chart}
    </div>
  );
}
