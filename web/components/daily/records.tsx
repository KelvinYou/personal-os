import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@/components/ui/table";
import type { DailyData, DailyMetric, Observation } from "@/lib/daily";

export function DailyObservations({ observations, metrics }: { observations: Observation[]; metrics: readonly DailyMetric[] }) {
  return <Table density="compact" aria-label="Daily observations table">
    <TableHeader><TableRow isHeaderRow>
      <TableHeaderCell scope="col">Date</TableHeaderCell>
      {metrics.map(({ key, label }) => <TableHeaderCell key={key} scope="col">{label}</TableHeaderCell>)}
    </TableRow></TableHeader>
    <TableBody>{[...observations].reverse().map(row => <TableRow key={row.date}>
      <TableHeaderCell scope="row"><time dateTime={row.date}>{row.date}</time></TableHeaderCell>
      {metrics.map(({ key, unit }) => <TableCell className="num" key={key}>{row[key] === null ? "—" : `${row[key]}${unit}`}</TableCell>)}
    </TableRow>)}</TableBody>
  </Table>;
}

export function OpenDecisions({ decisions }: { decisions: DailyData["decisions"] }) {
  const open = decisions?.filter(decision => decision.status === "open" || decision.status === "pushed");
  if (!open?.length) return <p className="text-sm text-muted-foreground">
    {open ? "No open decisions are recorded." : "Decision records are unavailable."}
  </p>;
  return <ul className="overview-record-list">{open.map((decision, index) => <li key={decision.id ?? index}>
    <div><strong>{decision.expected_outcome || decision.id || "Decision"}</strong><small>{[decision.category, decision.status].filter(Boolean).join(" · ")}</small></div>
    <span>{decision.review_date ? `Review ${decision.review_date}` : "No review date"}</span>
  </li>)}</ul>;
}
