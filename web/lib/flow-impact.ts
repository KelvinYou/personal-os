// Impact tracing for the /flows pipeline graph: given one node, which nodes
// run or feed data *before* it (upstream) and which it can affect *after* it
// (downstream). Edge kinds point in different directions in flows.json, so
// each is normalised to "a precedes b" first — the same table as
// scripts/lib/flows/graph.py _PRECEDES_FROM_EDGE. Keep the two in step.
import type { FlowEdge, FlowEdgeKind } from "@/lib/flows";

const PRECEDES: Record<FlowEdgeKind, (e: FlowEdge) => [string, string]> = {
  "depends-on": (e) => [e.to, e.from], // dep runs before the target
  invokes: (e) => [e.from, e.to], // invoker before invoked
  reads: (e) => [e.to, e.from], // data before the script reading it
  writes: (e) => [e.from, e.to], // script before the data it writes
  provides: (e) => [e.from, e.to], // submodule before the consuming script
};

export type ImpactRole = "selected" | "upstream" | "downstream" | "both";

export interface Impact {
  upstream: Set<string>;
  downstream: Set<string>;
  /** Indexes into the input edge array that lie on a traced path. */
  edges: Set<number>;
}

function walk(
  start: string,
  adj: Map<string, Array<{ next: string; edge: number }>>,
  seen: Set<string>,
  edges: Set<number>,
) {
  const queue = [start];
  while (queue.length) {
    const cur = queue.shift()!;
    for (const { next, edge } of adj.get(cur) ?? []) {
      edges.add(edge);
      if (next === start || seen.has(next)) continue;
      seen.add(next);
      queue.push(next);
    }
  }
}

export function traceImpact(edges: FlowEdge[], nodeId: string): Impact {
  const forward = new Map<string, Array<{ next: string; edge: number }>>();
  const backward = new Map<string, Array<{ next: string; edge: number }>>();
  edges.forEach((e, i) => {
    const fn = PRECEDES[e.kind];
    if (!fn) return;
    const [a, b] = fn(e);
    if (!forward.has(a)) forward.set(a, []);
    if (!backward.has(b)) backward.set(b, []);
    forward.get(a)!.push({ next: b, edge: i });
    backward.get(b)!.push({ next: a, edge: i });
  });

  const upstream = new Set<string>();
  const downstream = new Set<string>();
  const onPath = new Set<number>();
  walk(nodeId, backward, upstream, onPath);
  walk(nodeId, forward, downstream, onPath);
  return { upstream, downstream, edges: onPath };
}

export function impactRole(impact: Impact, selectedId: string, nodeId: string): ImpactRole | null {
  if (nodeId === selectedId) return "selected";
  const up = impact.upstream.has(nodeId);
  const down = impact.downstream.has(nodeId);
  if (up && down) return "both";
  if (up) return "upstream";
  if (down) return "downstream";
  return null;
}
