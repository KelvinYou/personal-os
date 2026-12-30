// Place a lane-flow spec on a grid and route its arrows. Pure: no DOM, no file access.
// Rows and lanes come from the spec; x/y and paths are always derived, never written by hand.
export const G = { col: 245, w: 204, h: 50, step: 76, head: 46, label: 30, pad: 8 };

const overlap = (a, b, c, d) => Math.min(b, d) - Math.max(a, c);
const segments = (pts) => pts.slice(1).map((p, i) => ({ x1: Math.min(p[0], pts[i][0]), x2: Math.max(p[0], pts[i][0]), y1: Math.min(p[1], pts[i][1]), y2: Math.max(p[1], pts[i][1]) }));
const hitsBox = (s, n, m = 4) => s.x2 > n.x - m && s.x1 < n.x + G.w + m && s.y2 > n.y - m && s.y1 < n.y + G.h + m;
const shares = (s, t) => (s.x1 === s.x2 && t.x1 === t.x2 && Math.abs(s.x1 - t.x1) < 5 && overlap(s.y1, s.y2, t.y1, t.y2) > 4)
  || (s.y1 === s.y2 && t.y1 === t.y2 && Math.abs(s.y1 - t.y1) < 5 && overlap(s.x1, s.x2, t.x1, t.x2) > 4);
const crosses = (s, t) => overlap(s.x1, s.x2, t.x1, t.x2) >= 0 && overlap(s.y1, s.y2, t.y1, t.y2) >= 0;

function candidates(a, b, width) {
  const cx = (n) => n.x + G.w / 2, cy = (n) => n.y + G.h / 2;
  const sides = { right: (n) => [n.x + G.w, cy(n)], left: (n) => [n.x, cy(n)], bottom: (n) => [cx(n), n.y + G.h], top: (n) => [cx(n), n.y] };
  const out = [], push = (...pts) => out.push(pts);
  if (a.y === b.y) push(...(b.x > a.x ? [sides.right(a), sides.left(b)] : [sides.left(a), sides.right(b)]));
  if (a.y === b.y) for (const o of [13, 8, 18]) { push(sides.bottom(a), [cx(a), a.y + G.h + o], [cx(b), a.y + G.h + o], sides.bottom(b)); push(sides.top(a), [cx(a), a.y - o], [cx(b), a.y - o], sides.top(b)); }
  if (a.x === b.x) push(...(b.y > a.y ? [sides.bottom(a), sides.top(b)] : [sides.top(a), sides.bottom(b)]));
  const down = b.y > a.y, va = down ? sides.bottom(a) : sides.top(a), vb = down ? sides.top(b) : sides.bottom(b);
  if (a.y !== b.y && a.x !== b.x) {
    push(va, [cx(a), cy(b)], b.x > a.x ? sides.left(b) : sides.right(b));
    push(b.x > a.x ? sides.right(a) : sides.left(a), [cx(b), cy(a)], vb);
  }
  if (a.y !== b.y) for (const y of down ? [b.y - 13, a.y + G.h + 13, b.y - 19] : [b.y + G.h + 13, a.y - 13]) push(va, [cx(a), y], [cx(b), y], vb);
  // gutters between lanes, and the two outer edges
  for (let x = 0; x <= width; x += G.col) for (const o of [0, -9, 9]) {
    const g = Math.min(width - 8, Math.max(8, x + o));
    push(g > cx(a) ? sides.right(a) : sides.left(a), [g, cy(a)], [g, cy(b)], g > cx(b) ? sides.right(b) : sides.left(b));
  }
  return out;
}

export function layoutFlow(spec) {
  const fail = (m) => { throw new Error(`lane-flow: ${m}`); };
  const lane = Object.fromEntries(spec.lanes.map((l, i) => [l.id, i])), width = spec.lanes.length * G.col;
  const rowY = [], bands = [];
  let y = G.head;
  for (const s of spec.stages) {
    const top = y;
    y += G.label;
    for (let i = 0; i < s.rows; i++) { rowY.push(y); y += G.step; }
    y -= G.pad;
    bands.push({ title: s.title, y: top, h: y - top });
  }
  const kindIds = new Set((spec.kinds || []).map((k) => k.id)), byId = {}, cells = {};
  const nodes = spec.nodes.map((n) => {
    if (byId[n.id]) fail(`node id "${n.id}" is used twice`);
    if (!(n.lane in lane)) fail(`node "${n.id}" uses unknown lane "${n.lane}"`);
    if (rowY[n.row] === undefined) fail(`node "${n.id}" is on row ${n.row}, but the stages have ${rowY.length} rows`);
    const cell = `${n.lane}/${n.row}`;
    if (cells[cell]) fail(`"${n.id}" and "${cells[cell]}" are both on ${cell}`);
    cells[cell] = n.id;
    for (const k of n.kinds || []) if (!kindIds.has(k)) fail(`node "${n.id}" uses unknown kind "${k}"`);
    return (byId[n.id] = { ...n, x: lane[n.lane] * G.col + (G.col - G.w) / 2, y: rowY[n.row] });
  });
  const done = [];
  const edges = spec.edges.map((e) => {
    const a = byId[e.from], b = byId[e.to];
    if (!a || !b) fail(`edge ${e.from} → ${e.to} has an unknown end`);
    if (a === b) fail(`edge ${e.from} → ${e.to} points at itself`);
    const kinds = e.kinds || (a.kinds || []).filter((k) => (b.kinds || []).includes(k));
    if (kindIds.size && !kinds.length) fail(`edge ${e.from} → ${e.to} belongs to no kind, so every filter hides it`);
    let best = null;
    for (const pts of candidates(a, b, width)) {
      const seg = segments(pts).filter((s) => s.x1 !== s.x2 || s.y1 !== s.y2);
      if (nodes.some((n) => n !== a && n !== b && seg.some((s) => hitsBox(s, n)))) continue;
      if (seg.slice(1).some((s) => hitsBox(s, a, -1)) || seg.slice(0, -1).some((s) => hitsBox(s, b, -1))) continue;
      let cost = seg.length * 40 + seg.reduce((t, s) => t + s.x2 - s.x1 + s.y2 - s.y1, 0) / 20, bad = false;
      // Two arrows may share a stretch only when they leave the same node or end at the same node.
      for (const d of done) for (const s of seg) for (const t of d.seg) {
        if (shares(s, t) && d.from !== e.from && d.to !== e.to) bad = true;
        else if (d.from !== e.from && d.to !== e.to && crosses(s, t)) cost += 60;
      }
      if (!bad && (!best || cost < best.cost)) best = { cost, pts, seg };
    }
    if (!best) fail(`no clear route for ${e.from} → ${e.to}; move one of them to another row`);
    done.push({ from: e.from, to: e.to, seg: best.seg });
    const p = best.pts.filter((q, i) => !i || q[0] !== best.pts[i - 1][0] || q[1] !== best.pts[i - 1][1]);
    const long = [...best.seg].sort((s, t) => (t.x2 - t.x1 + t.y2 - t.y1) - (s.x2 - s.x1 + s.y2 - s.y1))[0], flat = long.y1 === long.y2;
    return { ...e, kinds, points: p, d: p.map((q, i) => `${i ? "L" : "M"}${q[0]} ${q[1]}`).join(""), at: flat ? [(long.x1 + long.x2) / 2, long.y1 - 8, "middle"] : [long.x1 + 8, (long.y1 + long.y2) / 2 + 5, "start"] };
  });
  return { ...spec, nodes, edges, bands, width, height: y + 2, box: G };
}
