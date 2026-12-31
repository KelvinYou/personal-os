"use client";

import { useState } from "react";
import { LineChart } from "@/components/shared/line-chart";
import type { SocialAccount } from "@/lib/social-lab";

export function FollowerChart({ rows }: { rows: SocialAccount["followers"] }) {
  const [hover, setHover] = useState<number | null>(null);
  if (!rows.length) return <p className="text-sm text-muted-foreground">还没有粉丝记录。</p>;
  const shown = rows[hover ?? rows.length - 1] ?? rows.at(-1)!;
  const first = Date.parse(rows[0].date);
  const span = Date.parse(rows.at(-1)!.date) - first;
  return (
    <div>
      <p className="num flex flex-wrap items-baseline gap-x-3 text-xs text-muted-foreground">
        <span className="text-2xl font-semibold text-foreground">{shown.count.toLocaleString("en")}</span>
        <time dateTime={shown.date}>{shown.date}</time>
      </p>
      {rows.length === 1 ? <p className="mt-2 text-sm text-muted-foreground">再有一天的读数就能查看走势。</p> : <>
        <LineChart labels={rows.map(r => r.date)} series={[{ label: "粉丝", color: "var(--series-1)", values: rows.map(r => r.count) }]}
          xPositions={span > 0 ? rows.map(row => (Date.parse(row.date) - first) / span) : undefined}
          zeroBaseline={false} showYAxis markers hoverIndex={hover} onHover={setHover} />
        <p className="num mt-2 flex justify-between gap-2 text-xs text-muted-foreground">
          <span>{rows[0].date}</span><span>纵轴按读数范围显示</span><span>{rows.at(-1)!.date}</span>
        </p>
      </>}
    </div>
  );
}
