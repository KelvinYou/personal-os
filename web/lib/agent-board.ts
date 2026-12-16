// Agent board view model: the 3D office radar's attention zones as three columns.
// "Ready for review" is only a timer (review_window_seconds), not a record that the owner looked,
// so the board folds it into Done and marks those cards `fresh`. Zones still come from Python / ownedZone.
import { sessionTitle, type OfficePlan, type OfficeSegment, type PlanStep, type ToolKind } from "./office-contract";
import { stationFor, stations, toolLabels, type RadarWorker } from "./office-radar";

/** `runs`: `codex exec` runs this session started; they ride in its card like subagents. */
export interface BoardCard { worker: RadarWorker; children: RadarWorker[]; runs: RadarWorker[]; fresh: boolean }
export interface WorkingLane { tool: ToolKind; label: string; cards: BoardCard[] }
export interface Board {
  needs_you: BoardCard[];
  working: WorkingLane[];
  done: BoardCard[];
  total: number;
}

/** One filter chip: a repo and how many top-level cards it has on today's board. */
export interface RepoCount { repo: string; count: number }
export const NO_REPO = "Other";
export const repoOf = (worker: Pick<RadarWorker, "repo">) => worker.repo || NO_REPO;

/** Repos on today's board, busiest first; a card counts once whatever its subagents and runs. */
export function boardRepos(board: Board): RepoCount[] {
  const counts = new Map<string, number>();
  for (const card of [...board.needs_you, ...board.working.flatMap(lane => lane.cards), ...board.done]) counts.set(repoOf(card.worker), (counts.get(repoOf(card.worker)) ?? 0) + 1);
  return [...counts].map(([repo, count]) => ({ repo, count })).sort((a, b) => b.count - a.count || a.repo.localeCompare(b.repo));
}

/** Keep one repo's sessions; null keeps all. Subagents and runs share their parent's folder, so they follow it. */
export const filterRepo = <T extends Pick<RadarWorker, "repo">>(workers: T[], repo: string | null) => repo ? workers.filter(worker => repoOf(worker) === repo) : workers;

/**
 * Subagents ride inside their parent's card; an orphan (parent not observed) gets its own card.
 * The monitor keeps `history_days` of sessions; Done keeps only those last active at or after
 * `since` (local midnight on the page), so the column and the spend total mean "today".
 */
export function buildBoard(workers: RadarWorker[], since = 0): Board {
  const ids = new Set(workers.map(worker => worker.session_id));
  const roots = workers.filter(worker => (!worker.parent_session_id || !ids.has(worker.parent_session_id)) && !(worker.launched_by && ids.has(worker.launched_by)));
  const card = (worker: RadarWorker): BoardCard => ({ worker, children: workers.filter(child => child.parent_session_id === worker.session_id),
    runs: workers.filter(run => run.launched_by === worker.session_id), fresh: worker.attention === "review" });
  const zone = (name: RadarWorker["attention"]) => roots.filter(worker => worker.attention === name).map(card);
  const working = zone("working");
  // Lanes follow the office's station order so the board and the room read the same way.
  const lanes = stations
    .map(station => ({ tool: station.tool, label: toolLabels[station.tool], cards: working.filter(item => stationFor(item.worker.tool) === station.tool) }))
    .filter(lane => lane.cards.length);
  // Done reads newest first: the latest finished turn is the one you remember.
  // Timestamps arrive in mixed ISO forms (Z / +00:00), so compare parsed times, not strings.
  const at = (item: BoardCard) => Date.parse(item.worker.last_event_at ?? "") || 0;
  const done = [...zone("review"), ...zone("done")].filter(item => at(item) >= since).sort((a, b) => at(b) - at(a));
  const needs = zone("needs_you");
  return { needs_you: needs, working: lanes, done, total: needs.length + working.length + done.length };
}

/** "claude-opus-5-5" → "Opus 5.5"; unknown model names pass through unchanged. */
export function modelLabel(model: string | null): string | null {
  if (!model) return null;
  const match = /^claude-([a-z]+)-(\d+)-(\d+)/.exec(model);
  return match ? `${match[1][0].toUpperCase()}${match[1].slice(1)} ${match[2]}.${match[3]}` : model;
}

export const costLabel = (usd: number | null) => usd == null ? null : usd < 0.01 ? "<$0.01" : `$${usd.toFixed(2)}`;

export interface Spend { total: number; subagents: number; runs: number; complete: boolean }
/**
 * Estimated list-price spend of one session including its subagents (each subagent is its own
 * transcript, so the parent's cost_usd never includes them). `complete` is false when any part
 * used tokens on a model without a configured price.
 */
export function sessionSpend(worker: Pick<RadarWorker, "cost_usd" | "usage" | "subagents">): Spend {
  const parts = [worker, ...worker.subagents];
  const subagents = worker.subagents.reduce((sum, sub) => sum + (sub.cost_usd ?? 0), 0);
  return { total: (worker.cost_usd ?? 0) + subagents, subagents, runs: 0, complete: parts.every(part => part.cost_usd != null || part.usage == null) };
}

/** A card's spend: the session, its subagents and the Codex runs it started. */
export function cardSpend(item: Pick<BoardCard, "worker" | "runs">): Spend {
  const own = sessionSpend(item.worker);
  const runs = item.runs.map(run => sessionSpend(run));
  const extra = runs.reduce((sum, s) => sum + s.total, 0);
  return { total: own.total + extra, subagents: own.subagents, runs: extra, complete: own.complete && runs.every(s => s.complete) };
}

export function boardSpend(board: Board): Spend {
  const cards = [...board.needs_you, ...board.working.flatMap(lane => lane.cards), ...board.done];
  const spends = cards.map(cardSpend);
  const sum = (key: "total" | "subagents" | "runs") => spends.reduce((acc, s) => acc + s[key], 0);
  return { total: sum("total"), subagents: sum("subagents"), runs: sum("runs"), complete: spends.every(s => s.complete) };
}

/** 1234 → "1.2k", 3_400_000 → "3.4M". */
export const tokenLabel = (n: number) => n < 1000 ? String(n) : n < 1e6 ? `${(n / 1e3).toFixed(n < 1e4 ? 1 : 0)}k` : `${(n / 1e6).toFixed(1)}M`;

/** Wall-clock span between two ISO times: "45s", "12m", "2h 5m". Null when either is missing. */
export function spanLabel(from: string | null, to: string | null): string | null {
  const start = Date.parse(from ?? ""), end = Date.parse(to ?? "");
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return null;
  const seconds = Math.round((end - start) / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.round(seconds / 60);
  return minutes < 60 ? `${minutes}m` : `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

// ---- Day timeline: one bar per session, coloured by what it was doing over time ----
export type BarKind = "working" | "waiting" | "idle";
export interface BarPiece { from: number; to: number; kind: BarKind }
/** `flow`: the same span coloured by activity (see sessionFlow), for the timeline's "Activity" view. */
export interface TimelineBar { id: string; title: string; lane: number; from: number; to: number; pieces: BarPiece[]; flow: FlowPiece[]; live: boolean }
export interface Timeline { start: number; end: number; lanes: number; bars: TimelineBar[]; ticks: number[] }

const HOUR = 3_600_000;
const kindOf = (attention: RadarWorker["attention"]): BarKind => attention === "working" ? "working" : attention === "needs_you" ? "waiting" : "idle";

/**
 * Bars run from a session's start (clipped to `since`) to its last event, or to `now` while it is live.
 * Bars are packed greedily into lanes so overlapping sessions stack and sequential ones share a row;
 * sessions sharing a title (e.g. many scripted runs) share one lane of their own, overlaps allowed.
 * Positions are fractions of [start, end]; the window opens on the hour before the earliest bar.
 */
export function buildTimeline(cards: BoardCard[], since: number, now: number, title: (worker: RadarWorker) => string): Timeline {
  const spans = cards.flatMap(({ worker }) => {
    const live = worker.attention === "working" || worker.attention === "needs_you";
    const from = Math.max(since, Date.parse(worker.started_at ?? worker.last_event_at ?? ""));
    const to = live ? now : Date.parse(worker.last_event_at ?? "");
    return Number.isFinite(from) && Number.isFinite(to) && to >= from ? [{ worker, from, to, live }] : [];
  }).sort((a, b) => a.from - b.from);
  const start = spans.length ? Math.floor(Math.min(...spans.map(s => s.from)) / HOUR) * HOUR : Math.floor(now / HOUR) * HOUR;
  const end = Math.max(now, start + HOUR);
  const at = (t: number) => (t - start) / (end - start);
  const laneEnds: number[] = [];
  const counts = new Map<string, number>();
  for (const { worker } of spans) counts.set(title(worker), (counts.get(title(worker)) ?? 0) + 1);
  const shared = new Map<string, number>();
  const bars = spans.map(({ worker, from, to, live }) => {
    const name = title(worker);
    let lane: number;
    if ((counts.get(name) ?? 0) > 1) {
      lane = shared.get(name) ?? -1;
      if (lane < 0) { lane = laneEnds.length; laneEnds.push(Infinity); shared.set(name, lane); }
    } else {
      // A short gap keeps neighbouring bars visually apart in one lane.
      const gap = (end - start) * 0.004;
      lane = laneEnds.findIndex(laneEnd => laneEnd + gap <= from);
      if (lane < 0) { lane = laneEnds.length; laneEnds.push(to); } else laneEnds[lane] = to;
    }
    const points = worker.segments.map(segment => ({ t: Math.max(from, Date.parse(segment.at)), kind: kindOf(segment.attention) })).filter(point => point.t <= to);
    if (!points.length || points[0].t > from) points.unshift({ t: from, kind: points[0]?.kind ?? kindOf(worker.attention) });
    const pieces = points.map((point, i) => ({ from: at(point.t), to: at(i + 1 < points.length ? points[i + 1].t : to), kind: point.kind }))
      .filter(piece => piece.to > piece.from || points.length === 1);
    const flow = flowPieces(worker.segments, from, to).map(piece => ({ ...piece, from: at(piece.from), to: at(piece.to) }));
    return { id: worker.session_id, title: name, lane, from: at(from), to: at(to), pieces, flow, live };
  });
  const span = end - start, step = span <= 6 * HOUR ? HOUR : span <= 12 * HOUR ? 2 * HOUR : 3 * HOUR;
  const ticks: number[] = [];
  for (let t = Math.ceil(start / step) * step; t <= end; t += step) ticks.push(t);
  return { start, end, lanes: laneEnds.length, bars, ticks };
}

// ---- Finished list: runs with the same title collapse into one row ----
export type DoneEntry = { kind: "one"; item: BoardCard } | { kind: "group"; title: string; items: BoardCard[] };
export function groupDone(done: BoardCard[], title: (worker: RadarWorker) => string): DoneEntry[] {
  const byTitle = new Map<string, BoardCard[]>();
  for (const item of done) byTitle.set(title(item.worker), [...(byTitle.get(title(item.worker)) ?? []), item]);
  const seen = new Set<string>();
  return done.flatMap((item): DoneEntry[] => {
    const name = title(item.worker), same = byTitle.get(name)!;
    if (same.length < 2) return [{ kind: "one", item }];
    if (seen.has(name)) return [];
    seen.add(name);
    return [{ kind: "group", title: name, items: same }];
  });
}

/** Board names: a scripted Codex run is named after the session that started it, so its runs group under that session. */
export function boardTitles(workers: RadarWorker[]): (worker: RadarWorker) => string {
  const byId = new Map(workers.map(worker => [worker.session_id, worker]));
  return worker => {
    const caller = worker.launched_by ? byId.get(worker.launched_by) : undefined;
    return caller ? `Codex run for “${sessionTitle(caller)}”` : sessionTitle(worker);
  };
}

// ---- Plan progress: the agent's own task list is the only honest denominator ----
export interface PlanProgress { done: number; total: number; dropped: number; percent: number; current: PlanStep | null; next: PlanStep | null; index: number; finished: boolean }

/**
 * Done over total, dropped steps left out of both. `current` is the first step in progress, else the
 * first pending one; `index` is its 1-based position among the counted steps. A closed list counts as
 * finished even when the agent never ticked the last items.
 */
export function planProgress(plan: OfficePlan | null | undefined): PlanProgress | null {
  if (!plan || !plan.steps.length) return null;
  const counted = plan.steps.filter(step => step.status !== "dropped");
  const done = counted.filter(step => step.status === "done").length;
  const doing = counted.findIndex(step => step.status === "doing");
  const pending = counted.findIndex(step => step.status === "pending");
  const at = doing >= 0 ? doing : pending;
  const finished = plan.closed || (counted.length > 0 && done === counted.length);
  const after = at >= 0 ? counted.slice(at + 1).find(step => step.status === "pending") ?? null : null;
  return { done, total: counted.length, dropped: plan.steps.length - counted.length, percent: counted.length ? Math.round((done / counted.length) * 100) : 0,
    current: finished || at < 0 ? null : counted[at], next: finished ? null : after, index: at >= 0 ? at + 1 : counted.length, finished };
}

/** Plan totals across cards that have a plan: "12 of 20 steps across 3 agents". */
export function boardProgress(cards: BoardCard[]): { done: number; total: number; agents: number } {
  const all = cards.map(card => planProgress(card.worker.plan)).filter((p): p is PlanProgress => !!p);
  return { done: all.reduce((sum, p) => sum + p.done, 0), total: all.reduce((sum, p) => sum + p.total, 0), agents: all.length };
}

// ---- Flow: what kind of work filled a session's time ----
// Seven tool kinds fold into four working groups so a legend stays readable at a glance:
// web lookups count as reading; terminal, subagents and other tools count as running tools.
export type FlowKind = "think" | "read" | "edit" | "run" | "waiting" | "idle";
export const flowKinds: FlowKind[] = ["think", "read", "edit", "run", "waiting", "idle"];
export const flowLabels: Record<FlowKind, string> = { think: "Thinking", read: "Reading", edit: "Editing", run: "Running tools", waiting: "Waiting on you", idle: "Idle" };
export const flowGroup: Record<ToolKind, FlowKind> = { think: "think", read: "read", web: "read", edit: "edit", command: "run", agent: "run", other: "run" };
export interface FlowPiece { kind: FlowKind; from: number; to: number }

const flowKind = (segment: OfficeSegment): FlowKind => segment.attention === "needs_you" ? "waiting" : segment.attention === "working" ? flowGroup[segment.tool ?? "think"] : "idle";

/** Change points as [from, to] pieces in epoch ms, clipped to the window; neighbours of one kind merge. */
export function flowPieces(segments: OfficeSegment[], from: number, to: number): FlowPiece[] {
  const out: FlowPiece[] = [];
  segments.forEach((segment, i) => {
    const start = Math.max(from, Date.parse(segment.at));
    const end = Math.min(to, i + 1 < segments.length ? Date.parse(segments[i + 1].at) : to);
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return;
    const kind = flowKind(segment);
    const last = out[out.length - 1];
    if (last && last.kind === kind && last.to >= start) last.to = end; else out.push({ kind, from: start, to: end });
  });
  return out;
}

export interface SessionFlow { pieces: FlowPiece[]; totals: { kind: FlowKind; ms: number }[]; span: number }
/** A session's whole life as fractions of its span, plus time per kind, largest first. Live sessions run to `now`. */
export function sessionFlow(worker: Pick<RadarWorker, "segments" | "started_at" | "last_event_at" | "attention">, now: number): SessionFlow | null {
  const live = worker.attention === "working" || worker.attention === "needs_you";
  const from = Date.parse(worker.started_at ?? worker.segments[0]?.at ?? "");
  const to = live ? now : Date.parse(worker.last_event_at ?? "");
  if (!Number.isFinite(from) || !Number.isFinite(to) || to <= from) return null;
  const raw = flowPieces(worker.segments, from, to);
  if (!raw.length) return null;
  const span = to - from;
  const totals = new Map<FlowKind, number>();
  for (const piece of raw) totals.set(piece.kind, (totals.get(piece.kind) ?? 0) + piece.to - piece.from);
  return { pieces: raw.map(piece => ({ kind: piece.kind, from: (piece.from - from) / span, to: (piece.to - from) / span })),
    totals: [...totals].map(([kind, ms]) => ({ kind, ms })).sort((a, b) => b.ms - a.ms), span };
}

/** 95_000 → "2m", 4_000 → "4s", 7_500_000 → "2h 5m". */
export function durationLabel(ms: number): string {
  const seconds = Math.round(ms / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.round(seconds / 60);
  return minutes < 60 ? `${minutes}m` : `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}
