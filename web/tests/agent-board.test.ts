// vitest run tests/agent-board.test.ts — board columns from the radar view model.
import { test } from "vitest";
import assert from "node:assert/strict";
import { boardProgress, boardRepos, boardTitles, buildBoard, durationLabel, flowKinds, flowPieces, planProgress, sessionFlow, filterRepo, cardSpend, buildTimeline, costLabel, groupDone, modelLabel, sessionSpend, spanLabel, tokenLabel } from "@/lib/agent-board";
import { parseOfficeSnapshot, sessionTitle } from "@/lib/office-contract";
import { projectRadar } from "@/lib/office-radar";
import { DEMO_NOW, demoSnapshot } from "@/components/office/demo-state";

const workers = () => projectRadar(parseOfficeSnapshot(demoSnapshot("team", "working")).sessions, null, false, []);

test("every top-level session lands in exactly one column; subagents ride in their parent's card", () => {
  const all = workers();
  const board = buildBoard(all);
  const cards = [...board.needs_you, ...board.working.flatMap(lane => lane.cards), ...board.done];
  const roots = all.filter(worker => !worker.parent_session_id && !worker.launched_by);
  assert.equal(cards.length, roots.length);
  assert.equal(board.total, roots.length);
  assert.ok(!cards.some(item => item.worker.parent_session_id));
  const child = all.find(worker => worker.parent_session_id)!;
  assert.deepEqual(cards.find(item => item.worker.session_id === child.parent_session_id)!.children.map(c => c.session_id), [child.session_id]);
});

test("working lanes follow the office station order and skip empty stations", () => {
  const lanes = buildBoard(workers()).working;
  assert.deepEqual(lanes.map(lane => lane.tool), ["edit", "read", "command"]);
  assert.ok(lanes.every(lane => lane.cards.length > 0));
});

test("an orphaned subagent keeps its own card", () => {
  const orphan = { ...workers().find(worker => worker.parent_session_id)!, parent_session_id: "gone" };
  assert.equal(buildBoard([orphan]).total, 1);
});

test("review folds into done as fresh cards; done-zone cards are not fresh", () => {
  const all = workers();
  const done = buildBoard(all).done;
  const review = all.filter(w => w.attention === "review" && !w.parent_session_id).map(w => w.session_id);
  assert.ok(review.length > 0);
  assert.deepEqual(done.filter(item => item.fresh).map(item => item.worker.session_id).sort(), review.sort());
  assert.ok(done.filter(item => !item.fresh).every(item => item.worker.attention === "done"));
});

test("done is newest first; labels format models and costs", () => {
  const done = buildBoard(workers()).done.map(item => item.worker.last_event_at!);
  assert.deepEqual(done, [...done].sort().reverse());
  assert.equal(modelLabel("claude-opus-5-5"), "Opus 5.5");
  assert.equal(modelLabel("gpt-5"), "gpt-5");
  assert.equal(costLabel(0.004), "<$0.01");
  assert.equal(costLabel(1.234), "$1.23");
  assert.equal(costLabel(null), null);
});

test("cards are named by session title, then skill, then subagent type; never a person's name", () => {
  const base = workers().find(w => !w.parent_session_id)!;
  assert.equal(sessionTitle({ ...base, title: "Fix the radar" }), "Fix the radar");
  assert.equal(sessionTitle({ ...base, title: null, skill: { name: "Weekly Review" } }), "Weekly Review");
  assert.equal(sessionTitle({ ...base, title: null, skill: undefined }), "Untitled session");
  assert.equal(sessionTitle({ ...base, title: null, skill: undefined, parent_session_id: "p", agent_type: "Explore" }), "Explore");
});

test("session spend adds its subagents and flags unpriced usage", () => {
  const usage = { input: 1, output: 1, cache_read: 0, cache_write: 0 };
  const sub = (cost_usd: number | null) => ({ session_id: "s", agent_type: null, model: null, state: "idle" as const, attention: "done" as const, started_at: null, last_event_at: null, usage, cost_usd });
  assert.deepEqual(sessionSpend({ cost_usd: 1.5, usage, subagents: [sub(0.25), sub(0.25)] }), { total: 2, subagents: 0.5, runs: 0, complete: true });
  assert.equal(sessionSpend({ cost_usd: null, usage, subagents: [] }).complete, false);
  assert.equal(sessionSpend({ cost_usd: null, usage: null, subagents: [] }).complete, true);
  assert.equal(tokenLabel(1234), "1.2k"); assert.equal(tokenLabel(3_400_000), "3.4M");
  assert.equal(spanLabel("2026-11-01T10:00:00Z", "2026-11-01T12:05:00Z"), "2h 5m");
});

test("done keeps only sessions active since the given midnight; live columns are never filtered", () => {
  const all = workers();
  const latest = Math.max(...all.filter(w => w.attention === "done" || w.attention === "review").map(w => Date.parse(w.last_event_at!)));
  const board = buildBoard(all, latest);
  assert.ok(board.done.every(item => Date.parse(item.worker.last_event_at!) >= latest));
  assert.equal(board.needs_you.length, buildBoard(all).needs_you.length);
  assert.equal(board.total, board.needs_you.length + board.working.flatMap(l => l.cards).length + board.done.length);
});

test("timeline packs overlapping sessions into separate lanes and colours pieces by attention", () => {
  const all = workers();
  const board = buildBoard(all);
  const cards = [...board.needs_you, ...board.working.flatMap(l => l.cards), ...board.done];
  const now = Date.parse(DEMO_NOW);
  const t = buildTimeline(cards, 0, now, w => w.session_id);
  assert.equal(t.bars.length, cards.length);
  assert.ok(t.bars.every(bar => bar.from >= 0 && bar.to <= 1 && bar.pieces.length > 0));
  for (const a of t.bars) for (const b of t.bars) if (a !== b && a.lane === b.lane) assert.ok(a.to <= b.from || b.to <= a.from);
  const same = buildTimeline(cards, 0, now, () => "Same title");
  assert.equal(same.lanes, 1);
  const waiting = t.bars.find(bar => bar.id === board.needs_you[0].worker.session_id)!;
  assert.equal(waiting.pieces.at(-1)!.kind, "waiting");
  assert.equal(waiting.to, 1);
  assert.equal(t.start % 3_600_000, 0);
});

test("finished runs with the same title group together, keeping first-seen order", () => {
  const done = buildBoard(workers()).done;
  const entries = groupDone(done, w => w.attention === "review" ? "Same" : w.session_id);
  const group = entries.find(entry => entry.kind === "group");
  assert.ok(group && group.kind === "group" && group.items.length === done.filter(i => i.worker.attention === "review").length);
  assert.equal(entries.filter(entry => entry.kind === "group").length, 1);
});

test("a scripted Codex run is named after the session that launched it", () => {
  const all = workers();
  const caller = all.find(w => w.title === "Draft the Xiaohongshu post")!;
  const run = all.find(w => w.launched_by === caller.session_id)!;
  const title = boardTitles(all);
  assert.equal(title(run), "Codex run for “Draft the Xiaohongshu post”");
  assert.equal(title({ ...run, launched_by: "gone" }), "Scripted Codex run");
  assert.equal(title(caller), "Draft the Xiaohongshu post");
});

test("Codex runs ride in the card of the session that started them and add to its spend", () => {
  const all = workers();
  const board = buildBoard(all);
  const cards = [...board.needs_you, ...board.working.flatMap(lane => lane.cards), ...board.done];
  const run = all.find(w => w.launched_by)!;
  assert.ok(!cards.some(item => item.worker.session_id === run.session_id));
  const caller = cards.find(item => item.worker.session_id === run.launched_by)!;
  assert.deepEqual(caller.runs.map(r => r.session_id), [run.session_id]);
  const spend = cardSpend(caller);
  assert.ok(Math.abs(spend.total - sessionSpend(caller.worker).total - (run.cost_usd ?? 0)) < 1e-9);
  assert.ok(Math.abs(spend.runs - (run.cost_usd ?? 0)) < 1e-9);
  // An orphan run (caller not observed) keeps its own row.
  const orphan = buildBoard(all.map(w => w.session_id === run.session_id ? { ...w, launched_by: "gone" } : w));
  assert.ok(orphan.done.some(item => item.worker.session_id === run.session_id));
});

test("repo filter: chips count today's cards per repo, and filtering keeps one repo with its subagents", () => {
  const all = workers().map(worker => ({ ...worker, repo: worker.session_id.endsWith("01") || worker.parent_session_id?.endsWith("01") ? "side-project" : "personal-os" }));
  const repos = boardRepos(buildBoard(all));
  assert.deepEqual(repos.map(r => r.repo), ["personal-os", "side-project"]);
  assert.equal(repos.reduce((sum, r) => sum + r.count, 0), buildBoard(all).total);
  const side = buildBoard(filterRepo(all, "side-project"));
  assert.equal(side.total, repos.find(r => r.repo === "side-project")!.count);
  assert.equal(filterRepo(all, null).length, all.length);
  assert.deepEqual(boardRepos(buildBoard([{ ...all[0], repo: null, parent_session_id: null, launched_by: null }])).map(r => r.repo), ["Other"]);
});

const plan = (steps: [string, "pending" | "doing" | "done" | "dropped"][], closed = false) => ({ title: null, note: null, steps: steps.map(([text, status]) => ({ text, status })), updated_at: null, closed });

test("plan progress counts done over total, leaves dropped steps out and names the step in hand", () => {
  const progress = planProgress(plan([["a", "done"], ["b", "dropped"], ["c", "doing"], ["d", "pending"], ["e", "pending"]]))!;
  assert.deepEqual([progress.done, progress.total, progress.dropped, progress.percent, progress.index, progress.finished], [1, 4, 1, 25, 2, false]);
  assert.equal(progress.current?.text, "c");
  assert.equal(progress.next?.text, "d");
  const waiting = planProgress(plan([["a", "done"], ["b", "pending"]]))!;
  assert.equal(waiting.current?.text, "b");
  assert.ok(planProgress(plan([["a", "done"]]))!.finished);
  const closed = planProgress(plan([["a", "done"], ["b", "pending"]], true))!;
  assert.ok(closed.finished); assert.equal(closed.current, null);
  assert.equal(planProgress(null), null);
  assert.equal(planProgress(plan([])), null);
});

test("board progress sums live plans; cards without a plan add nothing", () => {
  const board = buildBoard(workers(), 0);
  const totals = boardProgress([...board.needs_you, ...board.working.flatMap(lane => lane.cards)]);
  assert.ok(totals.agents >= 3 && totals.total > totals.done && totals.done > 0);
});

test("flow pieces merge neighbours of one kind and map attention to waiting / idle", () => {
  const t = (m: number) => new Date(Date.UTC(2026, 11, 15, 10, m)).toISOString();
  const segments = [
    { at: t(0), state: "working" as const, attention: "working" as const, tool: "read" as const },
    { at: t(5), state: "working" as const, attention: "working" as const, tool: "read" as const },
    { at: t(10), state: "working" as const, attention: "working" as const, tool: "edit" as const },
    { at: t(20), state: "waiting" as const, attention: "needs_you" as const, tool: null },
    { at: t(30), state: "idle" as const, attention: "review" as const, tool: null },
  ];
  const pieces = flowPieces(segments, Date.parse(t(0)), Date.parse(t(40)));
  assert.deepEqual(pieces.map(piece => [piece.kind, (piece.to - piece.from) / 60000]), [["read", 10], ["edit", 10], ["waiting", 10], ["idle", 10]]);
  const flow = sessionFlow({ segments, started_at: t(0), last_event_at: t(40), attention: "done" }, 0)!;
  assert.equal(flow.pieces[0].from, 0); assert.equal(flow.pieces.at(-1)!.to, 1);
  assert.equal(flow.totals.reduce((sum, total) => sum + total.ms, 0), flow.span);
  assert.equal(durationLabel(95_000), "2m");
});

test("activity view folds seven tool kinds into four working groups", () => {
  const t = (m: number) => new Date(Date.UTC(2026, 11, 15, 10, m)).toISOString();
  const seg = (m: number, tool: "read" | "web" | "command" | "agent" | "other" | "edit") => ({ at: t(m), state: "working" as const, attention: "working" as const, tool });
  const pieces = flowPieces([seg(0, "read"), seg(5, "web"), seg(10, "command"), seg(15, "agent"), seg(20, "other"), seg(25, "edit")], Date.parse(t(0)), Date.parse(t(30)));
  assert.deepEqual(pieces.map(piece => [piece.kind, (piece.to - piece.from) / 60000]), [["read", 10], ["run", 15], ["edit", 5]]);
  assert.ok(flowKinds.length <= 6);
});

test("timeline bars carry an activity view of the same span", () => {
  const board = buildBoard(workers(), 0);
  const cards = [...board.needs_you, ...board.working.flatMap(lane => lane.cards), ...board.done];
  const timeline = buildTimeline(cards, 0, Date.parse(DEMO_NOW), sessionTitle);
  const bar = timeline.bars.find(b => b.flow.length > 1)!;
  assert.ok(bar.flow.every(piece => piece.from >= bar.from - 1e-9 && piece.to <= bar.to + 1e-9));
});

test("the contract accepts plans and details and rejects a malformed plan", () => {
  const snapshot = demoSnapshot("team", "working");
  assert.ok(parseOfficeSnapshot(snapshot).sessions.some(session => session.plan && session.detail));
  const bad = structuredClone(snapshot);
  bad.sessions[0].plan = { ...bad.sessions[0].plan!, steps: [{ text: "x", status: "finished" as never }] };
  assert.throws(() => parseOfficeSnapshot(bad), /office_schema_mismatch/);
});

test("expanded board cards are contained: flex/grid children that can hold long text may shrink", async () => {
  const { readFileSync } = await import("node:fs");
  const css = readFileSync(new URL("../app/board/board.css", import.meta.url), "utf8");
  // A nowrap command or CJK run inside an open <details> must not widen the card into the next column.
  for (const selector of [".board-trail", ".board-details", ".board-verdict-body", ".board-card"]) {
    const rules = css.split("}").filter(rule => new RegExp(`(^|[\\s,])${selector.replace(".", "\\.")}\\s*(,|\\{)`).test(rule));
    assert.ok(rules.some(rule => /min-width:\s*0/.test(rule)), `${selector} needs min-width: 0`);
  }
});
