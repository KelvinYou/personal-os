"use client";

import { useId, useState } from "react";
import type { HistoryPoint } from "@/lib/history";
import type { MonthlyAssets } from "@/lib/activity";
import { LineChart } from "@/components/shared/line-chart";
import { Money } from "@/components/shared/privacy";
import { ToggleButton } from "@/components/ui/action";
import { Select } from "@/components/shared/select";
import { Table, TableHeader, TableHeaderCell, TableBody, TableRow, TableCell } from "@/components/ui/table";
import { DataState } from "@/components/shared/data-state";

const ranges = { "6M": "6 months", YTD: "This year", ALL: "All" } as const;
const rangeOptions = Object.entries(ranges).map(([value, label]) => ({ value, label }));
const views = { trend: "Trend", change: "Monthly change", records: "Records" } as const;
const monthLabel = new Intl.DateTimeFormat("en", { month: "short", timeZone: "UTC" });

function signedPct(value: number | null) {
  if (value === null) return "—";
  return `${value >= 0 ? "+" : "−"}${Math.abs(value).toFixed(2)}%`;
}

function Change({ amount }: { amount: number | null }) {
  return amount === null ? <>—</> : <>{amount >= 0 ? "+" : "−"}<Money value={Math.abs(amount)} /></>;
}

function ChartControls<T extends string>({ label, choices, value, onChange }: {
  label: string;
  choices: Record<T, string>;
  value: T;
  onChange: (value: T) => void;
}) {
  return <div className="finance-chart-controls" role="group" aria-label={label}>
    {(Object.keys(choices) as T[]).map(key => <ToggleButton key={key} size="sm" variant="ghost" label={choices[key]}
      isPressed={value === key} onPressedChange={() => onChange(key)} />)}
  </div>;
}

export function TrackedAssetsChart({ points, months, asOf, current }: { points: HistoryPoint[]; months: MonthlyAssets[]; asOf: string; current?: MonthlyAssets | null }) {
  const noteId = useId();
  const [view, setView] = useState<keyof typeof views>("trend");
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [range, setRange] = useState<keyof typeof ranges>("6M");

  const date = new Date(`${asOf}T00:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() - 5, 1);
  const cutoff = range === "ALL" ? "" : range === "YTD" ? `${asOf.slice(0, 4)}-01-01` : date.toISOString().slice(0, 10);
  const visibleMonths = months.filter(m => m.month >= cutoff.slice(0, 7));
  const data = points.filter(p => p.date >= cutoff).sort((a, b) => a.date.localeCompare(b.date));
  const selected = hoverIdx === null ? undefined : data[hoverIdx];
  const dates = data.map(point => Date.parse(point.date));
  const first = dates[0];
  const end = dates[dates.length - 1];

  return (
    <div className="min-w-0 space-y-4">
      <div className="finance-history-toolbar">
        <ChartControls label="History view" choices={views} value={view} onChange={next => { setView(next); setHoverIdx(null); }} />
        <Select aria-label="History range" className="finance-range" options={rangeOptions} value={range}
          onValueChange={next => { setRange(next as keyof typeof ranges); setHoverIdx(null); }} />
        {view === "trend" && (selected || data.length === 1 || current?.changePct != null) && (
          <div className="finance-chart-reading" aria-live="polite">
            {selected || data.length === 1 ? <>
              <p className="num text-xl font-semibold"><Money value={(selected ?? data[0]).tracked_total_myr} /></p>
              <p className="text-xs text-muted-foreground"><time dateTime={(selected ?? data[0]).date}>{(selected ?? data[0]).date}</time></p>
            </> : current?.changePct != null ? <>
              <p className={`num text-xl font-semibold ${current.changePct < 0 ? "text-critical" : "text-ok"}`}>{signedPct(current.changePct)}</p>
              <p className="text-xs text-muted-foreground">This month</p>
            </> : null}
          </div>
        )}
      </div>
      {view === "trend" ? <>
        {data.length > 1 ? <div>
          <LineChart labels={data.map(point => point.date)} series={[{ label: "Gross tracked assets", color: "var(--series-1)", values: data.map(point => point.tracked_total_myr) }]}
            xPositions={end > first ? dates.map(day => (day - first) / (end - first)) : undefined}
            zeroBaseline={false} gridlines fillFirstSeries markers={data.length <= 24} hoverIndex={hoverIdx} onHover={setHoverIdx} />
          <div className="flex justify-between text-xs text-muted-foreground"><span>{data[0].date}</span><span>{data[data.length - 1].date}</span></div>
          <p className="mt-2 text-xs text-muted-foreground">Vertical scale fits the selected range.{current?.changePct != null && " Monthly change includes cash flows."}</p>
        </div> : data.length === 1 ? <p className="text-sm text-muted-foreground">One snapshot in this range. Choose All to look for earlier records.</p> : <DataState state="empty" title={points.length ? "No snapshots in this period" : "No asset snapshots"} description={points.length ? "Choose All to see earlier records." : "Edit a cash or stock holding to record today’s snapshot."} />}
      </> : view === "change" && <MonthlyChangeBars months={visibleMonths} />}
      {visibleMonths.length > 0 ? <div hidden={view !== "records"} className="space-y-3">
          <p className="text-xs text-muted-foreground" id={noteId}>Monthly asset change compares consecutive months’ last snapshots and includes cash flows.</p>
          <div role="region" aria-label="Monthly asset changes" aria-describedby={noteId} tabIndex={0} className="overflow-x-auto">
            <Table density="compact" className="finance-table w-full text-xs sm:text-sm">
              <caption className="sr-only">Monthly gross asset totals and changes in MYR</caption>
              <TableHeader><TableRow isHeaderRow>
                <TableHeaderCell scope="col">Snapshot</TableHeaderCell><TableHeaderCell scope="col" className="text-right">Balance</TableHeaderCell><TableHeaderCell scope="col" className="text-right">Change</TableHeaderCell>
              </TableRow></TableHeader>
              <TableBody>{[...visibleMonths].reverse().map(m => <TableRow key={m.month}>
                <TableHeaderCell scope="row" className="whitespace-nowrap text-left font-normal"><time dateTime={m.snapshot.date}>{m.snapshot.date}</time></TableHeaderCell>
                <TableCell className="num whitespace-nowrap text-right"><Money value={m.snapshot.tracked_total_myr} /></TableCell>
                <TableCell className="num whitespace-nowrap text-right"><Change amount={m.change} /><span className="block text-xs text-muted-foreground">{signedPct(m.changePct)}</span></TableCell>
              </TableRow>)}</TableBody>
            </Table>
          </div>
      </div> : view === "records" && <DataState state="empty" title="No monthly records in this range" description="Choose All to look for earlier snapshots." />}
    </div>
  );
}

function MonthlyChangeBars({ months }: { months: MonthlyAssets[] }) {
  if (!months.some(month => month.change !== null)) {
    return <DataState state="empty" title="No comparable months in this range" description="Monthly change needs snapshots from consecutive months." />;
  }
  const max = Math.max(1, ...months.map(month => Math.abs(month.change ?? 0)));
  const hasIncrease = months.some(month => (month.change ?? 0) > 0);
  const hasDecrease = months.some(month => (month.change ?? 0) < 0);
  const balanced = hasIncrease && hasDecrease;
  const baseline = balanced ? 80 : hasDecrease ? 20 : 126;
  const amplitude = balanced ? 54 : 94;
  const step = 84;
  return <div className="min-w-0 space-y-2">
    <p className="text-xs text-muted-foreground">Change in MYR, including cash flows. Labels show the percentage change.</p>
    <div role="region" aria-label="Monthly change bars" tabIndex={0} className="overflow-x-auto">
      <svg viewBox={`0 0 ${months.length * step} 158`} className="mx-auto h-40 w-full text-muted-foreground" style={{ minWidth: `${months.length * 64}px` }} role="img" aria-label="Monthly asset change. See Records for exact values.">
        <line x1="0" x2="100%" y1={baseline} y2={baseline} stroke="var(--color-field)" />
        <text x="2" y={baseline - 4} fontSize="10" fill="currentColor">0</text>
        {months.map((month, index) => {
          const center = step * (index + 0.5);
          const height = Math.abs(month.change ?? 0) / max * amplitude;
          const negative = (month.change ?? 0) < 0;
          return <g key={month.month} textAnchor="middle" fontSize="12" fill="currentColor">
            {month.change !== null && <rect x={center - 13} y={negative ? baseline : baseline - Math.max(1, height)} width={26} height={Math.max(1, height)} rx="3"
              fill={negative ? "var(--series-2)" : "var(--series-1)"} />}
            <text x={center} y={negative ? baseline + height + 16 : baseline - height - 8} className="num">{signedPct(month.changePct)}</text>
            <text x={center} y="152">{monthLabel.format(new Date(`${month.month}-01T00:00:00Z`))} ’{month.month.slice(2, 4)}</text>
          </g>;
        })}
      </svg>
    </div>
    <p className="text-xs text-muted-foreground">A dash indicates a missing comparison.</p>
  </div>;
}
