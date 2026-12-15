"use client";

import { useMemo } from "react";
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  type Edge,
  type Node,
} from "reactflow";
import "reactflow/dist/style.css";
import { X } from "lucide-react";
import { IconButton } from "@astryxdesign/core/IconButton";
import type { FlowEdge, FlowGraph, FlowNode } from "@/lib/flows";
import { impactRole, traceImpact, type Impact, type ImpactRole } from "@/lib/flow-impact";

const KIND_LABEL: Record<FlowNode["kind"], string> = {
  workflow: "workflow",
  "make-target": "make",
  script: "script",
  "data-path": "data",
  submodule: "submodule",
};

const KIND_SHAPE: Record<FlowNode["kind"], string> = {
  workflow: "rounded-lg font-semibold",
  "make-target": "rounded-md",
  script: "rounded-md",
  "data-path": "rounded-full",
  submodule: "rounded-md border-2 border-dashed",
};

// Categorical series slots reused from the dashboard's chart palette
// (--series-* in globals.css) — stable across light/dark since they're CSS vars.
const GROUP_COLORS = ["var(--series-1)", "var(--series-2)", "var(--series-3)", "var(--series-4)"];

function colorForGroup(group: string | null | undefined, groupIndex: Map<string, number>): string {
  if (!group) return "var(--color-text-secondary)";
  const idx = groupIndex.get(group) ?? 0;
  return GROUP_COLORS[idx % GROUP_COLORS.length];
}

// Impact focus: selecting a node re-lays out only it and its traced
// upstream/downstream, so the path is readable instead of a few lit boxes
// scattered through ~9000px-tall rank columns. Colours reuse the chart
// series slots.
const ROLE_RING: Record<ImpactRole, string> = {
  selected: "var(--color-text-primary)",
  upstream: "var(--series-1)",
  downstream: "var(--series-3)",
  both: "var(--series-2)",
};

function focusNodes(all: FlowNode[], impact: Impact, selectedId: string): Node[] {
  const traced = all.filter((n) => impactRole(impact, selectedId, n.id) !== null);
  return layout(traced).map((n) => {
    const role = impactRole(impact, selectedId, n.id)!;
    return { ...n, style: { ...n.style, borderColor: ROLE_RING[role], borderWidth: 2 } };
  });
}

function focusEdges(base: Edge[], impact: Impact): Edge[] {
  return base
    .filter((_, i) => impact.edges.has(i))
    .map((e) => ({ ...e, animated: true, style: { stroke: "var(--color-text-primary)", strokeWidth: 1.5 } }));
}

const RANK_COL_WIDTH = 260;
const ROW_HEIGHT = 64;

function layout(nodes: FlowNode[]): Node[] {
  const byRank = new Map<number, FlowNode[]>();
  for (const n of nodes) {
    const bucket = byRank.get(n.rank) ?? [];
    bucket.push(n);
    byRank.set(n.rank, bucket);
  }
  const groupIndex = new Map<string, number>();
  for (const n of nodes) {
    if (n.group && !groupIndex.has(n.group)) groupIndex.set(n.group, groupIndex.size);
  }

  const out: Node[] = [];
  for (const [rank, bucket] of byRank) {
    bucket.forEach((n, row) => {
      const color = colorForGroup(n.group, groupIndex);
      out.push({
        id: n.id,
        position: { x: rank * RANK_COL_WIDTH, y: row * ROW_HEIGHT },
        data: { label: n.label, node: n },
        className: `${KIND_SHAPE[n.kind]} border bg-card px-3 py-2 text-xs text-card-foreground`,
        style: {
          borderColor: color,
          borderWidth: n.kind === "submodule" ? 2 : 1,
        },
      });
    });
  }
  return out;
}

function toEdges(edges: FlowEdge[]): Edge[] {
  return edges.map((e, i) => ({
    id: `${e.from}->${e.to}-${i}`,
    source: e.from,
    target: e.to,
    label: e.kind,
    animated: e.kind === "invokes",
    style: { stroke: "var(--color-border)" },
    labelStyle: { fill: "var(--color-text-secondary)", fontSize: 10 },
    labelBgStyle: { fill: "var(--color-background-card)" },
  }));
}

/**
 * Controlled: the caller owns which node is in focus. No focus → every node in
 * rank columns; a focus → only that node and its traced up/downstream.
 */
export function FlowGraphView({
  graph,
  focusId,
  onFocus,
  height = "h-[70vh]",
}: {
  graph: FlowGraph;
  focusId: string | null;
  onFocus: (id: string | null) => void;
  height?: string;
}) {
  const nodeById = useMemo(() => new Map(graph.nodes.map((n) => [n.id, n])), [graph.nodes]);
  const selected = focusId ? nodeById.get(focusId) ?? null : null;
  const baseNodes = useMemo(() => layout(graph.nodes), [graph.nodes]);
  const baseEdges = useMemo(() => toEdges(graph.edges), [graph.edges]);
  const impact = useMemo(
    () => (selected ? traceImpact(graph.edges, selected.id) : null),
    [selected, graph.edges],
  );
  const nodes = useMemo(
    () => (impact && selected ? focusNodes(graph.nodes, impact, selected.id) : baseNodes),
    [baseNodes, graph.nodes, impact, selected],
  );
  const edges = useMemo(
    () => (impact ? focusEdges(baseEdges, impact) : baseEdges),
    [baseEdges, impact],
  );
  const affected = useMemo(() => {
    if (!impact) return null;
    const pick = (ids: Set<string>, kind: FlowNode["kind"]) =>
      [...ids].map((id) => nodeById.get(id)).filter((n): n is FlowNode => n?.kind === kind);
    return {
      triggers: pick(impact.upstream, "workflow"),
      data: pick(impact.downstream, "data-path"),
    };
  }, [impact, nodeById]);

  const related = useMemo(() => {
    if (!selected) return null;
    const reads = graph.edges.filter((e) => e.from === selected.id && e.kind === "reads");
    const writes = graph.edges.filter((e) => e.from === selected.id && e.kind === "writes");
    const invokedBy = graph.edges.filter((e) => e.to === selected.id && e.kind === "invokes");
    const invokes = graph.edges.filter((e) => e.from === selected.id && e.kind === "invokes");
    return { reads, writes, invokedBy, invokes };
  }, [selected, graph.edges]);

  return (
    <div className="flex w-full flex-col gap-3 lg:flex-row">
      <div className={`relative ${selected && nodes.length <= 3 ? "h-48" : height} min-w-0 flex-1 overflow-hidden rounded-xl border`}>
      <ReactFlow
        // Remount per focus so the fitView prop re-fits the new node set.
        key={selected?.id ?? "all"}
        nodes={nodes}
        edges={edges}
        fitView
        proOptions={{ hideAttribution: true }}
        onNodeClick={(_, node) => onFocus(node.id)}
        onPaneClick={() => onFocus(null)}
      >
        <Background />
        <Controls />
        <MiniMap
          nodeColor={() => "var(--color-text-secondary)"}
          maskColor="rgba(0,0,0,0.08)"
          pannable
          zoomable
        />
      </ReactFlow>
      </div>

      {selected && (
        <aside className="w-full shrink-0 self-start rounded-lg border bg-card p-4 text-xs lg:w-72" aria-label="Node details">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[11px] text-muted-foreground">
              {KIND_LABEL[selected.kind]}
            </span>
            <IconButton
              label="Close node details"
              variant="ghost"
              size="sm"
              icon={<X size={14} aria-hidden="true" />}
              onClick={() => onFocus(null)}
            />
          </div>
          <div className="mt-1 break-all font-medium text-foreground">{selected.label}</div>
          {selected.group && (
            <div className="mt-1 text-muted-foreground">flow group: {selected.group}</div>
          )}
          {typeof selected.meta?.summary === "string" && selected.meta.summary && (
            <p className="mt-2 text-muted-foreground">{selected.meta.summary}</p>
          )}
          {impact && affected && (
            <div className="mt-3 rounded-md border p-2 text-muted-foreground" data-testid="flow-impact">
              <div>
                <span style={{ color: ROLE_RING.upstream ?? undefined }}>上游 {impact.upstream.size}</span>
                {" · "}
                <span style={{ color: ROLE_RING.downstream ?? undefined }}>下游 {impact.downstream.size}</span>
              </div>
              {affected.triggers.length > 0 && (
                <div className="mt-1 break-all">
                  由这些 workflow 触发：{affected.triggers.map((n) => n.label).join(", ")}
                </div>
              )}
              {affected.data.length > 0 && (
                <div className="mt-1 break-all">
                  改动会影响的数据：{affected.data.map((n) => n.label).join(", ")}
                </div>
              )}
            </div>
          )}
          {related && (
            <div className="mt-3 space-y-1 text-muted-foreground">
              {related.invokedBy.length > 0 && (
                <div>invoked by: {related.invokedBy.map((e) => e.from).join(", ")}</div>
              )}
              {related.invokes.length > 0 && (
                <div>invokes: {related.invokes.map((e) => e.to).join(", ")}</div>
              )}
              {related.reads.length > 0 && (
                <div>reads: {related.reads.map((e) => e.to.replace("path:", "")).join(", ")}</div>
              )}
              {related.writes.length > 0 && (
                <div>writes: {related.writes.map((e) => e.to.replace("path:", "")).join(", ")}</div>
              )}
            </div>
          )}
        </aside>
      )}
    </div>
  );
}
