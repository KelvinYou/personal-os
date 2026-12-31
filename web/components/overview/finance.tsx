import { AllocationBar } from "@/components/allocation-bar";
import { FinanceAttention } from "@/components/finance/finance-attention";
import { LineChart } from "@/components/shared/line-chart";
import { Money, Private } from "@/components/shared/privacy";
import { SectionCard } from "@/components/shared/section-card";
import { Stat } from "@/components/shared/stat";
import { Button } from "@/components/ui/action";
import { Collapsible } from "@/components/ui/disclosure";
import { accountLabel, pct, signedPct } from "@/lib/utils";
import { loadActivity, type ActivityResult } from "@/lib/activity";
import { loadReport, type Report } from "@/lib/report";
import { OverviewNote, OverviewSection } from "./section";

function AssetHistory({ activity }: { activity: ActivityResult }) {
  if (!activity.ok) return <OverviewNote>Asset history is unavailable.</OverviewNote>;
  const points = activity.report.points.slice(-30);
  const dates = points.map(point => point.date);
  if (points.length < 2) return <OverviewNote>{dates[0] ? `One snapshot recorded on ${dates[0]}.` : "No recorded asset snapshots."} Two snapshots are needed for a trend.</OverviewNote>;

  return <figure className="overview-asset-figure" data-overview-chart="assets">
    <LineChart labels={dates} series={[{ label: "Gross tracked assets", color: "var(--series-1)", values: points.map(point => point.tracked_total_myr) }]}
      fillFirstSeries zeroBaseline={false} markers={points.length <= 12} />
    <div className="overview-chart-dates num"><time dateTime={dates[0]}>{dates[0]}</time><time dateTime={dates.at(-1)}>{dates.at(-1)}</time></div>
    <figcaption className="text-xs text-muted-foreground">{points.length} recorded snapshots · fitted scale · before debt.</figcaption>
  </figure>;
}

function RecordedAccounts({ report }: { report: Report }) {
  const positions = [...report.stocks.positions].sort((a, b) => (b.market_value_myr ?? -1) - (a.market_value_myr ?? -1));
  return <SectionCard headingLevel={3} title="Recorded accounts & holdings">
    <div className="overview-grid">
      <Collapsible trigger={`Cash accounts · ${report.cash.accounts.length}`}>
        {report.cash.accounts.length ? <ul className="overview-record-list">{report.cash.accounts.map(account => <li key={account.key}>
          <div><strong>{accountLabel(account.key)}</strong><small>{pct(account.rate, 2)}{account.lock_until && ` · matures ${account.lock_until}`}</small></div>
          <span className="num"><Money value={account.balance_myr} /></span>
        </li>)}</ul> : <OverviewNote>No recorded cash accounts.</OverviewNote>}
      </Collapsible>
      <Collapsible trigger={`Investments · ${positions.length}`}>
        {positions.length ? <ul className="overview-record-list">{positions.map(position => <li key={`${position.market}:${position.symbol}`}>
          <div><strong>{position.symbol}</strong><small>{position.market}{position.price_as_of && ` · priced ${position.price_as_of}`}</small></div>
          <span className="num">{position.market_value_myr === null ? "Unpriced" : <Money value={position.market_value_myr} />}
            {position.pnl_pct !== null && <small>{signedPct(position.pnl_pct, 2)}</small>}</span>
        </li>)}</ul> : <OverviewNote>No recorded investments.</OverviewNote>}
      </Collapsible>
      <Collapsible trigger={`Liabilities · ${report.liabilities.accounts.length}`}>
        {report.liabilities.accounts.length ? <ul className="overview-record-list">{report.liabilities.accounts.map(debt => <li key={debt.key}>
          <div><strong>{accountLabel(debt.key)}</strong><small>{debt.payment_due_date ? `Due ${debt.payment_due_date}` : debt.as_of ? `Recorded ${debt.as_of}` : "No balance date"}{debt.stale && " · stale"}</small></div>
          <span className="num">{debt.outstanding_myr === null ? "Principal missing" : <Money value={debt.outstanding_myr} />}</span>
        </li>)}</ul> : <OverviewNote>No recorded liabilities.</OverviewNote>}
      </Collapsible>
    </div>
  </SectionCard>;
}

export async function OverviewFinance() {
  const [wealth, activity] = await Promise.all([loadReport(), loadActivity()]);
  const report = wealth.ok ? wealth.report : null;
  const month = activity.ok ? activity.report.current_month : null;
  const recent = activity.ok ? activity.report.transactions.slice(0, 5) : [];
  const afterDebt = report?.balance_sheet.after_known_debt_myr;
  const partial = report && (!report.liabilities.balances_complete || report.allocation.incomplete || report.excluded_cash.length > 0);

  return <OverviewSection id="overview-finance" title="Finance" href="/finance" linkLabel="Open Finance">
    {report ? <>
      <div className="kpi-strip overview-kpis" aria-label="Recorded balances">
        <Stat className="kpi-primary" label="Gross tracked assets" value={<Money value={report.tracked_total_myr} />} hint={`As of ${report.as_of} · MYR`} />
        <Stat label="After known debt" value={afterDebt == null ? "Unavailable" : <Money value={afterDebt} />} hint={partial ? "Partial coverage" : undefined} />
        <Stat label="Available cash" value={<Money value={report.cash.liquid_now} />} hint={`Cash yield ${pct(report.cash.weighted_avg_rate, 2)}`} />
        <Stat label="Monthly commitments" value={<Money value={report.liabilities.monthly_commitments_myr} />} hint={`${report.maturity.length} deposits in the maturity window`} />
      </div>
      <OverviewNote>Tracked balances cover recorded assets and debt. {month?.changePct != null && <>This month’s gross asset change was {signedPct(month.changePct, 2)}, including cash flows.</>}</OverviewNote>
    </> : <OverviewNote>Current balances and finance alerts are unavailable.</OverviewNote>}
    <div className="overview-grid">
      <SectionCard headingLevel={3} title="Gross asset history" action={<Button href="/finance#history" variant="ghost" label="Full history" />}>
        <AssetHistory activity={activity} />
      </SectionCard>
      <SectionCard headingLevel={3} title="Asset allocation">
        {report ? <>
          {report.allocation.incomplete && <p className="mb-3 text-sm text-warning">Partial allocation · {report.allocation.unpriced_symbols.length} unpriced holdings excluded.</p>}
          <AllocationBar slices={report.allocation.slices} />
        </> : <OverviewNote>Allocation is unavailable.</OverviewNote>}
      </SectionCard>
    </div>
    <div className="overview-grid">
      <SectionCard headingLevel={3} title={report ? `Finance attention · ${report.attention.length}` : "Finance attention"}>
        {report ? <FinanceAttention report={report} hrefBase="/finance" /> : <OverviewNote>Recorded alerts are unavailable.</OverviewNote>}
      </SectionCard>
      <SectionCard headingLevel={3} title="Recent transactions" action={<Button href="/finance#activity" variant="ghost" label="Open journal" />}>
        {recent.length ? <ul className="overview-record-list">
          {recent.map(entry => <li key={entry.id}>
            <div>
              <strong>{entry.symbol ? `${entry.kind} ${entry.symbol}` : accountLabel(entry.account)}</strong>
              {entry.counter_account && <small>To {accountLabel(entry.counter_account)}</small>}
              <small>{entry.occurred_on ?? `Recorded ${entry.recorded_on}`} · {entry.kind}</small>
              {entry.description && <small><Private>{entry.description}</Private></small>}
            </div>
            <span className="num"><Private>{entry.currency} {entry.amount.toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Private></span>
          </li>)}
        </ul> : <OverviewNote>{activity.ok ? "No transactions are recorded in the journal." : "The transaction journal is unavailable."}</OverviewNote>}
      </SectionCard>
    </div>
    {report && <RecordedAccounts report={report} />}
  </OverviewSection>;
}
