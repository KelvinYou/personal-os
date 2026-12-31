"use client";

import { useState } from "react";
import { DailyObservations } from "@/components/daily/records";
import { LineChart } from "@/components/shared/line-chart";
import { SectionCard } from "@/components/shared/section-card";
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/choice";
import { Collapsible } from "@/components/ui/disclosure";
import { DateInput } from "@/components/ui/fields";
import { dailyMetrics, type DailyMetric, type Observation } from "@/lib/daily";
import styles from "./health-history.module.css";

const periods = ["14", "30", "90"];
const dayMs = 86_400_000;
const [sleep, hrv, restingHeartRate, trainingLoad, deepWork, energy] = dailyMetrics;
const activityMinutes = { key: "activity_minutes", label: "Activity time", unit: " min" } as const;
const mentalLoad = { key: "mental_load", label: "Mental load", unit: "/7" } as const;
const groups: { label: string; color: string; metrics: DailyMetric[] }[] = [
  { label: "Sleep & recovery", color: "var(--color-icon-blue)", metrics: [sleep, hrv, restingHeartRate] },
  { label: "Training", color: "var(--color-icon-teal)", metrics: [trainingLoad, activityMinutes] },
  { label: "Daily life", color: "var(--color-icon-purple)", metrics: [deepWork, energy, mentalLoad] },
];

const number = new Intl.NumberFormat("en", { maximumFractionDigits: 2 });
const shortDate = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" });
const stages = [
  { key: "deep_min", label: "Deep", color: "var(--color-icon-purple)" },
  { key: "light_min", label: "Light", color: "var(--color-icon-blue)" },
  { key: "rem_min", label: "REM", color: "var(--color-icon-teal)" },
  { key: "awake_min", label: "Awake", color: "var(--color-icon-orange)" },
] as const;

function Trend({ metric, color, dates, values, active, onInspect, onSelect }: {
  metric: DailyMetric;
  color: string;
  dates: string[];
  values: (number | null)[];
  active: number | null;
  onInspect: (index: number | null) => void;
  onSelect: (index: number) => void;
}) {
  const readings = values.filter(value => value !== null);
  const latestIndex = values.findLastIndex(value => value !== null);
  const readingIndex = active ?? latestIndex;
  const reading = values[readingIndex];
  const date = dates[readingIndex];
  const first = dates[0];
  const last = dates[dates.length - 1];
  const average = readings.length ? readings.reduce((sum, value) => sum + value, 0) / readings.length : null;

  return <figure className={styles.trend} data-health-trend={metric.key}>
    <figcaption className={styles.metric}>
      <h4>{metric.label}</h4>
      <div className={styles.reading}>
        <span className="num">{reading == null ? "—" : <>{number.format(reading)}<small>{metric.unit}</small></>}</span>
        {date && <time dateTime={date}>{shortDate.format(Date.parse(date))}</time>}
      </div>
    </figcaption>
    {readings.length ? <>
      <LineChart labels={dates} series={[{ label: metric.label, color, values }]} hoverIndex={active}
        onHover={onInspect} onSelect={onSelect} markers showYAxis zeroBaseline={false} />
      <div className={styles.axis} aria-hidden="true">
        <time dateTime={first}>{shortDate.format(Date.parse(first))}</time>
        <time dateTime={last}>{shortDate.format(Date.parse(last))}</time>
      </div>
    </> : <p className={styles.empty}>No readings in this period.</p>}
    <div className={styles.metricFoot}>
      <span>{readings.length}/{dates.length} days logged</span>
      {average !== null && <span>Mean {number.format(average)}{metric.unit}</span>}
    </div>
  </figure>;
}

function DayDetails({ row }: { row: Observation | undefined }) {
  const recordedStages = stages.map(stage => ({ ...stage, minutes: row?.sleep_stages[stage.key] ?? null }));
  const total = recordedStages.reduce((sum, stage) => sum + (stage.minutes ?? 0), 0);
  const activities = row?.activities ?? [];

  return <div className={styles.detailGrid}>
    <div>
      <h3>Sleep stages</h3>
      {total > 0 ? <>
        <div className={styles.stageBar} aria-hidden="true">
          {recordedStages.map(({ key, color, minutes }) => minutes !== null && minutes > 0 &&
            <span key={key} style={{ flexGrow: minutes, background: color }} />)}
        </div>
        <dl className={styles.stageLegend}>
          {recordedStages.map(({ key, label, color, minutes }) => <div key={key}>
            <dt><span style={{ background: color }} aria-hidden="true" />{label}</dt>
            <dd className="num">{minutes === null ? "—" : `${number.format(minutes)} min`}</dd>
          </div>)}
        </dl>
      </> : <p className={styles.muted}>No sleep stages recorded.</p>}
    </div>
    <div>
      <h3>Recorded activities</h3>
      {activities.length ? <ul className={styles.activityList}>
        {activities.map((activity, index) => {
          const stats = [
            activity.duration_min === null ? null : `${number.format(activity.duration_min)} min`,
            activity.distance_km === null ? null : `${number.format(activity.distance_km)} km`,
            activity.avg_hr === null ? null : `${number.format(activity.avg_hr)} bpm average`,
          ].filter(Boolean);
          return <li key={index}>
            <strong>{activity.name || activity.type || "Activity"}</strong>
            {stats.length > 0 && <span>{stats.join(" · ")}</span>}
          </li>;
        })}
      </ul> : <p className={styles.muted}>No activity sessions recorded.</p>}
    </div>
  </div>;
}

export function HealthHistory({ today, observations }: { today: string; observations: Observation[] }) {
  const [period, setPeriod] = useState("30");
  const [selectedDate, setSelectedDate] = useState<string>();
  const [inspection, setInspection] = useState<{ index: number; metric: DailyMetric } | null>(null);
  const days = Number(period);
  const startMs = Date.parse(today) - (days - 1) * dayMs;
  const dates = Array.from({ length: days }, (_, index) => new Date(startMs + index * dayMs).toISOString().slice(0, 10));
  const start = dates[0];
  const rows = observations.filter(row => row.date >= start && row.date <= today);
  const byDate = new Map(rows.map(row => [row.date, row]));
  const selectedIndex = selectedDate ? dates.indexOf(selectedDate) : -1;
  const active = inspection?.index ?? (selectedIndex >= 0 ? selectedIndex : null);
  const detailDate = active === null ? (rows.at(-1)?.date ?? today) : dates[active];
  const detailRow = byDate.get(detailDate);
  const inspectedReading = inspection ? detailRow?.[inspection.metric.key] : null;
  const measured = groups.flatMap(group => group.metrics).filter(({ key }) => rows.some(row => row[key] !== null));

  return <>
    <div className={styles.toolbar}>
      <SegmentedControl label="Date range" value={period} onChange={value => {
        setPeriod(value);
        setInspection(null);
        setSelectedDate(undefined);
      }}>
        {periods.map(days => <SegmentedControlItem key={days} value={days} label={`${days} days`} />)}
      </SegmentedControl>
      <p className={styles.muted}><time dateTime={start}>{start}</time> – <time dateTime={today}>{today}</time></p>
    </div>
    <SectionCard title="Daily trends"
      description="Charts share the same dates. Hover or use the arrow keys to preview a day. Click, tap or press Enter to select it. Each chart has its own scale, with gaps for missing readings."
      action={<DateInput label="Inspect date" min={start} max={today} value={selectedDate}
        onChange={value => { setInspection(null); setSelectedDate(value); }} size="sm" />}>
      <p className={styles.inspection} aria-live="polite" aria-atomic="true">
        {active === null ? "Latest readings" : `Readings for ${detailDate}`}
        {inspection && <span className="sr-only">
          {`. ${inspection.metric.label}, ${inspectedReading == null ? "no reading" : `${number.format(inspectedReading)}${inspection.metric.unit}`}`}
        </span>}
      </p>
      <div className={styles.groups}>
        {groups.map(({ label, color, metrics }) => <section key={label} className={styles.group}>
          <h3>{label}</h3>
          <div className={styles.trends}>
            {metrics.map(metric => <Trend key={metric.key} metric={metric} color={color} dates={dates}
              values={dates.map(date => byDate.get(date)?.[metric.key] ?? null)}
              active={active} onInspect={index => setInspection(index === null ? null : { index, metric })}
              onSelect={index => setSelectedDate(dates[index])} />)}
          </div>
        </section>)}
      </div>
    </SectionCard>
    <SectionCard title="Day details" description={detailDate}>
      <DayDetails row={detailRow} />
    </SectionCard>
    <SectionCard title="Daily observations" description="Most recent first. A dash marks a missing reading.">
      {measured.length ? <Collapsible trigger={`View ${rows.length} dated records`}>
        <DailyObservations observations={rows} metrics={measured} />
      </Collapsible> : <p className={styles.muted}>No measurements in this period.</p>}
    </SectionCard>
  </>;
}
