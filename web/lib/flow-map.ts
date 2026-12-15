// Reader-sized view of flows.json for the /flows "workflow map".
// flows.json stays the canonical model; this only folds the 291-node graph
// into one row per workflow: trigger → workflow → commands → data.
import type { FlowGraph, FlowNode } from "@/lib/flows";

export type Trigger = "manual" | "schedule" | "hook";

export interface WorkflowRow {
  id: string;
  label: string;
  area: string;
  trigger: Trigger;
  skill: string | null;
  summary: string;
  /** make targets the workflow calls directly (first hop only) */
  commands: string[];
  /** every script reached through those commands, sorted */
  scripts: string[];
  reads: string[];
  writes: string[];
}

export interface UnreachedGroup {
  /** `# flow:` group, else the script's directory, else the node kind */
  name: string;
  nodes: { id: string; label: string; kind: FlowNode["kind"] }[];
}

export interface FlowMap {
  areas: { area: string; pipelines: WorkflowRow[]; skillOnly: WorkflowRow[] }[];
  /** Nodes no workflow reaches by following edges forward from it. */
  unreached: UnreachedGroup[];
  totals: { workflows: number; commands: number; scripts: number; data: number };
}

const AREA_ORDER = ["life", "dev"];

/** "Brain dump … · trigger: manual · skill: x" → "Brain dump …" */
export function plainSummary(summary: unknown): string {
  return typeof summary === "string" ? summary.split(" · ")[0].trim() : "";
}

function asTrigger(value: unknown): Trigger {
  return value === "schedule" || value === "hook" ? value : "manual";
}

export function buildFlowMap(graph: FlowGraph): FlowMap {
  const byId = new Map(graph.nodes.map((n) => [n.id, n]));
  const out = new Map<string, typeof graph.edges>();
  for (const e of graph.edges) {
    const list = out.get(e.from) ?? [];
    list.push(e);
    out.set(e.from, list);
  }

  const rows: WorkflowRow[] = [];
  for (const wf of graph.nodes.filter((n) => n.kind === "workflow")) {
    const commands: string[] = [];
    const scripts = new Set<string>();
    const reads = new Set<string>();
    const writes = new Set<string>();
    const seen = new Set<string>([wf.id]);
    const stack = [wf.id];
    while (stack.length) {
      const from = stack.pop()!;
      for (const e of out.get(from) ?? []) {
        const to = byId.get(e.to);
        if (!to) continue;
        if (from === wf.id && to.kind === "make-target") commands.push(to.label);
        if (to.kind === "data-path") {
          (e.kind === "writes" ? writes : reads).add(to.label.replace(/^path:/, ""));
          continue; // data is a sink: never walk past it
        }
        if (seen.has(to.id)) continue;
        seen.add(to.id);
        if (to.kind === "script") scripts.add(to.label);
        stack.push(to.id);
      }
    }
    for (const w of writes) reads.delete(w);
    rows.push({
      id: wf.id,
      label: wf.label,
      area: String(wf.meta.area ?? "other"),
      trigger: asTrigger(wf.meta.trigger),
      skill: typeof wf.meta.skill === "string" ? wf.meta.skill : null,
      summary: plainSummary(wf.meta.summary),
      commands: [...new Set(commands)].sort(),
      scripts: [...scripts].sort(),
      reads: [...reads].sort(),
      writes: [...writes].sort(),
    });
  }

  const areaNames = [...new Set(rows.map((r) => r.area))].sort(
    (a, b) => rank(a) - rank(b) || a.localeCompare(b),
  );
  const isPipeline = (r: WorkflowRow) => r.commands.length + r.scripts.length > 0;
  const kindCount = (k: FlowNode["kind"]) => graph.nodes.filter((n) => n.kind === k).length;

  return {
    areas: areaNames.map((area) => {
      const inArea = rows.filter((r) => r.area === area);
      return {
        area,
        pipelines: inArea.filter(isPipeline),
        skillOnly: inArea.filter((r) => !isPipeline(r)),
      };
    }),
    unreached: unreachedGroups(graph),
    totals: {
      workflows: rows.length,
      commands: kindCount("make-target"),
      scripts: kindCount("script"),
      data: kindCount("data-path"),
    },
  };
}

function rank(area: string): number {
  const i = AREA_ORDER.indexOf(area);
  return i === -1 ? AREA_ORDER.length : i;
}

const KIND_GROUP: Record<FlowNode["kind"], string> = {
  workflow: "workflow",
  "make-target": "make 命令",
  script: "scripts/",
  "data-path": "数据",
  submodule: "submodule",
};

/**
 * Everything the workflow map cannot show: not reachable from any workflow
 * along edges as stored (invokes / depends-on / reads / writes all point away
 * from the runner). Imported lib modules land here too — they are called,
 * just not through a Makefile edge the graph can see.
 */
export function unreachedGroups(graph: FlowGraph): UnreachedGroup[] {
  const out = new Map<string, string[]>();
  for (const e of graph.edges) {
    const list = out.get(e.from) ?? [];
    list.push(e.to);
    out.set(e.from, list);
  }
  const stack = graph.nodes.filter((n) => n.kind === "workflow").map((n) => n.id);
  const seen = new Set(stack);
  while (stack.length) {
    for (const to of out.get(stack.pop()!) ?? []) {
      if (seen.has(to)) continue;
      seen.add(to);
      stack.push(to);
    }
  }

  const groups = new Map<string, UnreachedGroup["nodes"]>();
  for (const n of graph.nodes) {
    if (seen.has(n.id)) continue;
    const dir = n.kind === "script" && n.label.includes("/") ? `scripts/${n.label.slice(0, n.label.lastIndexOf("/") + 1)}` : null;
    const name = n.group ?? dir ?? KIND_GROUP[n.kind];
    const list = groups.get(name) ?? [];
    list.push({ id: n.id, label: n.label, kind: n.kind });
    groups.set(name, list);
  }
  return [...groups]
    .map(([name, nodes]) => ({ name, nodes: nodes.sort((a, b) => a.label.localeCompare(b.label)) }))
    .sort((a, b) => b.nodes.length - a.nodes.length || a.name.localeCompare(b.name));
}
