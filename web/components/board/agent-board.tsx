"use client";

import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/choice";
import { DashboardHeader, DashboardPage } from "@/components/shared/dashboard-page";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { BotAlert } from "@/components/board/bot-alert";
import { Select } from "@/components/shared/select";
import { Button } from "@/components/ui/button";
import { useOffice } from "@/components/office/use-office";
import { DEMO_NOW, demoSnapshot } from "@/components/office/demo-state";
import {
  boardRepos, boardSpend, boardTitles, buildBoard, buildTimeline, cardSpend, costLabel, durationLabel,
  filterRepo, flowKinds, flowLabels, modelLabel, planProgress, repoOf, sessionFlow, sessionSpend, tokenLabel,
  type BoardCard, type Spend, type Timeline,
} from "@/lib/agent-board";
import { sessionTitle, type OfficePlan, type OfficeRequestCost } from "@/lib/office-contract";
import type { ExecutionSnapshot } from "@/lib/office-execution-contract";
import { parseJudgements, type JudgementSnapshot, type SessionJudgement } from "@/lib/office-judge";
import { projectRadar, toolLabels, waitedFor, zoneLabels, type RadarWorker } from "@/lib/office-radar";
import type { OfficeSkill } from "@/lib/office-room";

const runtimeLabel: Record<RadarWorker["runtime"], string> = { claude: "Claude Code", codex: "Codex", demo: "Demo" };
const time = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

/** Office-owned runs (the direct-task composer) appear on the board beside observed sessions. */
function useExecution(enabled: boolean, interval: number) {
  const [snapshot, setSnapshot] = useState<ExecutionSnapshot | null>(null);
  const [connected, setConnected] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let disposed = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    async function refresh() {
      if (!document.hidden) {
        try {
          const response = await fetch("/api/office/execution", { cache: "no-store", signal: AbortSignal.timeout(8000) });
          if (!response.ok) throw new Error();
          const value = await response.json() as ExecutionSnapshot;
          if (!disposed) { setSnapshot(value); setConnected(true); }
        } catch { if (!disposed) setConnected(false); }
      }
      if (!disposed) timer = setTimeout(refresh, interval);
    }
    void refresh();
    return () => { disposed = true; clearTimeout(timer); };
  }, [enabled, interval]);
  return { snapshot, connected };
}

/** Scores refresh slowly: a judge run takes about 10 s per session. */
function useJudgements(enabled: boolean) {
  const [value, setValue] = useState<JudgementSnapshot | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let disposed = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let pending = 0;
    async function refresh() {
      try {
        const response = await fetch("/api/office/judgements", { cache: "no-store", signal: AbortSignal.timeout(20000) });
        if (response.ok) { const parsed = parseJudgements(await response.json()); pending = parsed.pending; if (!disposed) setValue(parsed); }
      } catch { /* keep the last scores */ }
      if (!disposed) timer = setTimeout(refresh, pending ? 20000 : 60000);
    }
    void refresh();
    return () => { disposed = true; clearTimeout(timer); };
  }, [enabled]);
  return value;
}

const DEMO_JUDGEMENTS: JudgementSnapshot = { enabled: true, pending: 0, sessions: {
  "demo-session-07": { value: 8, value_reason: "Post drafted, images generated and checked; ready to publish.", outcome: "A finished carousel and caption in the post folder.", savings: ["Batch the image prompts into one Codex run instead of one per image: about 40% less time.", "Context grew past 2M cache reads; start a fresh session for publishing: about 30% fewer tokens."], judge_cost_usd: 0.0021, last_event_at: "", judged_at: DEMO_NOW, model: "claude-haiku-5-5" },
  "demo-session-08": { value: 6, value_reason: "Flaky test fixed, but the root cause was guessed twice before the timing issue was found.", outcome: "A deterministic clock in the radar test.", savings: ["Run the test in a loop first to reproduce before editing: about 20 minutes saved."], judge_cost_usd: 0.0014, last_event_at: "", judged_at: DEMO_NOW, model: "claude-haiku-5-5" },
  "demo-session-09": { value: 3, value_reason: "Research went in circles and ended without a decision.", outcome: "Notes only; the watchlist is unchanged.", savings: ["State the decision to make in the first prompt: about 50% fewer tokens.", "Use a search subagent on a cheaper model for fee lookups."], judge_cost_usd: 0.0018, last_event_at: "", judged_at: DEMO_NOW, model: "claude-haiku-5-5" },
} };

const spendLabel = (spend: Spend) => spend.total > 0 || spend.complete ? `${costLabel(spend.total)}${spend.complete ? "" : "+"}` : null;

function Delegates({ item }: { item: BoardCard }) {
  const finished = item.worker.subagents.filter(sub => !item.children.some(child => child.session_id === sub.session_id));
  const runs = item.runs.map(sessionSpend);
  const runCost = runs.reduce((sum, run) => sum + run.total, 0);
  const runLabels = [
    item.runs.some(run => run.attention === "working") ? "Running" : null,
    runCost > 0 ? `${costLabel(runCost)}${runs.every(run => run.complete) ? "" : "+"}` : null,
  ].filter(Boolean);
  if (!item.children.length && !finished.length && !item.runs.length) return null;
  return (
    <section aria-label="Delegated work">
      <h4>Delegated work</h4>
      <ul className="board-delegates">
        {item.children.map(child => {
          const status = child.attention === "working" && child.tool ? toolLabels[child.tool] : zoneLabels[child.attention];
          const meta = [status, modelLabel(child.model), costLabel(child.cost_usd), child.detail].filter(Boolean);
          return (
            <li key={child.session_id}>
              <span>{sessionTitle(child)}</span>
              <span className="board-delegate-state">{meta.join(" · ")}</span>
            </li>
          );
        })}
        {finished.map(sub => (
          <li key={sub.session_id} data-finished>
            <span>{sub.agent_type ?? "Subagent"}</span>
            <span className="board-delegate-state">{[modelLabel(sub.model), costLabel(sub.cost_usd) ?? (sub.usage ? "Unpriced" : null)].filter(Boolean).join(" · ") || "Finished"}</span>
          </li>
        ))}
        {item.runs.length > 0 && (
          <li data-finished>
            <span>{item.runs.length === 1 ? "1 Codex run" : `${item.runs.length} Codex runs`}</span>
            <span className="board-delegate-state num">{runLabels.join(" · ") || "Finished"}</span>
          </li>
        )}
      </ul>
    </section>
  );
}

type Names = { title: (worker: RadarWorker) => string; byId: Map<string, RadarWorker>; judgements: JudgementSnapshot | null; showRepo: boolean };
const NamesContext = createContext<Names>({ title: sessionTitle, byId: new Map(), judgements: null, showRepo: false });
const NowContext = createContext<number>(0);

const band = (value: number) => value >= 8 ? "high" : value >= 5 ? "mid" : "low";

function Verdict({ judgement }: { judgement: SessionJudgement }) {
  return (
    <section className="board-verdict" data-band={band(judgement.value)} aria-label="AI review">
      <div className="board-verdict-body">
        <h4>AI review</h4>
        <p>{judgement.value_reason}</p>
        {judgement.outcome && <p className="board-verdict-outcome">{judgement.outcome}</p>}
        {judgement.savings.length > 0 && (
          <>
            <h4>Could have been cheaper or faster</h4>
            <ul>{judgement.savings.map(tip => <li key={tip}>{tip}</li>)}</ul>
          </>
        )}
        <p className="board-verdict-by">Scored by {modelLabel(judgement.model)}{judgement.judge_cost_usd != null ? ` for ${costLabel(judgement.judge_cost_usd)}` : ""}</p>
      </div>
    </section>
  );
}

function ValueScore({ id }: { id: string }) {
  const { judgements } = useContext(NamesContext);
  if (!judgements?.enabled) return null;
  const judgement = judgements.sessions[id];
  if (!judgement) return null;
  return <span className="board-score num" data-band={band(judgement.value)}>{judgement.value}/10 value</span>;
}

const statusMark = { done: "✓", doing: "▸", pending: "○", dropped: "–" } as const;
const statusWords = { done: "done", doing: "in progress", pending: "to do", dropped: "dropped" } as const;

/** The whole plan as a checklist, in the agent's order. */
function PlanList({ plan }: { plan: OfficePlan }) {
  return (
    <section className="board-plan-list" aria-label="Plan">
      <h4>{plan.title || "Plan"}</h4>
      {plan.note && <p className="board-plan-note">{plan.note}</p>}
      <ol>{plan.steps.map((step, i) => (
        <li key={i} data-status={step.status}><span className="board-plan-mark" aria-hidden="true">{statusMark[step.status]}</span><span>{step.text}</span><span className="sr-only"> ({statusWords[step.status]})</span></li>
      ))}</ol>
    </section>
  );
}

function ActivityTotals({ worker, now }: { worker: RadarWorker; now: number }) {
  const flow = sessionFlow(worker, now);
  if (!flow) return null;
  return (
    <ul className="board-legend board-activity-totals" aria-label="Time by activity">
      {flow.totals.map(total => (
        <li key={total.kind} data-flow={total.kind}>{flowLabels[total.kind]} <strong className="num">{durationLabel(total.ms)}</strong></li>
      ))}
    </ul>
  );
}

type RequestStep = OfficeRequestCost & { source?: string };

function requestSteps(item: BoardCard) {
  const own: RequestStep[] = item.worker.request_costs?.steps ?? [];
  const delegated = [...item.children, ...item.runs].flatMap(worker =>
    (worker.request_costs?.steps ?? []).map(step => ({ ...step, source: sessionTitle(worker) })));
  return [...own, ...delegated].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
}

const recordedCost = (steps: RequestStep[]) => steps.reduce((total, step) => total + (step.cost_usd ?? 0), 0);
const requestMoney = (value: number) => `$${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 6 })}`;
const requestKind = (step: RequestStep) => step.kind === "request" ? "Model request" : "Usage update";
const requestTime = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });

function RequestLedger({ steps, older }: { steps: RequestStep[]; older: boolean }) {
  return (
    <section className="board-request-ledger" aria-label="Cost by step">
      <h3>Cost by step</h3>
      {steps.length ? <>
        <p>{older ? "Older records were omitted. " : ""}Model usage estimates in USD. A usage update can cover multiple requests.</p>
        <ol>
          {steps.map((step, index) => (
            <li key={`${step.at}-${index}`}>
              <time className="num" dateTime={step.at}>{requestTime.format(Date.parse(step.at))}</time>
              <span>{index + 1}. {requestKind(step)} <small>{[modelLabel(step.model), step.source].filter(Boolean).join(" · ")}</small></span>
              <strong className="num">{step.cost_usd === null ? "Unpriced" : requestMoney(step.cost_usd)}</strong>
            </li>
          ))}
        </ol>
      </> : <p>No step-level usage was recorded for this session.</p>}
    </section>
  );
}

function RequestBar({ steps, max }: { steps: RequestStep[]; max: number }) {
  const priced = steps.flatMap((step, index) => step.cost_usd === null ? [] : [{ ...step, cost_usd: step.cost_usd, index }]);
  if (!priced.length) return <span className="board-cost-unavailable">{steps.length ? "Unpriced" : "No step costs"}</span>;
  const total = recordedCost(priced);
  if (total === 0) return <span className="board-cost-unavailable">Recorded $0.00</span>;
  return (
    <span className="board-request-bar" title={`Recorded cost ${requestMoney(total)}`}>
      {max > 0 && priced.map(step => (
        <span key={step.index} className="board-request-segment" style={{ flexBasis: `${(step.cost_usd / max) * 100}%` }}
          title={`${step.index + 1}. ${requestKind(step)} · ${requestTime.format(Date.parse(step.at))} · ${requestMoney(step.cost_usd)}`}>
          <span>{requestMoney(step.cost_usd)}</span>
        </span>
      ))}
    </span>
  );
}

function Details({ item, onSelect, id, range, costs }: {
  item: BoardCard; onSelect: (id: string) => void; id: string; range: string | null; costs?: RequestStep[];
}) {
  const { worker } = item;
  const names = useContext(NamesContext);
  const caller = worker.launched_by ? names.byId.get(worker.launched_by) : undefined;
  const spend = cardSpend(item);
  const judgement = names.judgements?.sessions[worker.session_id];
  const events = worker.events.filter(event => event.kind !== "tool_done").slice(-12).reverse();
  const now = useContext(NowContext);
  const usage = worker.usage;
  if (costs) {
    const older = [worker, ...item.children, ...item.runs].some(source => source.request_costs?.older);
    return <div id={id} className="board-details"><RequestLedger steps={costs} older={older} /></div>;
  }
  const current = [worker.attention === "needs_you" ? worker.activity_label : null,
    worker.detail && !events.some(event => event.detail === worker.detail) ? worker.detail : null].filter(Boolean);
  return (
    <div id={id} className="board-details">
      <div className="board-detail-column">
        {judgement && <Verdict judgement={judgement} />}
        {worker.plan && worker.plan.steps.length > 0 && <PlanList plan={worker.plan} />}
        {current.length > 0 && <p className="board-current-detail">{current.join(" · ")}</p>}
        <ActivityTotals worker={worker} now={now} />
        <dl className="board-facts">
          {range && <div><dt>Timeline range</dt><dd className="num">{range}</dd></div>}
          <div><dt>Estimated cost</dt><dd className="num">{usage ? `${costLabel(spend.total) ?? "Unpriced"}${spend.complete ? "" : " (some models unpriced)"}` : "No token data"}</dd></div>
          {spend.subagents > 0 && <div><dt>Of which subagents</dt><dd className="num">{costLabel(spend.subagents)}</dd></div>}
          {usage && <div><dt>Tokens</dt><dd className="num">{tokenLabel(usage.input)} in, {tokenLabel(usage.output)} out</dd></div>}
          {usage && <div><dt>Cache</dt><dd className="num">{tokenLabel(usage.cache_read)} read, {tokenLabel(usage.cache_write)} written</dd></div>}
          <div><dt>Model</dt><dd>{modelLabel(worker.model) ?? "Unknown"} on {runtimeLabel[worker.runtime]}</dd></div>
          {worker.badge && <div><dt>Skill</dt><dd>{worker.badge}</dd></div>}
          {caller && <div><dt>Started by</dt><dd><button type="button" className="board-link" onClick={() => onSelect(caller.session_id)}>{names.title(caller)}</button></dd></div>}
        </dl>
      </div>
      <div className="board-detail-column">
        <Delegates item={item} />
        {events.length > 0 && (
          <section aria-label="Recent steps">
            <h4>Recent steps</h4>
            <ol className="board-steps">{events.map(event => (
              <li key={event.id} data-kind={event.kind}><time className="num" dateTime={event.at}>{time(event.at)}</time> <span>{event.label}</span>{event.detail && <span className="board-step-detail">{event.detail}</span>}</li>
            ))}</ol>
          </section>
        )}
      </div>
    </div>
  );
}

type SessionStatus = "waiting" | "working" | "finished";
type SessionFilter = "all" | SessionStatus;

function sessionStatus(item: BoardCard): SessionStatus {
  const { attention } = item.worker;
  return attention === "needs_you" ? "waiting" : attention === "working" ? "working" : "finished";
}

const domId = (id: string) => `board-session-${encodeURIComponent(id)}`;
const kindWords = { working: "Working", waiting: "Waiting on you", idle: "Idle" } as const;
const timelineTime = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

function DayTimeline({ timeline, items, filter, onFilter, spend }: {
  timeline: Timeline;
  items: BoardCard[];
  filter: SessionFilter;
  onFilter: (next: SessionFilter) => void;
  spend: Spend;
}) {
  const [colorBy, setColorBy] = useState("state");
  useEffect(() => {
    const view = new URL(window.location.href).searchParams.get("view");
    if (view === "cost" || view === "activity") setColorBy(view);
  }, []);
  const chooseView = (next: string) => {
    setColorBy(next);
    const url = new URL(window.location.href);
    if (next === "state") url.searchParams.delete("view");
    else url.searchParams.set("view", next);
    window.history.replaceState(null, "", url);
  };
  const costMode = colorBy === "cost";
  const [expanded, setExpanded] = useState<string | null>(null);
  const focusRequest = useRef<string | null>(null);
  const names = useContext(NamesContext);
  const now = useContext(NowContext);
  const span = timeline.end - timeline.start;
  const position = (t: number) => (t - timeline.start) / span;
  const clock = (fraction: number) => timelineTime.format(timeline.start + fraction * span);
  const marks = [timeline.start, ...timeline.ticks.filter(t => position(t) > 0.07 && position(now) - position(t) > 0.14)];
  const nowMark = `${position(now) * 100}%`;
  const bars = useMemo(() => new Map(timeline.bars.map(bar => [bar.id, bar])), [timeline]);
  const visible = filter === "all" ? items : items.filter(item => sessionStatus(item) === filter);
  const costs = useMemo(() => new Map(items.map(item => [item.worker.session_id, requestSteps(item)])), [items]);
  const maxCost = Math.max(0, ...Array.from(costs.values(), recordedCost));
  const used = new Set(visible.flatMap(({ worker }) => bars.get(worker.session_id)?.flow.map(piece => piece.kind) ?? []));

  useEffect(() => {
    if (focusRequest.current !== expanded || !expanded || filter !== "all") return;
    focusRequest.current = null;
    document.getElementById(domId(expanded))?.focus();
  }, [expanded, filter]);

  const selectCaller = (id: string) => {
    if (id === expanded && filter === "all") {
      document.getElementById(domId(id))?.focus();
      return;
    }
    focusRequest.current = id;
    onFilter("all");
    setExpanded(id);
  };

  return (
    <section className="board-day" aria-labelledby="board-day-title">
      <header className="board-day-head">
        <div>
          <h2 id="board-day-title">Today</h2>
          {spend.total > 0 && <p className="board-spend">Est. list price <strong className="num">{spendLabel(spend)}</strong></p>}
        </div>
        <div className="board-day-controls">
          {costMode ? <p className="board-cost-guide">Each segment is a usage record. Open the row for every amount.</p>
            : <ul className="board-legend" aria-label="Timeline colours">
            {colorBy === "state"
              ? (["working", "waiting", "idle"] as const).map(kind => <li key={kind} data-kind={kind}>{kindWords[kind]}</li>)
              : flowKinds.filter(kind => used.has(kind)).map(kind => <li key={kind} data-flow={kind}>{flowLabels[kind]}</li>)}
          </ul>}
          <SegmentedControl label="Timeline view" size="sm" value={colorBy} onChange={chooseView}>
            <SegmentedControlItem value="state" label="State" />
            <SegmentedControlItem value="activity" label="Activity" />
            <SegmentedControlItem value="cost" label="Cost" />
          </SegmentedControl>
        </div>
      </header>
      <div className="board-day-chart" data-cost={costMode}>
        <div className="board-ruler board-chart-grid" aria-hidden="true">
          <span>Session</span>
          <div className="board-plot">
            {costMode ? <div className="board-cost-scale"><span>$0</span><span>Recorded cost (USD)</span><span>{maxCost > 0 ? requestMoney(maxCost) : ""}</span></div> : <>
            {marks.map((t, i) => (
              <span key={t} className="board-tick" data-first={i === 0} data-odd={i % 2 === 1}
                data-mobile-crowded={i > 0 && (position(t) < 0.16 || position(now) - position(t) < 0.2)}
                style={{ left: `${position(t) * 100}%` }}>
                {(i > 0 || position(now) >= 0.25) && clock(position(t))}
              </span>
            ))}
            <span className="board-now-label" data-align={position(now) < 0.5 ? "start" : "end"} style={{ left: nowMark }}>Now</span>
            </>}
          </div>
        </div>
        {visible.length === 0 && <p className="board-filter-empty" role="status">No sessions in this view.</p>}
        <ol className="board-bars">
          {visible.map(item => {
            const { worker } = item;
            const id = worker.session_id;
            const name = names.title(worker);
            const bar = bars.get(id);
            const steps = costs.get(id) ?? [];
            const status = sessionStatus(item);
            const state = status === "finished" ? "idle" : status;
            const wait = status === "waiting" ? waitedFor(worker.attention_since ?? worker.last_event_at, now) : null;
            const range = bar ? `${clock(bar.from)} – ${bar.live ? "now" : clock(bar.to)}` : null;
            const pieces = (colorBy === "state" ? bar?.pieces : bar?.flow) ?? [];
            const barSpan = bar ? Math.max(bar.to - bar.from, Number.EPSILON) : 0;
            const progress = planProgress(worker.plan);
            const issue = status === "working" && worker.last_tool_outcome === "error";
            const activity = status === "working" ? (issue ? "Last tool call failed" : worker.activity_label) : null;
            const open = expanded === id;
            const trigger = domId(id);
            const details = `${trigger}-details`;
            return (
              <li key={id} data-status={status} data-expanded={open}>
                <button type="button" id={trigger} className="board-chart-row board-chart-grid"
                  aria-expanded={open} aria-controls={open ? details : undefined}
                  onClick={() => setExpanded(open ? null : id)}>
                  <span className="board-chart-session">
                    <span className="board-chart-name" data-kind={state}>{name}</span>
                    {status === "finished" && <span className="sr-only">Finished</span>}
                    <span className="board-row-meta">
                      {status === "waiting" && <strong className="board-wait-label">{wait ? `${wait} waiting` : "Waiting on you"}</strong>}
                      {activity && <span data-tool-error={issue}>{activity}</span>}
                      {status === "finished" && <ValueScore id={id} />}
                      {costMode && steps.some(step => step.cost_usd !== null)
                        ? <span className="board-row-progress num">{requestMoney(recordedCost(steps))} recorded{steps.some(step => step.cost_usd === null) ? " +" : ""}</span>
                        : progress && <span className="board-row-progress num">{progress.done}/{progress.total} steps</span>}
                      {names.showRepo && <span className="board-row-repo">{repoOf(worker)}</span>}
                    </span>
                    {!bar && <span className="sr-only">Time unavailable</span>}
                  </span>
                  <span className="board-plot" aria-hidden="true">
                    {costMode ? <RequestBar steps={steps} max={maxCost} /> : <>
                    {marks.map(t => <span key={t} className="board-gridline" style={{ left: `${position(t) * 100}%` }} />)}
                    <span className="board-gridline board-now-line" style={{ left: nowMark }} />
                    {bar && <span className="board-bar" data-kind={state} style={{
                      width: `max(var(--bar-min), ${(bar.to - bar.from) * 100}%)`,
                      left: `min(${bar.from * 100}%, 100% - var(--bar-min))`,
                    }}>
                      {pieces.map((piece, i) => <span key={i} data-kind={colorBy === "state" ? piece.kind : undefined}
                        data-flow={colorBy === "activity" ? piece.kind : undefined}
                        style={{ left: `${((piece.from - bar.from) / barSpan) * 100}%`, width: `${((piece.to - piece.from) / barSpan) * 100}%` }} />)}
                    </span>}
                    </>}
                  </span>
                  <ChevronDown className="board-row-chevron" size={16} aria-hidden="true" />
                </button>
                {open && <Details id={details} item={item} onSelect={selectCaller} range={range} costs={costMode ? steps : undefined} />}
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

function StatusFilters({ needs, working, done, filter, onChange }: {
  needs: number; working: number; done: number; filter: SessionFilter; onChange: (next: SessionFilter) => void;
}) {
  const metrics = [
    { id: "all", label: "All", value: null },
    { id: "waiting", label: "Needs you", value: needs },
    { id: "working", label: "Working", value: working },
    { id: "finished", label: "Finished", value: done },
  ] as const;
  return (
    <ul className="board-metrics" aria-label="Filter by session status">
      {metrics.map(({ id, label, value }) => (
        <li key={id} data-kind={id === "finished" ? "idle" : id}>
          <button type="button" className="board-metric" aria-pressed={id === filter} onClick={() => onChange(id)}>
            {label}
            {value !== null && <strong className="board-metric-value num">{value}</strong>}
          </button>
        </li>
      ))}
    </ul>
  );
}

export function AgentBoard({ roster, rosterError }: { roster: OfficeSkill[]; rosterError?: string }) {
  const [mode, setMode] = useState<"live" | "demo" | null>(null);
  const [filter, setFilter] = useState<SessionFilter>("all");
  const [clock, setClock] = useState(() => Date.now());
  useEffect(() => {
    setMode(new URL(window.location.href).searchParams.get("mode") === "demo" ? "demo" : "live");
    const tick = setInterval(() => setClock(Date.now()), 15000);
    return () => clearInterval(tick);
  }, []);
  const live = useOffice(mode === "live", false, "all");
  const [repo, setRepo] = useState<string | null>(null);
  useEffect(() => { setRepo(new URL(window.location.href).searchParams.get("repo")); }, []);
  const chooseRepo = useCallback((next: string | null) => {
    setRepo(next);
    const url = new URL(window.location.href);
    if (next) url.searchParams.set("repo", next); else url.searchParams.delete("repo");
    window.history.replaceState(null, "", url);
  }, []);
  const demo = useMemo(() => demoSnapshot("team", "working"), []);
  const snapshot = mode === "demo" ? demo : live.snapshot;
  const error = mode === "live" ? live.error : null;
  const execution = useExecution(mode === "live", snapshot?.poll_interval_ms ?? 5000);
  const liveJudgements = useJudgements(mode === "live");
  const now = mode === "demo" ? Date.parse(DEMO_NOW) : clock;
  const midnight = useMemo(() => { const d = new Date(now); d.setHours(0, 0, 0, 0); return d.getTime(); }, [now]);

  const allBoard = useMemo(() => {
    // Same rule as the office: with a broken source, a "working" claim is unknown, not live.
    const sessions = (snapshot?.sessions ?? []).map(session => error && ["working", "waiting"].includes(session.state) ? { ...session, state: "unknown" as const, attention: "done" as const } : session);
    return projectRadar(sessions, mode === "demo" ? null : execution.snapshot, execution.connected, roster);
  }, [snapshot, error, mode, execution.snapshot, execution.connected, roster]);
  const repos = useMemo(() => boardRepos(buildBoard(allBoard, midnight)), [allBoard, midnight]);
  // A repo with nothing today (stale link) falls back to all.
  const activeRepo = repo && repos.some(r => r.repo === repo) ? repo : null;
  const board = useMemo(() => buildBoard(filterRepo(allBoard, activeRepo), midnight), [allBoard, activeRepo, midnight]);

  const working = useMemo(() => board.working.flatMap(lane => lane.cards), [board]);
  const items = useMemo(() => {
    const waiting = [...board.needs_you].sort((a, b) => {
      const since = (worker: RadarWorker) => Date.parse(worker.attention_since ?? worker.last_event_at ?? "") || Number.MAX_VALUE;
      return since(a.worker) - since(b.worker);
    });
    return [...waiting, ...working, ...board.done];
  }, [board, working]);
  const names = useMemo<Names>(() => {
    const all = items.flatMap(item => [item.worker, ...item.children]);
    return { title: boardTitles(all), byId: new Map(items.map(({ worker }) => [worker.session_id, worker])), judgements: mode === "demo" ? DEMO_JUDGEMENTS : liveJudgements,
      showRepo: !activeRepo && repos.length > 1 };
  }, [items, mode, liveJudgements, activeRepo, repos]);
  const timeline = useMemo(() => buildTimeline(items, midnight, now, names.title), [items, midnight, now, names.title]);
  const spend = boardSpend(board);
  const loading = mode === null || (mode === "live" && !snapshot && !error);
  const showLive = useCallback(() => setMode("live"), []);

  return (
    <NamesContext.Provider value={names}>
    <NowContext.Provider value={now}>
    <DashboardPage className="board" busy={loading}>
      <DashboardHeader title="Agent board" actions={
        <div className="board-source">
          {mode === "demo" ? <p>Demo sessions. <Link href="/board" onClick={showLive}>Show my sessions</Link></p>
            : snapshot ? <p>Live, updated <time className="num" dateTime={snapshot.observed_at}>{time(snapshot.observed_at)}</time>{snapshot.source_status === "partial" ? ". Some history is partial." : ""}</p>
            : null}
          {repos.length > 1 && !loading && <Select className="board-repo-filter" aria-label="Repository"
            value={activeRepo ?? ""} onValueChange={value => chooseRepo(value || null)}
            options={[{ value: "", label: "All repositories" }, ...repos.map(({ repo }) => ({ value: repo, label: repo }))]} />}
        </div>
      } />

      {rosterError && <p className="board-notice" role="status">{rosterError}</p>}
      {mode === "live" && <BotAlert />}
      {error && (
        <div className="board-notice" role="alert">
          <p>{error}</p>
          <Button size="sm" onClick={live.retry}>Retry</Button>
        </div>
      )}

      {loading ? <p className="board-empty">Reading local sessions…</p>
        : board.total === 0 ? error ? null : (
          <div className="board-blank">
            <h2>No agent sessions today</h2>
            <p>Start a task in Claude Code or Codex and it shows up here within a few seconds.</p>
            <Link href="/board?mode=demo" onClick={() => setMode("demo")}>Preview with demo data</Link>
          </div>
        ) : (
          <>
            <StatusFilters needs={board.needs_you.length} working={working.length} done={board.done.length} filter={filter} onChange={setFilter} />
            <DayTimeline key={activeRepo ?? ""} timeline={timeline} items={items} filter={filter} onFilter={setFilter} spend={spend} />
          </>
        )}
    </DashboardPage>
    </NowContext.Provider>
    </NamesContext.Provider>
  );
}
