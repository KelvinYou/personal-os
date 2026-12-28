"use client";

import { useState } from "react";
import { LineChart } from "@/components/shared/line-chart";
import type { SocialAccount } from "@/lib/social-lab";

export function FollowerChart({ rows }: { rows: SocialAccount["followers"] }) {
  const [hover, setHover] = useState<number | null>(null);
  if (rows.length < 2) return <p className="text-sm text-muted-foreground">{rows.length ? `只有 ${rows[0].date} 一天的记录，满两天才画走势。` : "还没有粉丝记录。"}</p>;
  const shown = rows[hover ?? rows.length - 1];
  return (
    <div>
      <p className="num text-sm text-muted-foreground"><span className="text-xl font-semibold text-foreground">{shown.count.toLocaleString("en")}</span> · {shown.date}</p>
      <LineChart labels={rows.map(r => r.date)} series={[{ label: "粉丝", color: "var(--series-1)", values: rows.map(r => r.count) }]}
        zeroBaseline={false} markers hoverIndex={hover} onHover={setHover} />
      <p className="num mt-2 flex justify-between text-xs text-muted-foreground"><span>{rows[0].date}</span><span>{rows.at(-1)!.date}</span></p>
    </div>
  );
}
