import { EvalSignalChart } from "@/components/eval-signal-chart";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/action";
import { Collapsible } from "@/components/ui/disclosure";
import { loadCorrectionRecurrence, loadEvalRollupHistory } from "@/lib/eval-rollup";
import { loadFlowGraph } from "@/lib/flows";
import { loadSkillRegressions } from "@/lib/skill-regressions";
import { pct } from "@/lib/utils";
import { OverviewNote, OverviewSection } from "./section";

export async function OverviewDiagnostics() {
  const [history, corrections, evals, graph] = await Promise.all([
    loadEvalRollupHistory(), loadCorrectionRecurrence(), loadSkillRegressions().catch(() => null), loadFlowGraph(),
  ]);
  const latest = history.at(-1);
  const correctionMonth = corrections?.at(-1);
  const workflows = graph?.nodes.filter(node => node.kind === "workflow");
  const scheduled = workflows?.filter(node => node.meta.trigger === "schedule") ?? [];
  return <OverviewSection id="overview-diagnostics" title="Diagnostics">
    <div className="overview-grid">
      <SectionCard headingLevel={3} title="Agent signals" action={<Button href="/eval-rollup" variant="ghost" label="Open agent signals" />}>
        {latest ? <>
          <EvalSignalChart history={history.slice(-6)} />
          <p className="mt-2 text-sm">{latest.unreviewed_count} of {latest.session_count} sessions awaiting review in {latest.month}.</p>
        </> : <OverviewNote>No monthly agent rollups are available.</OverviewNote>}
        {correctionMonth && <p className="mt-3 text-sm">{correctionMonth.month} · {correctionMonth.logged} corrections · {correctionMonth.repeats} repeated{correctionMonth.repeat_rate_pct != null && ` (${pct(correctionMonth.repeat_rate_pct, 0)})`}.</p>}
      </SectionCard>
      <SectionCard headingLevel={3} title="Skill evals" action={<Button href="/skill-regressions" variant="ghost" label="Open skill evals" />}>
        {evals ? <>
          <dl className="overview-counts">
            <div><dt>Pass</dt><dd>{evals.summary.passed}</dd></div>
            <div><dt>Fail</dt><dd>{evals.summary.failed}</dd></div>
            <div><dt>Inconclusive</dt><dd>{evals.summary.inconclusive}</dd></div>
            <div><dt>Unreviewed</dt><dd>{evals.summary.unreviewed}</dd></div>
          </dl>
          <p className="mt-3 text-sm text-muted-foreground">{evals.cases.length} cases · {evals.summary.runs} recorded runs{evals.errors.length > 0 && ` · ${evals.errors.length} invalid records`}.</p>
        </> : <OverviewNote>Skill eval results are unavailable.</OverviewNote>}
      </SectionCard>
      <SectionCard headingLevel={3} title="Workflows" action={<Button href="/flows" variant="ghost" label="Open workflow map" />}>
        {workflows ? <><dl className="overview-counts">
          <div><dt>Registered</dt><dd>{workflows.length}</dd></div>
          <div><dt>Scheduled</dt><dd>{scheduled.length}</dd></div>
          <div><dt>Hook-triggered</dt><dd>{workflows.filter(node => node.meta.trigger === "hook").length}</dd></div>
        </dl>{scheduled.length > 0 && <Collapsible className="mt-3" trigger="Scheduled workflows">
          <ul className="overview-record-list">{scheduled.map(workflow => <li key={workflow.id}><div>{workflow.label}</div></li>)}</ul>
        </Collapsible>}</> : <OverviewNote>The generated workflow map is unavailable.</OverviewNote>}
      </SectionCard>
    </div>
  </OverviewSection>;
}
