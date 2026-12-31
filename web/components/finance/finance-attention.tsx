import { Collapsible } from "@/components/ui/disclosure";
import { ArrowRight } from "lucide-react";
import type { AttentionItem, Report } from "@/lib/report";
import { StatusBadge } from "@/components/status-badge";
import { attentionTitle } from "@/lib/utils";

const ACTION: Record<AttentionItem["target"], string> = { liabilities: "Review liabilities", cash: "Open cash accounts", stocks: "Open investments" };

/** Renders report.attention, built in scripts/lib/wealth/attention.py and shared
 * with the Office Finance notice and the phone push. */
export function FinanceAttention({ report, hrefBase = "", linkTitles = false }: { report: Report; hrefBase?: string; linkTitles?: boolean }) {
  const items = report.attention;
  if (!items.length) return <p className="text-sm text-muted-foreground"><StatusBadge severity="OK">Clear</StatusBadge> <span className="ml-2">Nothing in the recorded data needs action. Unrecorded accounts are not checked.</span></p>;
  return <ul className="attention-list">
    {items.map(item => <li key={item.id} className="attention-item">
      <StatusBadge severity={item.severity} className="mt-0.5 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="font-medium">{linkTitles
          ? <a href={`${hrefBase}#${item.target}`} className="inline-flex items-center gap-2">{attentionTitle(item)}<ArrowRight size={15} aria-hidden="true" /></a>
          : attentionTitle(item)}</p>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{item.detail}</p>
        {item.observations.length > 0 && <Collapsible className="mt-2 text-sm" trigger={<span className="text-muted-foreground">Show observations</span>}><ul className="mt-2 list-disc space-y-1.5 pl-5 leading-relaxed">{item.observations.map((line, i) => <li key={i}>{line}</li>)}</ul></Collapsible>}
      </div>
      {!linkTitles && <a href={`${hrefBase}#${item.target}`} className="attention-link">{ACTION[item.target]}<ArrowRight size={15} aria-hidden="true" /></a>}
    </li>)}
  </ul>;
}
