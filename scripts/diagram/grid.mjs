// Expand a grid flow spec into the panels/nodes/edges the kit renders: write nodes by (col,row), the
// router draws orthogonal connectors that never share a line. Use it for flowcharts (branches, merges, loops).
//   spec.nodes:  [{id, col, row, icon, label, sub, hue?}]   icon "decision" draws a diamond
//   spec.edges:  [{from, to, label?, route?}]                route: "over"|"under"|"hv"|"vhv"|"vh"|"hvh" (default is chosen)
//   spec.groups: [{title, hue, col0, col1, row0, row1}]      lane-style panel around a block of cells
//   spec.grid:   {w, dy, x0}                                 optional overrides (canvas width, row pitch)
// Phase = longest-path layer, so parallel branches animate together; a back edge (loop) plays last.
const ICON = { decision: [64, 52] };
const PORT = 24, LD = 86;
export function expandGrid(spec) {
  if (!spec.nodes?.some((n) => n.col != null)) return spec;
  const W = spec.grid?.w ?? 1000, DY = spec.grid?.dy ?? 250;
  const cols = Math.max(...spec.nodes.map((n) => n.col)) + 1, rows = Math.max(...spec.nodes.map((n) => n.row)) + 1;
  const DX = cols === 1 ? 0 : Math.min(250, (W - 260) / (cols - 1)), X0 = W / 2 - ((cols - 1) * DX) / 2, Y0 = spec.grid?.y0 ?? 150;
  const nodes = spec.nodes.map((n) => {
    const [hw, ht] = ICON[n.icon] || [n.hw ?? 60, n.ht ?? 55];
    const sub = [].concat(n.sub || []);
    return { labelDy: LD, labelSize: 22, subSize: 18, ...n, sub, x: Math.round(X0 + n.col * DX), y: Y0 + n.row * DY, _hw: hw, _ht: ht, _bot: LD + 12 + (sub.length ? 27 + 23 * (sub.length - 1) : 0) };
  });
  const by = Object.fromEntries(nodes.map((n) => [n.id, n]));

  // layers: longest path over the DAG left after dropping back edges found by DFS
  const out = {}; (spec.edges || []).forEach((e) => (out[e.from] ||= []).push(e));
  const state = {}, back = new Set();
  const dfs = (id) => { state[id] = 1; for (const e of out[id] || []) { if (state[e.to] === 1) back.add(e); else if (!state[e.to]) dfs(e.to); } state[id] = 2; };
  nodes.forEach((n) => !state[n.id] && dfs(n.id));
  const layer = {}; nodes.forEach((n) => (layer[n.id] = 0));
  for (let i = 0; i < nodes.length; i++) for (const e of spec.edges || []) if (!back.has(e)) layer[e.to] = Math.max(layer[e.to], layer[e.from] + 1);
  const last = Math.max(...Object.values(layer));
  nodes.forEach((n) => { n.step = layer[n.id] + 1; n.phase = layer[n.id] + 0.5; });

  // connectors
  const edges = (spec.edges || []).map((e) => ({ ...e, id: e.id ?? `${e.from}-${e.to}` }));
  const portIdx = {}, portN = {};
  const side = (e) => {
    const a = by[e.from], b = by[e.to], dc = b.col - a.col, dr = b.row - a.row;
    let r = e.route;
    if (!r) r = dr === 0 ? (Math.abs(dc) === 1 ? "h" : "over") : dc === 0 ? "v" : "vhv";
    return { r, dc, dr };
  };
  edges.forEach((e) => { e._s = side(e); const k = (n, s) => `${n}:${s}`; const a = by[e.from], b = by[e.to];
    const [sa, sb] = { h: [e._s.dc > 0 ? "R" : "L", e._s.dc > 0 ? "L" : "R"], v: [e._s.dr > 0 ? "B" : "T", e._s.dr > 0 ? "T" : "B"], vhv: [e._s.dr > 0 ? "B" : "T", e._s.dr > 0 ? "T" : "B"],
      over: ["T", "T"], under: ["B", "B"], hvh: [e._s.dc > 0 ? "R" : "L", e._s.dc > 0 ? "L" : "R"], hv: [e._s.dc > 0 ? "R" : "L", e._s.dr > 0 ? "T" : "B"], vh: [e._s.dr > 0 ? "B" : "T", e._s.dc > 0 ? "L" : "R"] }[e._s.r];
    e._p = [sa, sb]; (portN[k(a.id, sa)] ||= []).push([e, "a"]); (portN[k(b.id, sb)] ||= []).push([e, "b"]);
  });
  for (const list of Object.values(portN)) { // spread edges that share a node side
    const n = list.length; list.sort((p, q) => { const o = (x) => (x[1] === "a" ? by[x[0].to] : by[x[0].from]); const A = o(p), B = o(q); return A.x - B.x || A.y - B.y; });
    list.forEach(([e, end], i) => (e["_o" + end] = (i - (n - 1) / 2) * PORT));
  }
  const pt = (n, s, o) => ({ T: [n.x + o, n.y - n._ht - 14], B: [n.x + o, n.y + n._bot + 6], L: [n.x - n._hw - 14, n.y + o], R: [n.x + n._hw + 14, n.y + o] })[s];
  const lanes = {}; // nesting heights for over/under arcs
  for (const e of edges) {
    const a = by[e.from], b = by[e.to], [sa, sb] = e._p, A = pt(a, sa, e._oa ?? 0), B = pt(b, sb, e._ob ?? 0), r = e._s.r;
    const gapY = (n0, n1) => { const [u, l] = n0.y <= n1.y ? [n0, n1] : [n1, n0]; return (u.y + u._bot + l.y - l._ht) / 2; }; // middle of the gap between the upper node text and the lower node icon
    if (back.has(e)) e.phase = last + 1.5; else e.phase = layer[e.to] + 0.5;
    if (e.path) { /* explicit */ }
    else if (r === "h") e.path = Math.abs(A[1] - B[1]) < 1 ? `M${A[0]},${A[1]} L${B[0]},${B[1]}` : `M${A[0]},${A[1]} H${(A[0] + B[0]) / 2} V${B[1]} H${B[0]}`;
    else if (r === "v") e.path = Math.abs(A[0] - B[0]) < 1 ? `M${A[0]},${A[1]} L${B[0]},${B[1]}` : `M${A[0]},${A[1]} V${(A[1] + B[1]) / 2} H${B[0]} V${B[1]}`; // offset ports: jog instead of a slanted line
    else if (r === "hv") e.path = `M${A[0]},${A[1]} H${B[0]} V${B[1]}`;
    else if (r === "hvh") e.path = `M${A[0]},${A[1]} H${(A[0] + B[0]) / 2} V${B[1]} H${B[0]}`;
    else if (r === "vh") e.path = `M${A[0]},${A[1]} V${B[1]} H${B[0]}`;
    else if (r === "vhv") { const y = gapY(a, b) + (e._oa ?? 0) * 0.5; e.path = `M${A[0]},${A[1]} V${y} H${B[0]} V${B[1]}`; }
    else { const k = `${r}:${a.row}`; lanes[k] = (lanes[k] || 0) + 1; // over/under arcs: nested tracks per row so arcs never share a line
      const y = r === "over" ? a.y - a._ht - 14 - lanes[k] * 26 : a.y + a._bot + 6 + lanes[k] * 26;
      e.path = `M${A[0]},${A[1]} V${y} H${B[0]} V${B[1]}`; }
    if (e.label && r === "h" && Math.abs(A[1] - B[1]) < 1) e.labelAt = [(A[0] + B[0]) / 2, A[1] - 14, "middle"]; // centred above a straight horizontal hop
    else if (e.label) { const m = e.path.match(/^M([\d.-]+),([\d.-]+) ([VHL])([\d.-]+)(?:,([\d.-]+))?/); const sx = +m[1], sy = +m[2];
      const vert = m[3] === "V" || (m[3] === "L" && Math.abs(+m[4] - sx) < 1); const toY = m[3] === "V" ? +m[4] : +m[5], toX = m[3] === "H" ? +m[4] : +m[4];
      if (vert) e.labelAt = [sx + 14, sy + (toY > sy ? 34 : -14), "start"]; else e.labelAt = [sx + (toX > sx ? 14 : -14), sy - 12, toX > sx ? "start" : "end"]; }
    if (e.labelAt && (e.labelDx || e.labelDy || e.labelAnchor)) e.labelAt = [e.labelAt[0] + (e.labelDx || 0), e.labelAt[1] + (e.labelDy || 0), e.labelAnchor || e.labelAt[2]]; // hand nudge for crowded labels
    delete e._s; delete e._p; delete e._oa; delete e._ob;
  }

  // groups -> panels
  const panels = (spec.groups || []).map((g) => {
    const x = Math.round(X0 + g.col0 * DX - Math.max(DX, 230) / 2) + 10, w = Math.round((g.col1 - g.col0) * DX + Math.max(DX, 230)) - 20;
    const y = Y0 + g.row0 * DY - 135, h = (g.row1 - g.row0) * DY + 135 + 190;
    return { title: g.title, hue: g.hue || "blue", x: Math.max(30, x), y, w, h };
  });
  const { groups, grid, ...rest } = spec;
  const H = Y0 + (rows - 1) * DY + 260;
  return { ...rest, canvas: { w: W, h: H, ...(spec.canvas || {}) }, panels: [...(spec.panels || []), ...panels], nodes, edges };
}
