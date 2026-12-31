import { characterProfile } from "./office-character";
// Python lib/office/monitor.py + attention.py own the observation projection,
// state and attention rules (docs/design/office-attention-radar.md). This
// browser-safe module validates that boundary; it does not derive live state.
export const officeStates = ["working", "waiting", "idle", "completed", "error", "unknown"] as const;
export type OfficeState = typeof officeStates[number];
export const attentionZones = ["needs_you", "working", "review", "done"] as const;
export type AttentionZone = typeof attentionZones[number];
export const toolKinds = ["edit", "read", "command", "web", "agent", "think", "other"] as const;
export type ToolKind = typeof toolKinds[number];
export type SourceCoverage = "connected" | "unavailable" | "disabled";
/** `detail`: short target of the step (file, command, query, first line of a message); absent in older snapshots (§3.5). */
export interface OfficeEvent { id: string; at: string; kind: string; label: string; detail?: string | null }
export const planStatuses = ["pending", "doing", "done", "dropped"] as const;
export type PlanStatus = typeof planStatuses[number];
export interface PlanStep { text: string; status: PlanStatus }
/** The agent's own task list: TodoWrite / Task*, claude-mem work_state_write or Codex update_plan (§3.5). */
export interface OfficePlan { title: string | null; note: string | null; steps: PlanStep[]; updated_at: string | null; closed: boolean }
export interface OfficeSegment { at: string; state: OfficeState; attention: AttentionZone; tool: ToolKind | null }
/** Token counters summed across models; cache_write covers both cache lifetimes. */
export interface OfficeUsage { input: number; output: number; cache_read: number; cache_write: number }
/** One delegate in its parent's tree, kept after it leaves the room (§3.1). */
export interface OfficeSubagent {
  session_id: string;
  agent_type: string | null;
  model: string | null;
  state: OfficeState;
  attention: AttentionZone;
  started_at: string | null;
  last_event_at: string | null;
  usage: OfficeUsage | null;
  cost_usd: number | null;
}
export interface OfficeRequestCost {
  at: string;
  model: string;
  kind: "request" | "update";
  cost_usd: number | null;
}
export interface OfficeSession {
  session_id: string;
  parent_session_id: string | null;
  /** Claude ai-title/custom-title or Codex thread name, one line, at most TITLE_MAX_CHARS; null for subagents and untitled sessions (v4). */
  title: string | null;
  /** For a `codex exec` run: the session whose shell call started it, matched by folder and time (v5). */
  launched_by: string | null;
  /** Git repo the session ran in (`outer/inner` when nested); only the /board scope `all` relies on it (v5, optional). */
  repo?: string | null;
  runtime: "codex" | "claude" | "demo";
  role_ids: string[];
  state: OfficeState;
  evidence: "local_transcript" | "demo";
  started_at: string | null;
  last_event_at: string | null;
  activity_label: string;
  last_tool_outcome: "ok" | "error" | null;
  coverage: "observed" | "partial";
  events: OfficeEvent[];
  artifact_refs: string[];
  attention: AttentionZone;
  attention_since: string | null;
  tool: ToolKind | null;
  segments: OfficeSegment[];
  model: string | null;
  agent_type: string | null;
  usage: OfficeUsage | null;
  /** Estimated list-price USD; null when a model has no configured price. */
  cost_usd: number | null;
  subagents: OfficeSubagent[];
  request_costs?: { older: boolean; steps: OfficeRequestCost[] };
  /** What the current step is aimed at; only while working or waiting (§3.5, optional). */
  detail?: string | null;
  plan?: OfficePlan | null;
}
export interface OfficeSnapshot {
  schema_version: 5;
  source_status: "connected" | "partial";
  source: "local_transcripts" | "demo";
  source_coverage: { codex: SourceCoverage; claude: SourceCoverage };
  observed_at: string;
  poll_interval_ms: number;
  stale_after_seconds: number;
  warnings: string[];
  sessions: OfficeSession[];
}

const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const strings = (v: unknown): v is string[] => Array.isArray(v) && v.every(x => typeof x === "string");
const date = (v: unknown) => typeof v === "string" && Number.isFinite(Date.parse(v));
const nullableDate = (v: unknown) => v === null || date(v);
const member = (value: unknown, choices: readonly unknown[]) => choices.includes(value);
const keys = (value: Record<string, unknown>, expected: string[]) => Object.keys(value).length === expected.length && expected.every(key => Object.hasOwn(value, key));
const SNAPSHOT_KEYS = ["schema_version", "source_status", "source", "source_coverage", "observed_at", "poll_interval_ms", "stale_after_seconds", "warnings", "sessions"];
export const TITLE_MAX_CHARS = 120;
const REPO_MAX_CHARS = 200;
const SESSION_KEYS = ["session_id", "parent_session_id", "title", "launched_by", "runtime", "role_ids", "state", "evidence", "started_at", "last_event_at", "activity_label", "last_tool_outcome", "coverage", "events", "artifact_refs", "attention", "attention_since", "tool", "segments", "model", "agent_type", "usage", "cost_usd", "subagents"];
const OPTIONAL_SESSION_KEYS = ["repo", "detail", "plan", "request_costs"];
const SUBAGENT_KEYS = ["session_id", "agent_type", "model", "state", "attention", "started_at", "last_event_at", "usage", "cost_usd"];
const USAGE_KEYS = ["input", "output", "cache_read", "cache_write"];
const COVERAGE = ["connected", "unavailable", "disabled"];
const fail = (): never => { throw new Error("office_schema_mismatch"); };
const count = (v: unknown) => Number.isInteger(v) && (v as number) >= 0;
const nullableText = (v: unknown) => v === null || (typeof v === "string" && v.length > 0 && v.length <= 64);
const DETAIL_MAX_CHARS = 160;
const detailText = (v: unknown) => v === undefined || v === null || (typeof v === "string" && v.length > 0 && [...v].length <= DETAIL_MAX_CHARS && !/[\n\r]/.test(v));
const plan = (v: unknown) => v === undefined || v === null || (object(v) && keys(v, ["title", "note", "steps", "updated_at", "closed"]) && detailText(v.title) && detailText(v.note)
  && nullableDate(v.updated_at) && typeof v.closed === "boolean" && Array.isArray(v.steps)
  && v.steps.every(step => object(step) && keys(step, ["text", "status"]) && typeof step.text === "string" && step.text.length > 0 && detailText(step.text) && member(step.status, planStatuses)));
const usage = (v: unknown) => v === null || (object(v) && keys(v, USAGE_KEYS) && USAGE_KEYS.every(key => count(v[key])));
const cost = (v: unknown) => v === null || (typeof v === "number" && Number.isFinite(v) && v >= 0);

export function parseOfficeSnapshot(raw: unknown): OfficeSnapshot {
  if (!object(raw) || raw.schema_version !== 5 || !keys(raw, SNAPSHOT_KEYS)) fail();
  const snapshot = raw as Record<string, unknown>;
  if (!member(snapshot.source_status, ["connected", "partial"]) || !member(snapshot.source, ["local_transcripts", "demo"]) || !date(snapshot.observed_at) || !Number.isInteger(snapshot.poll_interval_ms) || (snapshot.poll_interval_ms as number) < 1000 || !Number.isInteger(snapshot.stale_after_seconds) || (snapshot.stale_after_seconds as number) < 10 || !strings(snapshot.warnings) || !Array.isArray(snapshot.sessions)) fail();
  const coverage = snapshot.source_coverage;
  if (!object(coverage) || !keys(coverage, ["codex", "claude"]) || !member(coverage.codex, COVERAGE) || !member(coverage.claude, COVERAGE)) fail();
  const ids = new Set<string>();
  for (const session of snapshot.sessions as unknown[]) {
    if (!object(session) || !keys(session, [...SESSION_KEYS, ...OPTIONAL_SESSION_KEYS.filter(key => Object.hasOwn(session, key))])) fail();
    const s = session as Record<string, unknown>;
    if (typeof s.session_id !== "string" || !s.session_id || ids.has(s.session_id) || !(s.parent_session_id === null || typeof s.parent_session_id === "string") || !member(s.runtime, ["codex", "claude", "demo"]) || !strings(s.role_ids) || !member(s.state, officeStates) || !member(s.evidence, ["local_transcript", "demo"]) || !nullableDate(s.started_at) || !nullableDate(s.last_event_at) || typeof s.activity_label !== "string" || !member(s.last_tool_outcome, ["ok", "error", null]) || !member(s.coverage, ["observed", "partial"]) || !strings(s.artifact_refs) || !Array.isArray(s.events) || !member(s.attention, attentionZones) || !nullableDate(s.attention_since) || !member(s.tool, [...toolKinds, null]) || !Array.isArray(s.segments)) fail();
    ids.add(s.session_id as string);
    for (const event of s.events as unknown[]) if (!object(event) || !(keys(event, ["id", "at", "kind", "label"]) || keys(event, ["id", "at", "kind", "label", "detail"])) || typeof event.id !== "string" || !date(event.at) || typeof event.kind !== "string" || typeof event.label !== "string" || !detailText(event.detail)) fail();
    if (!detailText(s.detail) || !plan(s.plan)) fail();
    if (s.request_costs !== undefined) {
      const requests = s.request_costs;
      if (!object(requests) || !keys(requests, ["older", "steps"]) || typeof requests.older !== "boolean" || !Array.isArray(requests.steps)
        || requests.steps.some(step => !object(step) || !keys(step, ["at", "model", "kind", "cost_usd"])
          || !date(step.at) || typeof step.model !== "string" || !nullableText(step.model)
          || !member(step.kind, ["request", "update"]) || !cost(step.cost_usd))) fail();
    }
    if (!(s.title === null || (typeof s.title === "string" && s.title.length > 0 && [...s.title].length <= TITLE_MAX_CHARS && !/[\n\r]/.test(s.title)))) fail();
    if (!(s.repo === undefined || s.repo === null || (typeof s.repo === "string" && s.repo.length > 0 && s.repo.length <= REPO_MAX_CHARS && !/[\n\r]/.test(s.repo)))) fail();
    if (!(s.launched_by === null || (typeof s.launched_by === "string" && s.launched_by.length > 0 && s.launched_by !== s.session_id))) fail();
    if (!nullableText(s.model) || !nullableText(s.agent_type) || !usage(s.usage) || !cost(s.cost_usd) || !Array.isArray(s.subagents)) fail();
    for (const child of s.subagents as unknown[]) if (!object(child) || !keys(child, SUBAGENT_KEYS) || typeof child.session_id !== "string" || !nullableText(child.agent_type) || !nullableText(child.model) || !member(child.state, officeStates) || !member(child.attention, attentionZones) || !nullableDate(child.started_at) || !nullableDate(child.last_event_at) || !usage(child.usage) || !cost(child.cost_usd)) fail();
    for (const segment of s.segments as unknown[]) if (!object(segment) || !keys(segment, ["at", "state", "attention", "tool"]) || !date(segment.at) || !member(segment.state, officeStates) || !member(segment.attention, attentionZones) || !member(segment.tool, [...toolKinds, null])) fail();
    if (snapshot.source === "local_transcripts" && (!member(s.runtime, ["codex", "claude"]) || s.evidence !== "local_transcript")) throw new Error("office_source_mismatch");
    if (snapshot.source === "demo" && (s.runtime !== "demo" || s.evidence !== "demo")) throw new Error("office_source_mismatch");
  }
  return raw as unknown as OfficeSnapshot;
}

/** What a session is called on screen: its title, else its skill, else (subagents) its type. Never a person's name. */
export const sessionTitle = (session: Pick<OfficeSession, "parent_session_id" | "title"> & { agent_type?: string | null; skill?: { name: string } }) =>
  session.title ?? session.skill?.name ?? (session.parent_session_id ? session.agent_type ?? "Subagent" : "Untitled session");
export const workerName = (session: Pick<OfficeSession, "session_id"> & { skill?: { name: string } }) => session.skill?.name ?? characterProfile(session.session_id).name;
