import type { AttentionZone, OfficeSegment, OfficeSession, OfficeSnapshot, OfficeState, OfficeSubagent, OfficeUsage, PlanStatus, ToolKind } from "@/lib/office-contract";

// Entirely synthetic. Demo mode never queries client sessions or private files.
export const demoStates = {
  working: { label: "Working", activity: "Building the virtual office", description: "Turning a small room into a space for your AI team.", color: "#16966e", events: ["Read the project structure", "Updated the office scene", "Adjusting materials and lighting"], icon: "activity" },
  waiting: { label: "Waiting for you", activity: "Ready for your direction", description: "The demo worker is waiting for input. This control does not send a reply to a real session.", color: "#bd771b", events: ["Prepared the visual sample", "Paused the current activity", "Waiting for your input"], icon: "pause" },
  idle: { label: "Resting", activity: "A little room to breathe", description: "The simulated turn has ended. Resting does not mean the task or session is complete.", color: "#64748b", events: ["Saved the demo scene", "Ended the simulated turn", "Ready for another turn"], icon: "coffee" },
  unknown: { label: "Status unknown", activity: "The signal went quiet", description: "The last observation is unavailable in this scenario. Silence does not establish success or failure.", color: "#78818d", events: ["Received a simulated event", "Observation source disconnected", "Current activity is unknown"], icon: "signal" },
  completed: { label: "Completed", activity: "Demo task completed", description: "A synthetic completion scenario. A finished tool call alone never establishes this state.", color: "#16966e", events: ["Finished the demo task", "Recorded an explicit completion", "Ready for review"], icon: "check" },
  error: { label: "Failed", activity: "Demo turn failed", description: "A simulated session failure. An individual tool error is shown separately in live mode.", color: "#c75148", events: ["Started the demo turn", "Received an explicit failure", "Review the source session"], icon: "error" },
} as const;

export type DemoState = keyof typeof demoStates;
export type DemoScenario = "single" | "team" | "empty" | "error" | "partial";

export const DEMO_NOW = "2026-11-01T12:00:00Z";
const stateZone: Record<OfficeState, AttentionZone> = { waiting: "needs_you", error: "needs_you", working: "working", idle: "review", completed: "review", unknown: "done" };
const minutes = (n: number) => new Date(Date.parse(DEMO_NOW) - n * 60000).toISOString().replace(".000Z", "Z");

// A day of change points: [minutes before now, state, attention, tool].
type Step = [number, OfficeState, AttentionZone, ToolKind | null];
type DemoPlan = [string, PlanStatus][];
interface DemoPerson { title: string | null; state: OfficeState; attention: AttentionZone; tool: ToolKind | null; since: number; runtime_skill: string | null; label: string; parent?: number; launchedBy?: number; steps: Step[]; detail?: string; plan?: DemoPlan; feed?: [string, string, string][] }
const TEAM: DemoPerson[] = [
  { title: "Plan the weekly review", state: "waiting", attention: "needs_you", tool: null, since: 14, runtime_skill: "weekly-review", label: "Waiting for your input", detail: "Which week should the review cover?", plan: [["Collect daily logs", "done"], ["Score training and sleep", "done"], ["Ask which week to review", "doing"], ["Write the weekly report", "pending"]], steps: [[540, "working", "working", "read"], [500, "idle", "review", null], [420, "working", "working", "edit"], [14, "waiting", "needs_you", null]] },
  { title: "Migrate the finance schema", state: "working", attention: "needs_you", tool: null, since: 6, runtime_skill: null, label: "Tool pending: approval or long run", detail: "alembic upgrade head", plan: [["Back up the finance tables", "done"], ["Write the migration", "done"], ["Run the migration", "doing"], ["Check row counts", "pending"]], steps: [[200, "working", "working", "think"], [60, "working", "working", "command"], [6, "working", "needs_you", "command"]] },
  { title: "Verify the board page on mobile", state: "working", attention: "working", tool: "edit", since: 3, runtime_skill: "verify-web", label: "Editing project files", detail: "board/board.css", plan: [["Reproduce the overflow at 320px", "done"], ["Find the wide element", "done"], ["Wrap the needs grid", "doing"], ["Re-drive at 320px and dark", "pending"], ["Write the evidence note", "pending"]], feed: [["read", "Reading project files", "verify-web/features/board.md"], ["command", "Running a command", "node drive.mjs --width 320"], ["edit", "Editing project files", "board/board.css"]], steps: [[380, "working", "working", "read"], [300, "idle", "review", null], [270, "idle", "done", null], [90, "working", "working", "think"], [3, "working", "working", "edit"]] },
  { title: "Research session title sources", state: "working", attention: "working", tool: "read", since: 2, runtime_skill: null, label: "Reading project files", detail: "office/monitor.py", steps: [[45, "working", "working", "think"], [2, "working", "working", "read"]] },
  { title: "Bump submodules for the release", state: "working", attention: "working", tool: "command", since: 1, runtime_skill: "repo-orchestrator", label: "Running a command", detail: "git submodule update --remote data", plan: [["Check each submodule is clean", "done"], ["Run make test", "done"], ["Bump the pointers", "doing"], ["Commit the parent", "pending"], ["Tag the release", "dropped"]], steps: [[150, "working", "working", "edit"], [20, "working", "working", "agent"], [1, "working", "working", "command"]] },
  { title: null, state: "working", attention: "working", tool: "web", since: 4, runtime_skill: null, label: "Searching the web", detail: "codex session_index thread_name", parent: 4, steps: [[18, "working", "working", "think"], [4, "working", "working", "web"]] },
  { title: "Draft the Xiaohongshu post", state: "idle", attention: "review", tool: null, since: 9, runtime_skill: "social-post", label: "Turn ended", plan: [["Draft the caption", "done"], ["Generate four images", "done"], ["Check text in images", "done"]], steps: [[260, "working", "working", "edit"], [120, "working", "working", "command"], [9, "idle", "review", null]] },
  { title: "Fix flaky office radar test", state: "idle", attention: "review", tool: null, since: 22, runtime_skill: null, label: "Turn ended", steps: [[70, "working", "working", "read"], [22, "idle", "review", null]] },
  { title: "Rebalance the ETF watchlist", state: "idle", attention: "done", tool: null, since: 95, runtime_skill: "wealth-manager", label: "Turn ended", plan: [["Pull current prices", "done"], ["Compare fees", "done"], ["Propose new weights", "pending"]], steps: [[480, "working", "working", "web"], [400, "working", "working", "edit"], [125, "idle", "review", null], [95, "idle", "done", null]] },
  { title: "Scripted Codex run", state: "unknown", attention: "done", tool: null, since: 240, runtime_skill: null, label: "No recent observation", launchedBy: 6, steps: [[600, "working", "working", "command"], [240, "unknown", "done", null]] },
];

// Synthetic token counts: deterministic per index, roughly the shape of a cached agent turn.
const demoUsage = (n: number): OfficeUsage => ({ input: 40 + n * 7, output: 4000 + n * 1300, cache_read: 600000 + n * 90000, cache_write: 30000 + n * 4000 });
const demoCost = (u: OfficeUsage) => Math.round((u.input * 4 + u.output * 20 + u.cache_read * 0.2 + u.cache_write * 5) / 1e2) / 1e4;

function session(index: number, person: DemoPerson, coverage: "observed" | "partial"): OfficeSession {
  const id = `demo-session-${String(index + 1).padStart(2, "0")}`;
  const segments: OfficeSegment[] = person.steps.map(([ago, state, attention, tool]) => ({ at: minutes(ago), state, attention, tool }));
  const meta = demoStates[person.state];
  const cost = person.parent !== undefined ? demoCost(demoUsage(index)) / 40 : demoCost(demoUsage(index));
  return {
    session_id: person.parent !== undefined ? `demo-session-${String(person.parent + 1).padStart(2, "0")}:sub` : id,
    parent_session_id: person.parent !== undefined ? `demo-session-${String(person.parent + 1).padStart(2, "0")}` : null, title: person.title,
    launched_by: person.launchedBy !== undefined ? `demo-session-${String(person.launchedBy + 1).padStart(2, "0")}` : null,
    runtime: "demo", role_ids: person.runtime_skill ? [person.runtime_skill] : [], state: person.state, evidence: "demo",
    started_at: segments[0]?.at ?? DEMO_NOW, last_event_at: person.state === "unknown" ? minutes(person.since) : minutes(Math.min(person.since, 1)),
    activity_label: person.label, last_tool_outcome: null, coverage,
    events: person.feed ? person.feed.map(([kind, label, detail], n) => ({ id: `demo-${index}-${n}`, at: minutes(person.since + person.feed!.length - n), kind, label, detail }))
      : meta.events.map((label, n) => ({ id: `demo-${index}-${n}`, at: minutes(person.since + 2 - n), kind: person.state, label })), artifact_refs: [],
    attention: person.attention, attention_since: minutes(person.since), tool: person.tool, segments,
    model: person.parent !== undefined ? "claude-haiku-5-5" : "claude-opus-5-5", agent_type: person.parent !== undefined ? "web-fetch" : null,
    usage: demoUsage(index), cost_usd: cost, subagents: [],
    request_costs: { older: false, steps: [0.14, 0.31, 0.12, 0.43].map((share, step) => ({
      at: minutes(person.since + 8 - step * 2), model: "claude-opus-5-5", kind: "request",
      cost_usd: Number((cost * share).toFixed(6)),
    })) },
    detail: person.detail ?? null,
    plan: person.plan ? { title: null, note: null, steps: person.plan.map(([text, status]) => ({ text, status })), updated_at: minutes(person.since), closed: false } : null,
  };
}

const subagentOf = (s: OfficeSession): OfficeSubagent => ({ session_id: s.session_id, agent_type: s.agent_type, model: s.model, state: s.state,
  attention: s.attention, started_at: s.started_at, last_event_at: s.last_event_at, usage: s.usage, cost_usd: s.cost_usd });
// A delegate that already finished: listed in its parent's tree, absent from the room.
const FINISHED: OfficeSubagent = { session_id: "demo-session-05:explore", agent_type: "Explore", model: "claude-haiku-5-5", state: "idle", attention: "done",
  started_at: minutes(40), last_event_at: minutes(32), usage: { input: 12, output: 2600, cache_read: 180000, cache_write: 22000 }, cost_usd: 0.0068 };

export function demoSnapshot(scenario: DemoScenario, state: OfficeState): OfficeSnapshot {
  const coverage = scenario === "partial" ? "partial" : "observed";
  const people: DemoPerson[] = scenario === "team" ? TEAM : scenario === "empty" ? [] : [{
    title: "Build the virtual office", state, attention: stateZone[state], tool: state === "working" ? "edit" : null, since: 5, runtime_skill: "engineering", label: demoStates[state].activity,
    steps: [[120, "working", "working", "read"], [5, state, stateZone[state], state === "working" ? "edit" : null]],
  }];
  return {
    schema_version: 5, source_status: scenario === "partial" ? "partial" : "connected", source: "demo", source_coverage: { codex: "connected", claude: "connected" },
    observed_at: DEMO_NOW, poll_interval_ms: 3000, stale_after_seconds: 180, warnings: scenario === "partial" ? ["history_partial"] : [],
    sessions: withTrees(people.map((person, index) => session(index, person, coverage)), scenario),
  };
}

function withTrees(sessions: OfficeSession[], scenario: DemoScenario): OfficeSession[] {
  return sessions.map(s => {
    const children = sessions.filter(c => c.parent_session_id === s.session_id).map(subagentOf);
    if (scenario === "team" && s.session_id === "demo-session-05") children.unshift(FINISHED);
    return children.length ? { ...s, subagents: children } : s;
  });
}
