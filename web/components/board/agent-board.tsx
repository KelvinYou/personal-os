"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { BotAlert } from "@/components/board/bot-alert";
import { Button } from "@/components/ui/button";
import { useOffice } from "@/components/office/use-office";
import { DEMO_NOW, demoSnapshot } from "@/components/office/demo-state";
import { boardProgress, boardRepos, boardSpend, boardTitles, buildBoard, durationLabel, filterRepo, flowKinds, flowLabels, planProgress, repoOf, sessionFlow, type RepoCount, buildTimeline, costLabel, groupDone, cardSpend, modelLabel, sessionSpend, spanLabel, tokenLabel, type BoardCard, type FlowKind, type Spend, type Timeline } from "@/lib/agent-board";
import { sessionTitle, type OfficePlan } from "@/lib/office-contract";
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

function Meta({ item }: { item: BoardCard }) {
  const { worker } = item;
  const spend = spendLabel(cardSpend(item));
  const { showRepo } = useContext(NamesContext);
  const parts = [showRepo ? repoOf(worker) : null, runtimeLabel[worker.runtime], modelLabel(worker.model)].filter(Boolean) as string[];
  return (
    <ul className="board-meta" aria-label="Session summary">
      {spend && worker.usage && <li className="board-cost num">{spend}</li>}
      {parts.map(part => <li key={part}>{part}</li>)}
    </ul>
  );
}

function Delegates({ item }: { item: BoardCard }) {
  const finished = item.worker.subagents.filter(sub => !item.children.some(child => child.session_id === sub.session_id));
  const runs = item.runs.reduce((sum, run) => sum + sessionSpend(run).total, 0);
  if (!item.children.length && !finished.length && !item.runs.length) return null;
  return (
    <ul className="board-delegates" aria-label="Subagents">
      {item.children.map(child => (
        <li key={child.session_id}>
          <span>{sessionTitle(child)}</span>
          <span className="board-delegate-state">{child.attention === "working" && child.tool ? toolLabels[child.tool] : zoneLabels[child.attention]}{child.detail ? ` · ${child.detail}` : ""}</span>
        </li>
      ))}
      {finished.map(sub => (
        <li key={sub.session_id} data-finished>
          <span>{sub.agent_type ?? "Subagent"}</span>
          <span className="board-delegate-state">Finished</span>
        </li>
      ))}
      {item.runs.length > 0 && (
        <li data-finished>
          <span>{item.runs.length === 1 ? "1 Codex run" : `${item.runs.length} Codex runs`}</span>
          <span className="board-delegate-state num">{item.runs.some(run => run.attention === "working") ? "Running" : costLabel(runs) ?? "Finished"}</span>
        </li>
      )}
    </ul>
  );
}

type Names = { title: (worker: RadarWorker) => string; byId: Map<string, RadarWorker>; judgements: JudgementSnapshot | null; showRepo: boolean };
const NamesContext = createContext<Names>({ title: sessionTitle, byId: new Map(), judgements: null, showRepo: false });
const NowContext = createContext<number>(0);

const band = (value: number) => value >= 8 ? "high" : value >= 5 ? "mid" : "low";

function Verdict({ judgement }: { judgement: SessionJudgement }) {
  return (
    <section className="board-verdict" data-band={band(judgement.value)} aria-label="AI review">
      <p className="board-verdict-score"><strong className="num">{judgement.value}</strong><span>/10 value</span></p>
      <div className="board-verdict-body">
        <p>{judgement.value_reason}</p>
        {judgement.outcome && <p className="board-verdict-outcome">Result: {judgement.outcome}</p>}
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

function ScoreChip({ id }: { id: string }) {
  const { judgements } = useContext(NamesContext);
  if (!judgements?.enabled) return null;
  const judgement = judgements.sessions[id];
  if (!judgement) return <span className="board-score" data-band="none" title="Not scored yet" aria-label="Not scored yet">–</span>;
  return <span className="board-score num" data-band={band(judgement.value)} title={judgement.value_reason} aria-label={`Value ${judgement.value} of 10`}>{judgement.value}</span>;
}

const statusMark = { done: "✓", doing: "▸", pending: "○", dropped: "–" } as const;
const statusWords = { done: "done", doing: "in progress", pending: "to do", dropped: "dropped" } as const;

/** Compact progress: one tick per step, the count, and the step in hand. */
function PlanBar({ plan }: { plan: OfficePlan | null | undefined }) {
  const progress = planProgress(plan);
  if (!plan || !progress) return null;
  const counted = plan.steps.filter(step => step.status !== "dropped");
  return (
    <div className="board-plan" data-finished={progress.finished}>
      <p className="board-plan-head">
        <span className="board-plan-count num">{progress.finished ? `All ${progress.total} steps done` : `Step ${progress.index} of ${progress.total}`}</span>
        <span className="board-plan-pct num">{progress.percent}%</span>
      </p>
      <ol className="board-plan-ticks" aria-label={`Plan: ${progress.done} of ${progress.total} steps done`}>
        {counted.map((step, i) => <li key={i} data-status={step.status} title={`${step.text} (${statusWords[step.status]})`} />)}
      </ol>
      {progress.current && <p className="board-plan-now"><span>Now</span> {progress.current.text}</p>}
      {progress.next && <p className="board-plan-next"><span>Next</span> {progress.next.text}</p>}
    </div>
  );
}

/** The whole plan as a checklist, in the agent's order. */
function PlanList({ plan }: { plan: OfficePlan }) {
  const progress = planProgress(plan)!;
  return (
    <section className="board-plan-list" aria-label="Plan">
      <h4>{plan.title ? <>Plan · {plan.title}</> : "Plan"} <span className="num">{progress.done}/{progress.total}{progress.dropped ? `, ${progress.dropped} dropped` : ""}</span></h4>
      {plan.note && <p className="board-plan-note">{plan.note}</p>}
      <ol>{plan.steps.map((step, i) => (
        <li key={i} data-status={step.status}><span className="board-plan-mark" aria-hidden="true">{statusMark[step.status]}</span><span>{step.text}</span><span className="sr-only"> ({statusWords[step.status]})</span></li>
      ))}</ol>
    </section>
  );
}

/** Where the session's time went: a strip across its whole life, coloured by kind of work. */
function FlowStrip({ worker, now, legend = false }: { worker: RadarWorker; now: number; legend?: boolean }) {
  const flow = sessionFlow(worker, now);
  if (!flow) return null;
  const summary = flow.totals.slice(0, 4).map(total => `${flowLabels[total.kind]} ${durationLabel(total.ms)}`).join(", ");
  return (
    <div className="board-flow">
      <div className="board-flow-strip" role="img" aria-label={`Time spent: ${summary}`}>
        {flow.pieces.map((piece, i) => <span key={i} data-flow={piece.kind} title={flowLabels[piece.kind]} style={{ left: `${piece.from * 100}%`, width: `${(piece.to - piece.from) * 100}%` }} />)}
      </div>
      {!legend && <p className="board-flow-top" aria-hidden="true">{flow.totals.slice(0, 3).map(total => <span key={total.kind} data-flow={total.kind}>{flowLabels[total.kind]} <span className="num">{durationLabel(total.ms)}</span></span>)}</p>}
      {legend && <ul className="board-flow-totals" aria-label="Time by activity">{flow.totals.map(total => (
        <li key={total.kind} data-flow={total.kind}>{flowLabels[total.kind]} <span className="num">{durationLabel(total.ms)}</span> <span className="num board-flow-share">{Math.round((total.ms / flow.span) * 100)}%</span></li>
      ))}</ul>}
    </div>
  );
}

/** The current action: activity label plus what it is aimed at. */
function NowLine({ worker, waited }: { worker: RadarWorker; waited?: string | null }) {
  return (
    <p className="board-activity">{worker.activity_label}{waited && <span className="board-since"> for {waited}</span>}
      {worker.detail && <span className="board-detail" title={worker.detail}>{worker.detail}</span>}</p>
  );
}

function Details({ item }: { item: BoardCard }) {
  const { worker } = item;
  const names = useContext(NamesContext);
  const caller = worker.launched_by ? names.byId.get(worker.launched_by) : undefined;
  const spend = cardSpend(item);
  const judgement = useContext(NamesContext).judgements?.sessions[worker.session_id];
  const events = worker.events.filter(event => event.kind !== "tool_done").slice(-12).reverse();
  const now = useContext(NowContext);
  const usage = worker.usage;
  const duration = spanLabel(worker.started_at, worker.last_event_at);
  return (
    <div className="board-details">
      {judgement && <Verdict judgement={judgement} />}
      {worker.plan && worker.plan.steps.length > 0 && <PlanList plan={worker.plan} />}
      <FlowStrip worker={worker} now={now} legend />
      <dl className="board-facts">
        <div><dt>Estimated cost</dt><dd className="num">{usage ? `${costLabel(spend.total) ?? "Unpriced"}${spend.complete ? "" : " (some models unpriced)"}` : "No token data"}</dd></div>
        {spend.subagents > 0 && <div><dt>Of which subagents</dt><dd className="num">{costLabel(spend.subagents)}</dd></div>}
        {item.runs.length > 0 && <div><dt>Of which Codex runs</dt><dd className="num">{costLabel(spend.runs)} in {item.runs.length} run{item.runs.length === 1 ? "" : "s"}</dd></div>}
        {usage && <div><dt>Tokens</dt><dd className="num">{tokenLabel(usage.input)} in, {tokenLabel(usage.output)} out</dd></div>}
        {usage && <div><dt>Cache</dt><dd className="num">{tokenLabel(usage.cache_read)} read, {tokenLabel(usage.cache_write)} written</dd></div>}
        <div><dt>Model</dt><dd>{modelLabel(worker.model) ?? "Unknown"} on {runtimeLabel[worker.runtime]}</dd></div>
        {worker.started_at && <div><dt>Started</dt><dd className="num">{time(worker.started_at)}{duration ? `, active ${duration}` : ""}</dd></div>}
        {worker.badge && <div><dt>Skill</dt><dd>{worker.badge}</dd></div>}
        {caller && <div><dt>Started by</dt><dd><button type="button" className="board-link" onClick={() => focusSession(caller.session_id)}>{names.title(caller)}</button></dd></div>}
      </dl>
      {worker.subagents.length > 0 && (
        <table className="board-subtable">
          <caption>Subagents</caption>
          <thead><tr><th scope="col">Type</th><th scope="col">Model</th><th scope="col">Cost</th></tr></thead>
          <tbody>{worker.subagents.map(sub => (
            <tr key={sub.session_id}><td>{sub.agent_type ?? "Subagent"}</td><td>{modelLabel(sub.model) ?? "Unknown"}</td><td className="num">{costLabel(sub.cost_usd) ?? (sub.usage ? "Unpriced" : "None")}</td></tr>
          ))}</tbody>
        </table>
      )}
      {events.length > 0 && (
        <ol className="board-steps" aria-label="Recent steps">{events.map(event => (
          <li key={event.id} data-kind={event.kind}><time className="num" dateTime={event.at}>{time(event.at)}</time> <span>{event.label}</span>{event.detail && <span className="board-step-detail" title={event.detail}>{event.detail}</span>}</li>
        ))}</ol>
      )}
    </div>
  );
}

function Disclosure({ item }: { item: BoardCard }) {
  return (
    <details className="board-trail">
      <summary>Details</summary>
      <Details item={item} />
    </details>
  );
}

const domId = (id: string) => `session-${id.replace(/[^A-Za-z0-9_-]/g, "_")}`;
const hourLabel = (t: number) => new Date(t).toLocaleTimeString([], { hour: "numeric" });

/** Scroll to a session's card or row and open its details (and the group it sits in). */
function focusSession(id: string) {
  const target = document.getElementById(domId(id));
  if (!target) return;
  // Open the group it sits in (if any), then its own details.
  for (let group = target.parentElement?.closest("details"); group; group = group.parentElement?.closest("details")) group.open = true;
  const own = target.querySelector<HTMLDetailsElement>(":scope > details, details.board-trail");
  if (own) own.open = true;
  target.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  target.classList.remove("board-flash"); void target.offsetWidth; target.classList.add("board-flash");
  (target.querySelector<HTMLElement>("summary, h3") ?? target).focus?.({ preventScroll: true });
}

const kindWords = { working: "working", waiting: "waiting on you", idle: "idle" } as const;

function DayTimeline({ timeline, now }: { timeline: Timeline; now: number }) {
  const left = (t: number) => `${((t - timeline.start) / (timeline.end - timeline.start)) * 100}%`;
  const at = (fraction: number) => timeline.start + fraction * (timeline.end - timeline.start);
  const [colorBy, setColorBy] = useState<"state" | "activity">("state");
  const used = useMemo(() => new Set(timeline.bars.flatMap(bar => bar.flow.map(piece => piece.kind))), [timeline]);
  return (
    <section className="board-day" aria-labelledby="board-day-title">
      <div className="board-day-head">
        <h2 id="board-day-title">Today, hour by hour</h2>
        <div className="board-day-tools">
          <div className="board-toggle" role="group" aria-label="Colour bars by">
            <button type="button" aria-pressed={colorBy === "state"} onClick={() => setColorBy("state")}>State</button>
            <button type="button" aria-pressed={colorBy === "activity"} onClick={() => setColorBy("activity")}>Activity</button>
          </div>
          {colorBy === "state" ? (
            <ul className="board-legend" aria-label="Bar colours">
              {(["working", "waiting", "idle"] as const).map(kind => <li key={kind} data-kind={kind}>{kindWords[kind]}</li>)}
            </ul>
          ) : (
            <ul className="board-legend" aria-label="Bar colours">
              {flowKinds.filter(kind => used.has(kind)).map((kind: FlowKind) => <li key={kind} data-flow={kind}>{flowLabels[kind]}</li>)}
            </ul>
          )}
        </div>
      </div>
      <div className="board-day-chart" style={{ ["--lanes" as string]: timeline.lanes }}>
        {timeline.ticks.filter(t => (now - t) / (timeline.end - timeline.start) > 0.07).map((t, i) => <span key={t} className="board-tick" data-odd={i % 2 === 1} style={{ left: left(t) }}><span>{hourLabel(t)}</span></span>)}
        <span className="board-now" style={{ left: left(now) }}><span>Now</span></span>
        <ol className="board-bars">
          {timeline.bars.map(bar => (
            <li key={bar.id} style={{ ["--lane" as string]: bar.lane, left: `${bar.from * 100}%`, width: `max(var(--bar-min), ${(bar.to - bar.from) * 100}%)` }}>
              <button type="button" className="board-bar" data-live={bar.live} onClick={() => focusSession(bar.id)}
                aria-label={`${bar.title}: ${bar.pieces.map(piece => kindWords[piece.kind]).filter((word, i, all) => all.indexOf(word) === i).join(", then ")}. Show details`}>
                {colorBy === "state"
                  ? bar.pieces.map((piece, i) => <span key={i} data-kind={piece.kind} style={{ left: `${((piece.from - bar.from) / Math.max(bar.to - bar.from, 1e-9)) * 100}%`, width: `${((piece.to - piece.from) / Math.max(bar.to - bar.from, 1e-9)) * 100}%` }} />)
                  : bar.flow.map((piece, i) => <span key={i} data-flow={piece.kind} style={{ left: `${((piece.from - bar.from) / Math.max(bar.to - bar.from, 1e-9)) * 100}%`, width: `${((piece.to - piece.from) / Math.max(bar.to - bar.from, 1e-9)) * 100}%` }} />)}
                {bar.to - bar.from >= 0.09 && <em className="board-bar-label" aria-hidden="true">{bar.title}</em>}
              </button>
              <span className="board-bar-tip" data-side={bar.from > 0.5 ? "end" : "start"} aria-hidden="true">
                <span className="board-bar-tip-title">{bar.title}</span>
                <span className="num board-bar-tip-when">{time(new Date(at(bar.from)).toISOString())}–{bar.live ? "now" : time(new Date(at(bar.to)).toISOString())} · {durationLabel(at(bar.to) - at(bar.from))}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function NeedsCard({ item, now }: { item: BoardCard; now: number }) {
  const { worker } = item;
  const name = useContext(NamesContext).title(worker);
  const waited = waitedFor(worker.attention_since ?? worker.last_event_at, now);
  return (
    <li id={domId(worker.session_id)} className="board-needs-card">
      <p className="board-wait"><span className="num">{waited}</span> waiting</p>
      <h3 tabIndex={-1}>{name}</h3>
      <NowLine worker={worker} />
      <PlanBar plan={worker.plan} />
      <FlowStrip worker={worker} now={now} />
      <div className="board-foot"><Meta item={item} /><Disclosure item={item} /></div>
    </li>
  );
}

function WorkingCard({ item, now }: { item: BoardCard; now: number }) {
  const { worker } = item;
  const name = useContext(NamesContext).title(worker);
  const badge = worker.badge && worker.badge !== name ? worker.badge : null;
  const waited = waitedFor(worker.attention_since ?? worker.last_event_at, now);
  return (
    <li id={domId(worker.session_id)}>
      <article className="board-card" aria-label={`${name}, working`}>
        <div className="board-card-head">
          <h3 tabIndex={-1}>{name}</h3>
          {badge && <span className="board-skill">{badge}</span>}
        </div>
        <NowLine worker={worker} waited={waited} />
        {worker.last_tool_outcome === "error" && <p className="board-tool-error">Last tool call failed</p>}
        <PlanBar plan={worker.plan} />
        <FlowStrip worker={worker} now={now} />
        <Delegates item={item} />
        <div className="board-foot"><Meta item={item} /><Disclosure item={item} /></div>
      </article>
    </li>
  );
}

function PlanChip({ plan }: { plan: OfficePlan | null | undefined }) {
  const progress = planProgress(plan);
  if (!progress) return null;
  return <span className="board-plan-chip num" data-finished={progress.finished} title={`Plan: ${progress.done} of ${progress.total} steps done`}>{progress.done}/{progress.total} steps</span>;
}

function SpendBar({ value, max }: { value: number; max: number }) {
  const share = max > 0 ? (value / max) * 100 : 0;
  return <span className="board-spend-bar" aria-hidden="true" title={`${Math.round(share)}% of today's most expensive session`}><span style={{ width: `${max > 0 ? Math.max(2, share) : 0}%` }} /></span>;
}

const NEW_HINT = "Finished recently; still inside the review window";

function DoneRow({ item, max }: { item: BoardCard; max: number }) {
  const { worker } = item;
  const { title, showRepo } = useContext(NamesContext);
  const name = title(worker);
  const spend = cardSpend(item);
  return (
    <li id={domId(worker.session_id)} className="board-done-item" data-fresh={item.fresh}>
      <details>
        <summary className="board-done-row">
          <ScoreChip id={worker.session_id} />
          <span className="board-done-main">
            <span className="board-done-name" title={name}>{name}</span>
            {showRepo && <span className="board-repo-tag">{repoOf(worker)}</span>}
            <SpendBar value={spend.total} max={max} />
          </span>
          <span className="board-done-side">
            {item.fresh && <span className="board-new" title={NEW_HINT}>New</span>}
            <PlanChip plan={worker.plan} />
            {worker.usage && <span className="num board-done-cost">{spendLabel(spend)}</span>}
            {worker.last_event_at && <time className="num" dateTime={worker.last_event_at}>{time(worker.last_event_at)}</time>}
          </span>
        </summary>
        <Details item={item} />
      </details>
    </li>
  );
}

function DoneGroup({ title, items, max }: { title: string; items: BoardCard[]; max: number }) {
  const total = items.reduce((sum, item) => sum + cardSpend(item).total, 0);
  const latest = items[0].worker.last_event_at;
  return (
    <li className="board-done-item board-done-group">
      <details>
        <summary className="board-done-row">
          <span className="board-score" data-band="group" aria-hidden="true" />
          <span className="board-done-main">
            <span className="board-done-name"><span className="board-group-count num">{items.length}×</span> {title}</span>
            <SpendBar value={total} max={max} />
          </span>
          <span className="board-done-side">
            {items.some(item => item.fresh) && <span className="board-new" title={NEW_HINT}>New</span>}
            <span className="num board-done-cost">{costLabel(total)}</span>
            {latest && <time className="num" dateTime={latest}>{time(latest)}</time>}
          </span>
        </summary>
        <ol className="board-done board-group-list">{items.map(item => <DoneRow key={item.worker.session_id} item={item} max={max} />)}</ol>
      </details>
    </li>
  );
}

/** Repo filter: chips with today's card count; the choice lives in `?repo=` so a reload keeps it. */
function RepoFilter({ repos, total, value, onChange }: { repos: RepoCount[]; total: number; value: string | null; onChange: (repo: string | null) => void }) {
  const chip = (repo: string | null, label: string, count: number) => (
    <li key={repo ?? "*all"}><button type="button" className="board-repo-chip" aria-pressed={value === repo} onClick={() => onChange(repo)}>
      {label} <span className="num">{count}</span></button></li>
  );
  return (
    <nav className="board-repos" aria-label="Filter by repo">
      <ul>{chip(null, "All repos", total)}{repos.map(r => chip(r.repo, r.repo, r.count))}</ul>
    </nav>
  );
}

function Summary({ needs, working, done, spend, progress }: { needs: number; working: number; done: number; spend: Spend; progress: { done: number; total: number; agents: number } }) {
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  return (
    <div className="board-summary" role="status">
      <p className="board-headline" data-alert={needs > 0}>
        {needs ? `${plural(needs, "agent needs", "agents need")} you.` : "Nothing needs you."}
      </p>
      <p className="board-subline">
        {working ? plural(working, "agent working", "agents working") : "No agent working"}, {plural(done, "session", "sessions")} finished today
        {spend.total > 0 && <>, about <strong className="num">{costLabel(spend.total)}{spend.complete ? "" : "+"}</strong> at list price</>}.
      </p>
      {progress.total > 0 && (
        <div className="board-overall" aria-label={`Live plans: ${progress.done} of ${progress.total} steps done`}>
          <p>Live plans: <strong className="num">{progress.done} of {progress.total}</strong> steps done across {plural(progress.agents, "agent", "agents")}</p>
          <span className="board-overall-bar" aria-hidden="true"><span style={{ width: `${Math.round((progress.done / progress.total) * 100)}%` }} /></span>
        </div>
      )}
    </div>
  );
}

export function AgentBoard({ roster, rosterError }: { roster: OfficeSkill[]; rosterError?: string }) {
  const [mode, setMode] = useState<"live" | "demo" | null>(null);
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
  const names = useMemo<Names>(() => {
    const all = [...board.needs_you, ...working, ...board.done].flatMap(item => [item.worker, ...item.children]);
    return { title: boardTitles(all), byId: new Map(all.map(worker => [worker.session_id, worker])), judgements: mode === "demo" ? DEMO_JUDGEMENTS : liveJudgements,
      showRepo: !activeRepo && repos.length > 1 };
  }, [board, working, mode, liveJudgements, activeRepo, repos]);
  const timeline = useMemo(() => buildTimeline([...board.needs_you, ...working, ...board.done], midnight, now, names.title), [board, working, midnight, now, names]);
  const entries = useMemo(() => groupDone(board.done, names.title), [board, names]);
  const maxSpend = useMemo(() => Math.max(0, ...entries.map(entry => entry.kind === "one" ? cardSpend(entry.item).total : entry.items.reduce((sum, item) => sum + cardSpend(item).total, 0))), [entries]);
  const spend = boardSpend(board);
  const loading = mode === null || (mode === "live" && !snapshot && !error);
  const showLive = useCallback(() => setMode("live"), []);

  return (
    <NamesContext.Provider value={names}>
    <NowContext.Provider value={now}>
    <main id="main-content" className="board" aria-busy={loading}>
      <header className="board-head">
        <h1>Agent board</h1>
        <div className="board-source">
          {mode === "demo" ? <p>Demo data, not your sessions. <Link href="/board" onClick={showLive}>Show my sessions</Link></p>
            : snapshot ? <p>Live, updated <time className="num" dateTime={snapshot.observed_at}>{time(snapshot.observed_at)}</time>{snapshot.source_status === "partial" ? ". Some history is partial." : ""}</p>
            : null}
          <Link className="board-office-link" href="/office">Open the 3D office</Link>
        </div>
      </header>

      {rosterError && <p className="board-notice" role="status">{rosterError}</p>}
      <BotAlert />
      {error && (
        <div className="board-notice" role="alert">
          <p>{error}</p>
          <Button size="sm" onClick={live.retry}>Retry</Button>
        </div>
      )}

      {loading ? <p className="board-empty">Reading local sessions…</p>
        : board.total === 0 && !error ? (
          <div className="board-blank">
            <h2>No agent sessions today</h2>
            <p>Start a task in Claude Code or Codex and it shows up here within a few seconds.</p>
            <Link href="/board?mode=demo" onClick={() => setMode("demo")}>Preview with demo data</Link>
          </div>
        ) : (
          <>
            {repos.length > 1 && <RepoFilter repos={repos} total={repos.reduce((sum, r) => sum + r.count, 0)} value={activeRepo} onChange={chooseRepo} />}
            <Summary needs={board.needs_you.length} working={working.length} done={board.done.length} spend={spend} progress={boardProgress([...board.needs_you, ...working])} />
            {timeline.bars.length > 0 && <DayTimeline timeline={timeline} now={now} />}

            {board.needs_you.length > 0 && (
              <section className="board-needs" aria-labelledby="board-needs-title">
                <h2 id="board-needs-title" className="board-section-title">Needs you <span className="board-count num">{board.needs_you.length}</span></h2>
                <ol className="board-needs-list">{board.needs_you.map(item => <NeedsCard key={item.worker.session_id} item={item} now={now} />)}</ol>
              </section>
            )}

            <div className="board-columns">
              <section className="board-col" data-zone="working" aria-labelledby="board-working-title">
                <h2 id="board-working-title" className="board-section-title">Working now <span className="board-count num">{working.length}</span></h2>
                {working.length ? board.working.map(lane => (
                  <div key={lane.tool} className="board-lane">
                    <h3 className="board-lane-title">{lane.label}</h3>
                    <ol className="board-list">{lane.cards.map(item => <WorkingCard key={item.worker.session_id} item={item} now={now} />)}</ol>
                  </div>
                )) : <p className="board-empty">No agent is working right now. Finished work is on the right.</p>}
              </section>
              <section className="board-col" data-zone="done" aria-labelledby="board-done-title">
                <h2 id="board-done-title" className="board-section-title">Finished today <span className="board-count num">{board.done.length}</span></h2>
                {board.done.length ? <>
                  <p className="board-col-note">Newest first. The square is an AI value score out of 10. The bar under each title is its cost against today&rsquo;s most expensive session (<span className="num">{costLabel(maxSpend) ?? "$0"}</span> = full width). Click a row for the review and savings tips.</p>
                  <ol className="board-done">{entries.map(entry => entry.kind === "one"
                    ? <DoneRow key={entry.item.worker.session_id} item={entry.item} max={maxSpend} />
                    : <DoneGroup key={`group-${entry.title}`} title={entry.title} items={entry.items} max={maxSpend} />)}</ol>
                </> : <p className="board-empty">Nothing finished yet today.</p>}
              </section>
            </div>
          </>
        )}
    </main>
    </NowContext.Provider>
    </NamesContext.Provider>
  );
}
