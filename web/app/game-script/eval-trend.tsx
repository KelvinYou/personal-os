"use client";

import { useState } from "react";
import { LineChart } from "@/components/shared/line-chart";
import { Select } from "@/components/shared/select";
import type { GameEval } from "@/lib/game-script-lab";
import { formatClock, formatDate, formatScore, formatTime } from "./format";

export function EvalTrend({ histories }: { histories: GameEval[][] }) {
  const [selection, select] = useState("0");
  const [hover, setHover] = useState<number | null>(null);
  const history = histories[Number(selection)];
  const firstScored = history.findIndex(row => row.score !== null);
  const lastScored = history.findLastIndex(row => row.score !== null);
  const records = history.slice(firstScored, lastScored + 1);
  const scoredCount = records.filter(row => row.score !== null).length;
  const last = records.at(-1)!;
  const first = records[0];
  const formatEndpoint = formatDate(first.at) === formatDate(last.at) ? formatClock : formatDate;
  const reading = hover === null ? last : records[hover];
  const dates = records.map(row => formatTime(row.at));
  const times = records.map(row => Date.parse(row.at));
  const elapsed = times.at(-1)! - times[0];
  const positions = elapsed ? times.map(time => (time - times[0]) / elapsed) : undefined;

  return <div className="grid gap-5 p-4 sm:p-6">
    <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
      <div className="grid gap-1" aria-live="polite" aria-atomic="true">
        <p className="text-xs font-medium text-muted-foreground">{hover === null ? "最新分数" : "该次分数"}</p>
        <p className="num text-4xl font-semibold tracking-tight text-foreground">{formatScore(reading.score)}</p>
        <p className="text-xs text-muted-foreground">
          <time dateTime={reading.at}>{formatTime(reading.at)} MYT</time> · {reading.n} 个样本
        </p>
      </div>
      <Select label="任务与策略" className="min-w-0 max-w-full sm:w-64" value={selection}
        options={histories.map(([row], i) => ({ value: String(i), label: row.task, description: row.policy }))}
        onValueChange={value => { select(value); setHover(null); }} />
    </div>
    <figure className="m-0 min-w-0">
      <LineChart labels={dates} series={[{ label: `${last.task} · ${last.policy}`, color: "var(--color-accent)", values: records.map(row => row.score) }]}
        xPositions={positions} hoverIndex={hover} onHover={setHover} yDomain={[0, 1]} markers showYAxis />
      <figcaption className="ml-7 flex justify-between gap-2 text-xs text-muted-foreground">
        <time dateTime={first.at}>{formatEndpoint(first.at)}</time>
        <span>{scoredCount === history.length ? `${scoredCount} 次评测` : `${scoredCount} / ${history.length} 笔有分数`}</span>
        <time dateTime={last.at}>{formatEndpoint(last.at)}</time>
      </figcaption>
    </figure>
  </div>;
}
