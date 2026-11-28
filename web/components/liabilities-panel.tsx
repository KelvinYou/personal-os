import { Badge } from "@astryxdesign/core/Badge";
import { Card } from "@astryxdesign/core/Card";
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { CreditCard, House, Car, CircleHelp } from "lucide-react";
import type { Report } from "@/lib/report";
import { Money } from "@/components/shared/privacy";

const labels: Record<string, string> = { credit_card: "Credit card", housing: "Home loan", auto: "Car loan" };
const debtIcons = { credit_card: CreditCard, housing: House, auto: Car };
export function LiabilitiesPanel({ report: r }: { report: Report }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {r.liabilities.accounts.map(debt => {
        const Icon = debtIcons[debt.type as keyof typeof debtIcons] ?? CircleHelp;
        return (
        <Card key={debt.key} role="article" padding={5} className="debt-card">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 font-medium"><Icon size={17} aria-hidden="true" className="text-muted-foreground" />{labels[debt.type] ?? debt.type}</h3>
            <Badge variant={debt.outstanding_myr === null || debt.stale ? "warning" : "neutral"}
              label={debt.outstanding_myr === null ? "Principal missing" : debt.stale ? "Balance stale" : "Recorded balance"} />
          </div>
          {debt.outstanding_myr === null
            ? <p className="mt-5 text-sm text-muted-foreground">Outstanding principal not recorded</p>
            : <p className="num mt-5 text-2xl font-semibold tracking-tight"><Money value={debt.outstanding_myr} /></p>}
          <p className="mt-2 break-words text-xs text-muted-foreground">{debt.key.replaceAll("_", " ")}</p>
          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Monthly payment</dt><dd className="num">{debt.monthly_myr === null ? "Not recorded" : <Money value={debt.monthly_myr} />}</dd></div>
            {debt.monthly_full_myr !== null && <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Full installment</dt><dd className="num"><Money value={debt.monthly_full_myr} /></dd></div>}
            <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Balance observed</dt><dd>{debt.as_of ?? "Not recorded"}</dd></div>
            {debt.type === "credit_card" && <>
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Statement due</dt><dd className="num">{debt.statement_due_myr === null ? "Not recorded" : <Money value={debt.statement_due_myr} />}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Payment deadline</dt><dd>{debt.payment_due_date ?? "Not recorded"}</dd></div>
            </>}
          </dl>
          {debt.notes && <Collapsible className="mt-5 border-t pt-3 text-xs leading-relaxed text-muted-foreground" trigger={<span>Payment notes</span>}><p className="mt-2">{debt.notes}</p></Collapsible>}
        </Card>
      ); })}
      {!r.liabilities.accounts.length && <p className="text-sm text-muted-foreground">No liabilities recorded. This does not establish that you have no debt.</p>}
    </div>
  );
}
