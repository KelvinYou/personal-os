// What waits on the owner outside the Lab radar (docs/design/office-world.md "Town attention").
// One definition for the department buttons, the attention queue and the tab title.
import type { ProposalView } from "./finance-research.gen";
import type { FinanceStation } from "./office-departments";

export type TownWait = { department: "finance"; station: FinanceStation; count: number; label: string };

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

/** Proposals the Finance manager prepared that still need the owner's decision. */
export function researchWaitCount(proposals: Pick<ProposalView, "status">[]): number {
  return proposals.filter(view => view.status === "ready_for_review").length;
}

export function researchWaits(count: number | null): TownWait[] {
  return count ? [{ department: "finance", station: "research", count, label: plural(count, "proposal to review", "proposals to review") }] : [];
}

export const waitTotal = (waits: TownWait[]) => waits.reduce((sum, wait) => sum + wait.count, 0);
export const waitNote = (waits: TownWait[], department: TownWait["department"]) => waits.filter(wait => wait.department === department).map(wait => wait.label).join(" · ");
