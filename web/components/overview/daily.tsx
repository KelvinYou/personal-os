import { LineChart } from "@/components/shared/line-chart";
import { SectionCard } from "@/components/shared/section-card";
import { Stat } from "@/components/shared/stat";
import { Collapsible } from "@/components/ui/disclosure";
import { DailyObservations, OpenDecisions } from "@/components/daily/records";
import { dailyMetrics } from "@/lib/daily";
import { loadDaily } from "@/lib/daily-server";
import { OverviewNote, OverviewSection } from "./section";

export async function OverviewDaily() {
  const data = await loadDaily();
  const observations = data?.observations ?? [];
  const shown = dailyMetrics.filter(({ key }) => observations.some(row => row[key] !== null));
  const sleep = observations.flatMap(row => row.sleep_hours === null ? [] : [{ date: row.date, value: row.sleep_hours }]);

  return <OverviewSection id="overview-daily" title="Health & daily life" href="/health" linkLabel="Open health dashboard">
    {shown.length ? <>
      <div className="overview-stats" aria-label="Latest recorded daily metrics">
        {shown.map(({ key, label, unit }) => {
          const latest = observations.findLast(row => row[key] !== null);
          return <Stat key={key} label={label} value={`${latest?.[key]}${unit}`} hint={latest?.date} />;
        })}
      </div>
      <SectionCard headingLevel={3} title="Sleep history" description="Recorded sleep duration in hours. Dates without a reading are omitted from the chart.">
        {sleep.length > 1 ? <figure data-overview-chart="sleep">
          <LineChart labels={sleep.map(row => row.date)} series={[{ label: "Sleep duration", color: "var(--series-2)", values: sleep.map(row => row.value) }]} markers />
          <figcaption className="overview-chart-dates num"><time dateTime={sleep[0].date}>{sleep[0].date}</time><time dateTime={sleep.at(-1)?.date}>{sleep.at(-1)?.date}</time></figcaption>
        </figure> : <OverviewNote>{sleep.length ? "One sleep reading is available." : "No sleep readings in the recent daily logs."}</OverviewNote>}
        <Collapsible className="mt-4 border-t pt-3" trigger="Read daily observations">
          <DailyObservations observations={observations} metrics={shown} />
        </Collapsible>
      </SectionCard>
    </> : <OverviewNote>{data ? "No measurements in the recent daily logs." : "Daily observations are unavailable."}</OverviewNote>}
    <SectionCard headingLevel={3} title="Open decisions">
      <OpenDecisions decisions={data?.decisions ?? null} />
    </SectionCard>
  </OverviewSection>;
}
