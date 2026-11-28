import { Banner } from "@astryxdesign/core/Banner";
import { Collapsible } from "@astryxdesign/core/Collapsible";
import type { Report } from "@/lib/report";

/** Valuation caveats as sentences; worded once in scripts/lib/wealth/attention.py. */
export function valuationIssues(r: Report): string[] {
  return r.attention.find(item => item.kind === "valuation")?.observations ?? [];
}

export function DataHealth({ report: r }: { report: Report }) {
  const issues = valuationIssues(r);
  if (!issues.length) return <p className="text-sm text-ok">Recorded valuations are current.</p>;
  return (
    <Banner status="warning" className="quality-notice" title="Valuation needs review"
      description={`${r.fx.stale ? `MYR amounts use the exchange rate from ${r.fx.as_of}. ` : ""}${r.allocation.incomplete ? "Some holdings are unpriced. " : ""}Recorded valuations need review; check the observations below.`}>
      <Collapsible className="mt-2" trigger={<span className="text-sm font-medium">{issues.length} observations</span>}>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed">
          {issues.map((issue, i) => <li key={i}>{issue}</li>)}
        </ul>
      </Collapsible>
    </Banner>
  );
}
