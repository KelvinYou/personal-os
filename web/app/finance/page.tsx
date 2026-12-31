import { DashboardHeader, DashboardPage } from "@/components/shared/dashboard-page";
import { CreditCard, CalendarDays, Landmark, Wallet, TrendingUp, BellRing, ReceiptText } from "lucide-react";
import { AllocationPanel } from "@/components/allocation-panel";
import { CashTable } from "@/components/cash-table";
import { LiabilitiesPanel } from "@/components/liabilities-panel";
import { MaturityPanel } from "@/components/maturity-panel";
import { PositionsTable } from "@/components/positions-table";
import { SectionCard } from "@/components/shared/section-card";
import { Banner, Card } from "@/components/ui/surface";
import { TrackedAssetsChart } from "@/components/tracked-assets-chart";
import { FinanceAttention } from "@/components/finance/finance-attention";
import { FinanceTabs } from "@/components/finance/finance-tabs";
import { loadActivity } from "@/lib/activity";
import { FinanceJournal } from "@/components/finance-journal";
import { DataState } from "@/components/shared/data-state";
import { loadReport } from "@/lib/report";
import { pct } from "@/lib/utils";
import { Money, Private, PrivacyProvider, PrivacyToggle } from "@/components/shared/privacy";

export const dynamic = "force-dynamic";

/** Balance and history → allocation → needs attention → holding details.
 * Every figure comes from
 * scripts/wealth_check.py or lib/activity; this page only arranges them. */
export default async function Page() {
  const [result, activity] = await Promise.all([loadReport(), loadActivity()]);
  if (!result.ok) return (
    <DashboardPage className="space-y-8">
      <DashboardHeader title="Financial overview" />
      <Banner status="error" title={result.message} description={<>Finance data could not be loaded. Run <code>make wealth</code> in the repository to inspect the error.</>}>
        {result.detail && <pre className="mt-4 overflow-x-auto rounded-lg bg-muted p-3 text-xs">{result.detail}</pre>}
      </Banner>
    </DashboardPage>
  );
  const r = result.report;
  const current = activity.ok ? activity.report.current_month : null;
  const adjusted = r.balance_sheet.after_known_debt_myr;
  const partial = !r.liabilities.balances_complete || r.allocation.incomplete || r.excluded_cash.length > 0;
  const attention = r.attention.length;

  const cashTab = <div className="space-y-8">
    <dl className="finance-balance-metrics">
      <div><dt>Total cash &amp; savings</dt><dd className="num"><Money value={r.cash.total_cash} /></dd></div>
      <div><dt>Available cash, including T+1</dt><dd className="num"><Money value={r.cash.liquid_now} /></dd></div>
    </dl>
    <CashTable report={r} />
    <div>
      <h3 className="flex items-center gap-2 text-sm font-semibold"><CalendarDays size={16} aria-hidden="true" className="text-muted-foreground" />Maturities within {r.thresholds.maturity_alert_days} days</h3>
      {r.maturity.length ? <div className="mt-4 space-y-8">{r.maturity.map(ev => <MaturityPanel key={ev.key} event={ev} />)}</div> : <p className="mt-2 text-sm text-muted-foreground">No fixed deposits mature in this window.</p>}
    </div>
    {r.excluded_cash.length > 0 && <div>
      <h3 className="flex items-center gap-2 text-sm font-semibold"><Wallet size={16} aria-hidden="true" className="text-muted-foreground" />Travel wallets <span className="font-normal text-muted-foreground">· original currency, not in MYR totals</span></h3>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">{r.excluded_cash.map(wallet => <Card key={wallet.key} role="article" padding={4} className="wallet-card"><p className="text-sm text-muted-foreground">{wallet.key === "wechat_pay" ? "WeChat Pay" : wallet.key === "alipay" ? "Alipay" : wallet.key}</p><p className="num mt-2 text-xl font-semibold"><Private>{wallet.currency} {wallet.balance.toLocaleString("en", {minimumFractionDigits:2, maximumFractionDigits:2})}</Private></p><p className="mt-1 text-xs text-muted-foreground">Observed {wallet.as_of}</p></Card>)}</div>
    </div>}
  </div>;

  return (
    <PrivacyProvider><DashboardPage className="finance-page space-y-7">
      <DashboardHeader title="Financial overview"
        actions={<div className="flex flex-wrap items-center gap-3"><PrivacyToggle /><p className="as-of">As of <time dateTime={r.as_of}>{r.as_of}</time> · MYR</p></div>} />

      <div className="finance-analysis">
        <section id="history" aria-labelledby="asset-balance-heading" className="finance-chart-card finance-balance">
          <header className="finance-balance-header">
            <div>
              <h2 id="asset-balance-heading">Gross tracked assets</h2>
              <p className="finance-balance-total num"><Money value={r.tracked_total_myr} /></p>
            </div>
            <dl className="finance-balance-metrics">
              <div>
                <dt>{partial ? <a href={attention ? "#attention" : "#liabilities"}>After known debt (partial)</a> : "After known debt"}</dt>
                <dd className="num">{adjusted === null ? "Unknown" : <Money value={adjusted} />}</dd>
              </div>
              <div>
                <dt>Annual cash yield</dt>
                <dd className="num">{pct(r.cash.weighted_avg_rate, 2)}</dd>
              </div>
            </dl>
          </header>
          <div className="finance-chart-body">
            {activity.ok ? <TrackedAssetsChart points={activity.report.points} months={activity.report.months} asOf={activity.report.as_of} current={current} /> : <DataState state="error" title="History unavailable" description={activity.message} />}
          </div>
        </section>
        <SectionCard id="allocation" className="finance-chart-card" title="Asset allocation">
          <AllocationPanel slices={r.allocation.slices} investments={activity.ok ? activity.report.investments : null} />
        </SectionCard>
      </div>
      <p className="finance-scope text-xs text-muted-foreground">Totals exclude property, unpriced assets, unconverted wallets and unrecorded debt.</p>

      <SectionCard id="attention" icon={BellRing} title={attention ? `Needs attention · ${attention}` : "Needs attention"}>
        <FinanceAttention report={r} linkTitles />
      </SectionCard>

      <section aria-label="Accounts and activity">
        <FinanceTabs label="Accounts and activity" tabs={[
          { id: "cash", label: "Cash & savings", icon: <Landmark size={16} aria-hidden="true" />, badge: String(r.cash.accounts.length), content: cashTab },
          { id: "stocks", label: "Investments", icon: <TrendingUp size={16} aria-hidden="true" />, badge: String(r.stocks.total_count), content: <PositionsTable report={r} /> },
          { id: "liabilities", label: "Liabilities", icon: <CreditCard size={16} aria-hidden="true" />, content: <LiabilitiesPanel report={r} /> },
          { id: "activity", label: "Journal", icon: <ReceiptText size={16} aria-hidden="true" />, content: activity.ok ? <FinanceJournal entries={activity.report.transactions} state={activity.report.journal_state} /> : <DataState state="error" title="Journal unavailable" description={activity.message} /> },
        ]} />
      </section>
    </DashboardPage></PrivacyProvider>
  );
}
