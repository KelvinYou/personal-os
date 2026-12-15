// vitest run tests/flow-impact.test.ts — /flows pipeline graph upstream/downstream tracing.
import { test } from "vitest";
import assert from "node:assert/strict";
import { impactRole, traceImpact } from "@/lib/flow-impact";
import type { FlowEdge } from "@/lib/flows";

// workflow:daily → make:today → script:a.py ; a.py reads /in/ and writes /mid/ ;
// script:b.py reads /mid/ and writes /out/ ; make:report depends-on make:today ;
// submodule:x provides script:b.py ; script:c.py is unrelated.
const edges: FlowEdge[] = [
  { from: "workflow:daily", to: "make:today", kind: "invokes" },
  { from: "make:today", to: "script:a.py", kind: "invokes" },
  { from: "script:a.py", to: "path:/in/", kind: "reads" },
  { from: "script:a.py", to: "path:/mid/", kind: "writes" },
  { from: "script:b.py", to: "path:/mid/", kind: "reads" },
  { from: "script:b.py", to: "path:/out/", kind: "writes" },
  { from: "make:report", to: "make:today", kind: "depends-on" },
  { from: "submodule:x", to: "script:b.py", kind: "provides" },
  { from: "script:c.py", to: "path:/other/", kind: "writes" },
];

const sorted = (s: Set<string>) => [...s].sort();

test("a data path's downstream follows readers and what they write", () => {
  const impact = traceImpact(edges, "path:/mid/");
  assert.deepEqual(sorted(impact.downstream), ["path:/out/", "script:b.py"]);
  assert.deepEqual(sorted(impact.upstream), [
    "make:today",
    "path:/in/",
    "script:a.py",
    "workflow:daily",
  ]);
});

test("depends-on: the dependency runs first, so the dependent target is downstream", () => {
  const impact = traceImpact(edges, "make:today");
  assert.ok(impact.downstream.has("make:report"));
  assert.ok(!impact.upstream.has("make:report"));
  assert.ok(impact.upstream.has("workflow:daily"));
});

test("provides: the submodule is upstream of the script it feeds", () => {
  const impact = traceImpact(edges, "script:b.py");
  assert.ok(impact.upstream.has("submodule:x"));
  assert.ok(!impact.upstream.has("script:c.py") && !impact.downstream.has("script:c.py"));
});

test("only edges on a traced path are marked", () => {
  const impact = traceImpact(edges, "path:/mid/");
  assert.ok(impact.edges.has(4)); // b.py reads /mid/
  assert.ok(impact.edges.has(0)); // workflow → make, two hops upstream
  assert.ok(!impact.edges.has(8)); // unrelated c.py
  assert.ok(!impact.edges.has(7)); // submodule feeds b.py, which is not upstream of /mid/
});

test("a script that reads and writes the same path terminates and marks the path both ways", () => {
  const cyclic: FlowEdge[] = [
    { from: "script:archive.py", to: "path:/log/", kind: "reads" },
    { from: "script:archive.py", to: "path:/log/", kind: "writes" },
  ];
  const impact = traceImpact(cyclic, "script:archive.py");
  assert.equal(impactRole(impact, "script:archive.py", "path:/log/"), "both");
  assert.equal(impactRole(impact, "script:archive.py", "script:archive.py"), "selected");
  assert.equal(impactRole(impact, "script:archive.py", "path:/nope/"), null);
});
