// node --test <kit>/interactive/interactive.test.mjs   (no browser needed)
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { layoutFlow, G } from "./layout.mjs";
import { prepare, fragment, page } from "./build.mjs";

const load = (n) => JSON.parse(fs.readFileSync(new URL(`./examples/${n}.json`, import.meta.url), "utf8"));
const spec = (nodes, edges, rows = 3) => ({ type: "lane-flow", alt: "x", lanes: ["a", "b", "c"].map((id) => ({ id, title: id })), stages: [{ title: "s", rows }], nodes: nodes.map(([id, lane, row]) => ({ id, lane, row, label: id, detail: ["d"] })), edges: edges.map(([from, to]) => ({ from, to })) });
const segs = (e) => e.points.slice(1).map((p, i) => [e.points[i], p]);
const through = (e, n) => segs(e).some(([p, q]) => Math.max(p[0], q[0]) > n.x && Math.min(p[0], q[0]) < n.x + G.w && Math.max(p[1], q[1]) > n.y && Math.min(p[1], q[1]) < n.y + G.h);

test("every example builds, as a page and as a fragment", () => {
  for (const n of ["lane-flow", "choice", "timebar"]) { assert.match(page(load(n)), /<!DOCTYPE html>/); assert.match(fragment(load(n)), /class="dx"/); }
});
test("no arrow runs through a box it does not belong to", () => {
  const out = layoutFlow(load("lane-flow"));
  for (const e of out.edges) for (const n of out.nodes) if (n.id !== e.from && n.id !== e.to) assert.ok(!through(e, n), `${e.from} → ${e.to} crosses ${n.id}`);
});
test("an arrow goes around a box standing in the way", () => {
  const out = layoutFlow(spec([["p", "a", 0], ["wall", "b", 0], ["q", "c", 0]], [["p", "q"]]));
  assert.ok(!through(out.edges[0], out.nodes[1]));
  assert.ok(out.edges[0].points.length > 2);
});
test("an arrow back up in the same lane does not cross the box between", () => {
  const out = layoutFlow(spec([["p", "a", 0], ["mid", "a", 1], ["q", "a", 2]], [["q", "p"]]));
  assert.ok(!through(out.edges[0], out.nodes[1]));
});
test("mistakes in a spec are named", () => {
  assert.throws(() => layoutFlow(spec([["p", "a", 0], ["q", "a", 0]], [])), /both on a\/0/);
  assert.throws(() => layoutFlow(spec([["p", "a", 9]], [])), /row 9/);
  assert.throws(() => layoutFlow(spec([["p", "a", 0]], [["p", "zz"]])), /unknown end/);
  const c = load("choice"); c.cases[0].ok = 7;
  assert.throws(() => prepare(c), /index of the right option/);
  const f = load("lane-flow"); f.nodes[0].detail = [];
  assert.throws(() => prepare(f), /needs detail/);
});
test("text in a spec cannot close the script tag", () => {
  const f = load("timebar"); f.alt = "</script><script>alert(1)</script>";
  assert.ok(!fragment(f).includes("</script><script>"));
});
