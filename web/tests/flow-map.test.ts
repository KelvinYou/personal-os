// vitest run tests/flow-map.test.ts — /flows workflow map folds flows.json into rows.
import { test } from "vitest";
import assert from "node:assert/strict";
import { buildFlowMap, plainSummary } from "@/lib/flow-map";
import type { FlowGraph } from "@/lib/flows";

const graph: FlowGraph = {
  generated_at: "2026-12-14T00:00:00Z",
  input_hash: "x",
  nodes: [
    { id: "workflow:daily", label: "daily", kind: "workflow", rank: 0, meta: { area: "life", trigger: "manual", skill: "daily-report", summary: "Log the day · trigger: manual" } },
    { id: "workflow:gate", label: "gate", kind: "workflow", rank: 0, meta: { area: "dev", trigger: "hook", summary: "Stop gate" } },
    { id: "workflow:titles", label: "titles", kind: "workflow", rank: 0, meta: { area: "life", trigger: "manual", skill: "t" } },
    { id: "make:today", label: "today", kind: "make-target", rank: 1, meta: {} },
    { id: "make:lint", label: "lint", kind: "make-target", rank: 2, meta: {} },
    { id: "script:a.py", label: "a.py", kind: "script", rank: 3, meta: {} },
    { id: "script:b.py", label: "b.py", kind: "script", rank: 3, meta: {} },
    { id: "path:/data/", label: "/data/", kind: "data-path", rank: 4, meta: {} },
    { id: "path:/web/", label: "/web/", kind: "data-path", rank: 4, meta: {} },
  ],
  edges: [
    { from: "workflow:daily", to: "make:today", kind: "invokes" },
    { from: "make:today", to: "make:lint", kind: "invokes" },
    { from: "make:lint", to: "script:a.py", kind: "invokes" },
    { from: "script:a.py", to: "path:/data/", kind: "reads" },
    { from: "script:a.py", to: "path:/web/", kind: "writes" },
    { from: "workflow:gate", to: "script:b.py", kind: "invokes" },
  ],
};

test("a workflow row lists first-hop commands but every script and data path it reaches", () => {
  const map = buildFlowMap(graph);
  const daily = map.areas[0].pipelines.find((r) => r.label === "daily")!;
  assert.deepEqual(daily.commands, ["today"]);
  assert.deepEqual(daily.scripts, ["a.py"]);
  assert.deepEqual(daily.reads, ["/data/"]);
  assert.deepEqual(daily.writes, ["/web/"]);
  assert.equal(daily.summary, "Log the day");
});

test("life comes first; workflows without scripts go to the skill-only note; hooks keep their trigger", () => {
  const map = buildFlowMap(graph);
  assert.deepEqual(map.areas.map((a) => a.area), ["life", "dev"]);
  assert.deepEqual(map.areas[0].skillOnly.map((r) => r.label), ["titles"]);
  const gate = map.areas[1].pipelines[0];
  assert.equal(gate.trigger, "hook");
  assert.deepEqual(gate.commands, []);
  assert.deepEqual(gate.scripts, ["b.py"]);
  assert.equal(map.totals.workflows, 3);
});

test("plainSummary drops the trigger/skill tail and tolerates missing values", () => {
  assert.equal(plainSummary("A · trigger: manual · skill: x"), "A");
  assert.equal(plainSummary(undefined), "");
});

test("layout keeps chips inside their column and rows from overlapping", async () => {
  const { COL, layoutRows, wrap } = await import("@/lib/flow-map-layout");
  const map = buildFlowMap(graph);
  const rows = [...map.areas[0].pipelines, ...map.areas[1].pipelines];
  const { rows: laid } = layoutRows(rows);
  for (let i = 1; i < laid.length; i++) assert.ok(laid[i].y >= laid[i - 1].y + laid[i - 1].h);
  for (const l of laid) {
    for (const c of l.cmdChips) assert.ok(c.x + c.w <= COL.cmd.x + COL.cmd.w);
    for (const c of l.dataChips) assert.ok(c.x + c.w <= COL.data.x + COL.data.w);
  }
  assert.equal(wrap("one two three four five six seven eight nine ten eleven", 60, 2).length, 2);
});

test("unreached lists only nodes no workflow reaches, grouped by flow group, then directory, then kind", async () => {
  const { unreachedGroups } = await import("@/lib/flow-map");
  const g: FlowGraph = {
    ...graph,
    nodes: [
      ...graph.nodes,
      { id: "script:lib/x.py", label: "lib/x.py", kind: "script", rank: 3, meta: {} },
      { id: "script:tool.py", label: "tool.py", kind: "script", rank: 3, meta: {} },
      { id: "script:w.py", label: "w.py", kind: "script", group: "wealth", rank: 3, meta: {} },
      { id: "make:orphan", label: "orphan", kind: "make-target", rank: 1, meta: {} },
    ],
    edges: [...graph.edges, { from: "make:orphan", to: "script:tool.py", kind: "invokes" }],
  };
  const groups = Object.fromEntries(unreachedGroups(g).map((x) => [x.name, x.nodes.map((n) => n.id)]));
  assert.deepEqual(groups, {
    "scripts/lib/": ["script:lib/x.py"],
    "scripts/": ["script:tool.py"],
    wealth: ["script:w.py"],
    "make 命令": ["make:orphan"],
  });
});
