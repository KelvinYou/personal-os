import type { ReactNode } from "react";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Spinner } from "@astryxdesign/core/Spinner";
import { cn } from "@/lib/utils";

export type DataStateKind = "complete" | "loading" | "empty" | "error" | "partial";

const status = { complete: "success", error: "error", partial: "warning" } as const;
const labels = { complete: "Complete", error: "Unavailable", partial: "Partial coverage" };

/**
 * Presentation only: callers own the trigger, amounts, scope and recovery action.
 * Outcome states (complete / partial / error) render as an Astryx Banner whose icon and word
 * carry the status; loading and empty stay a neutral block. The heading stays a real h2/h3.
 */
export function DataState({ state, title, description, statusLabel, action, className, headingLevel = 3 }: {
  headingLevel?: 2 | 3;
  state: DataStateKind;
  title: string;
  description: ReactNode;
  statusLabel?: string;
  action?: ReactNode;
  className?: string;
}) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const heading = <Heading className="text-lg font-semibold leading-snug">{title}</Heading>;
  const body = <div className="text-sm leading-6 text-muted-foreground">{description}</div>;
  const actions = action ? <div className="flex flex-wrap gap-3">{action}</div> : null;
  if (state === "loading" || state === "empty") return (
    <div className={cn("min-w-0 space-y-4 rounded-xl border bg-background p-5 [overflow-wrap:anywhere]", className)}>
      <div role="status" aria-live="polite" aria-atomic="true" aria-busy={state === "loading"} className="space-y-3">
        {state === "loading" && <Spinner size="sm" />}
        {heading}
        {body}
      </div>
      {actions}
    </div>
  );
  return (
    <div className={cn("min-w-0 [overflow-wrap:anywhere]", className)}>
      <div role="status" aria-live="polite" aria-atomic="true" aria-busy={false}>
        <Banner
          status={status[state]}
          title={<span className="grid justify-items-start gap-2"><Badge variant={status[state]} label={statusLabel ?? labels[state]} />{heading}</span>}
          description={body}
          endContent={actions}
          collapsible={false}
        />
      </div>
    </div>
  );
}
