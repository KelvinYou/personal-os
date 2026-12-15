/** Agent board session scores (docs/design/office-attention-radar.md §3.4). */
export interface SessionJudgement {
  value: number;
  value_reason: string;
  outcome: string;
  savings: string[];
  judge_cost_usd: number | null;
  last_event_at: string;
  judged_at: string;
  model: string;
}
export interface JudgementSnapshot { enabled: boolean; pending: number; sessions: Record<string, SessionJudgement> }

const text = (v: unknown, max: number) => typeof v === "string" && [...v].length <= max;

export function parseJudgements(raw: unknown): JudgementSnapshot {
  const fail = () => { throw new Error("invalid_judgements"); };
  if (!raw || typeof raw !== "object") fail();
  const r = raw as Record<string, unknown>;
  if (r.schema_version !== 1 || typeof r.enabled !== "boolean" || !Number.isInteger(r.pending) || !r.sessions || typeof r.sessions !== "object") fail();
  const sessions: Record<string, SessionJudgement> = {};
  for (const [id, value] of Object.entries(r.sessions as Record<string, unknown>)) {
    const j = value as Record<string, unknown>;
    // One bad record is dropped, not the whole board.
    if (!j || !Number.isInteger(j.value) || (j.value as number) < 1 || (j.value as number) > 10 || !text(j.value_reason, 240) || !text(j.outcome, 200)
      || !Array.isArray(j.savings) || j.savings.length > 3 || !j.savings.every(s => text(s, 200)) || typeof j.judged_at !== "string" || typeof j.model !== "string") continue;
    sessions[id] = { value: j.value as number, value_reason: j.value_reason as string, outcome: j.outcome as string, savings: j.savings as string[],
      judge_cost_usd: typeof j.judge_cost_usd === "number" ? j.judge_cost_usd : null, last_event_at: String(j.last_event_at ?? ""), judged_at: j.judged_at as string, model: j.model as string };
  }
  return { enabled: r.enabled as boolean, pending: r.pending as number, sessions };
}
