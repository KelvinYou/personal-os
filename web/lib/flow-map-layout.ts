// Pure layout for the animated /flows workflow map SVG. Positions are derived
// here from WorkflowRow content and never stored in flows.json.
import type { WorkflowRow } from "@/lib/flow-map";

export const MAP_W = 1200;
export const HEADER_H = 64;
export const PANEL_PAD = 22;

// Columns (x ranges inside the panel)
export const COL = {
  trigger: { cx: 62, r: 28 },
  node: { x: 132, w: 340 },
  cmd: { x: 528, w: 276 },
  data: { x: 862, w: 312 },
} as const;

const MONO_CHAR = 6.8; // 11px Menlo
const SANS_CHAR = 6.3; // 12px Avenir, latin text
const CHIP_H = 24;
const CHIP_GAP = 6;
const SUB_LINE = 16;

export interface Chip { text: string; x: number; y: number; w: number; tone: "cmd" | "read" | "write" | "more"; full?: string; /** flows.json node id, for click-to-trace */ nodeId?: string }
export interface RowLayout {
  row: WorkflowRow;
  y: number;       // top of the row
  h: number;
  cy: number;      // centre line the flow rides on
  node: { h: number; sub: string[] };
  cmdChips: Chip[];
  scriptsY: number | null;
  dataChips: Chip[];
}

export function chipWidth(text: string, withIcon: boolean): number {
  return Math.round(text.length * MONO_CHAR + (withIcon ? 34 : 18));
}

/** Greedy word wrap by estimated width; at most `max` lines, last one ellipsised. */
export function wrap(text: string, width: number, max = 2): string[] {
  const per = Math.max(8, Math.floor(width / SANS_CHAR));
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (next.length <= per) { line = next; continue; }
    if (line) lines.push(line);
    line = word;
  }
  if (line) lines.push(line);
  if (lines.length > max) {
    const kept = lines.slice(0, max);
    kept[max - 1] = `${kept[max - 1].slice(0, per - 1).trimEnd()}…`;
    return kept;
  }
  return lines;
}

/** Flow chips left to right, wrapping inside `width`; returns chips with relative y. */
export function flowChips(items: { text: string; tone: Chip["tone"]; icon: boolean; full?: string; nodeId?: string }[], width: number, maxRows = 3): { chips: Chip[]; h: number } {
  const chips: Chip[] = [];
  let x = 0, y = 0, rows = 1;
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const w = Math.min(chipWidth(it.text, it.icon), width);
    if (x > 0 && x + w > width) {
      if (rows === maxRows) {
        const rest = items.slice(i);
        chips.push({ text: `+${rest.length}`, x, y, w: 40, tone: "more", full: rest.map(r => r.full ?? r.text).join("\n") });
        // keep the overflow chip inside the column
        if (x + 40 > width) { chips[chips.length - 1].x = 0; chips[chips.length - 1].y = y + CHIP_H + CHIP_GAP; rows++; }
        break;
      }
      x = 0; y += CHIP_H + CHIP_GAP; rows++;
    }
    chips.push({ text: it.text, x, y, w, tone: it.tone, full: it.full, nodeId: it.nodeId });
    x += w + CHIP_GAP;
  }
  return { chips, h: chips.length ? rows * CHIP_H + (rows - 1) * CHIP_GAP : 0 };
}

export function layoutRows(rows: WorkflowRow[], top = HEADER_H): { rows: RowLayout[]; height: number } {
  const out: RowLayout[] = [];
  let y = top;
  for (const row of rows) {
    const sub = row.summary ? wrap(row.summary, COL.node.w - 64) : [];
    const nodeH = 20 + 22 + sub.length * SUB_LINE + (row.skill ? 20 : 0) + 4;

    const cmd = flowChips(row.commands.map(c => ({ text: `make ${c}`, tone: "cmd" as const, icon: false, nodeId: `make:${c}` })), COL.cmd.w);
    const cmdH = 18 + Math.max(cmd.h, CHIP_H) + (row.scripts.length ? 20 : 0);

    const data = flowChips([
      ...row.writes.map(p => ({ text: p, tone: "write" as const, icon: true, full: `写 ${p}`, nodeId: `path:${p}` })),
      ...row.reads.map(p => ({ text: p, tone: "read" as const, icon: true, full: `读 ${p}`, nodeId: `path:${p}` })),
    ], COL.data.w);
    const dataH = 18 + Math.max(data.h, CHIP_H);

    const h = Math.max(nodeH, cmdH, dataH, 64);
    const cy = y + h / 2;
    const cmdTop = cy - cmdH / 2 + 18;
    const dataTop = cy - dataH / 2 + 18;
    out.push({
      row, y, h, cy,
      node: { h: nodeH, sub },
      cmdChips: cmd.chips.map(c => ({ ...c, x: c.x + COL.cmd.x, y: c.y + cmdTop })),
      scriptsY: row.scripts.length ? cmdTop + Math.max(cmd.h, CHIP_H) + 15 : null,
      dataChips: data.chips.map(c => ({ ...c, x: c.x + COL.data.x, y: c.y + dataTop })),
    });
    y += h + 22;
  }
  return { rows: out, height: y - 22 + PANEL_PAD };
}
