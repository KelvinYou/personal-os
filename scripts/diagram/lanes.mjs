// Expand a swimlane spec into the panels/nodes/edges the kit already renders.
// spec.lanes: [{id, title, hue}] top to bottom; spec.events: [{id, lane, t, icon, label, sub, bad}];
// spec.flows: [{from, to, label?, kind?}] between events. t is a time column (0..3). Same t = same phase.
// A hop that skips a lane rides the outer gutter (right or left half) instead of crossing the lane between.
const LANE_H0 = 240, GAP = 40, PORT = 16, TOP = 215, NODE_DY0 = 100, LD = 86;
export function expandLanes(spec) {
  if (!spec.lanes) return spec;
  // headroom: lower the nodes so an arrowhead entering a node clears the lane-title ribbon instead of ending under it
  const LANE_H = LANE_H0 + (spec.headroom ? 24 : 0), NODE_DY = NODE_DY0 + (spec.headroom ? 24 : 0);
  const cols = Math.max(...spec.events.map((e) => e.t)) + 1;
  const xOf = (t) => (cols === 1 ? 500 : Math.round(170 + (t * 660) / (cols - 1)));
  const laneIdx = Object.fromEntries(spec.lanes.map((l, i) => [l.id, i]));
  const gap = spec.bare ? 56 : GAP, top = spec.bare ? 50 : TOP; // bare: no header, more air for the connectors
  const panels = spec.lanes.map((l, i) => ({ title: l.title, hue: l.hue || "blue", x: 40, y: top + i * (LANE_H + gap), w: 920, h: LANE_H }));
  const nodes = spec.events.map((e, k) => ({
    id: e.id, icon: e.icon, x: xOf(e.t), y: panels[laneIdx[e.lane]].y + NODE_DY, labelDy: LD,
    label: e.label, labelSize: 24, sub: [].concat(e.sub || []), subSize: 19, step: e.step ?? k + 1, phase: e.t + 0.5,
  }));
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const lane = Object.fromEntries(spec.events.map((e) => [e.id, laneIdx[e.lane]]));
  const edges = (spec.flows || []).map((f) => {
    const a = byId[f.from], b = byId[f.to], la = lane[f.from], lb = lane[f.to];
    const e = { id: `${f.from}-${f.to}`, from: f.from, to: f.to, hue: spec.lanes[la].hue || "blue", phase: b.phase };
    if (f.label) e.label = f.label;
    if (f.kind) e.kind = f.kind;
    if (la === lb) return e; // same lane: kit routes it straight
    if (Math.abs(lb - la) > 1) { // skips a lane: ride the outer gutter so the line never crosses the lane between
      const right = (a.x + b.x) / 2 >= 500, s = right ? 1 : -1, gx = right ? 982 : 18;
      e.path = `M${a.x + s * 72},${a.y} H${gx} V${b.y} H${b.x + s * 80}`;
      return e;
    }
    // Ports: an elbow leaves toward its destination and arrives from the side it came from (right-going:
    // out +PORT, in -PORT), so chained hops stay in disjoint x-ranges and a node's in/out verticals never
    // share a column. Same-column hops stay one straight line. Down elbows ride the lower track of the gap.
    const dir = Math.sign(b.x - a.x), ax = a.x + dir * PORT, bx = b.x - dir * PORT;
    if (lb > la) { // downwards: leave under the text, elbow through the gap, enter at the icon
      const sy = a.y + LD + 36, mid = panels[la].y + LANE_H + gap / 2 + 7, ey = b.y - 65;
      e.path = dir === 0 ? `M${a.x},${sy} V${ey}` : `M${ax},${sy} V${mid} H${bx} V${ey}`;
    } else { // upwards: leave above the icon, enter under the label
      const sy = a.y - 63, mid = panels[lb].y + LANE_H + gap / 2 - 7, ey = b.y + LD + 42;
      e.path = dir === 0 ? `M${a.x},${sy} V${ey}` : `M${ax},${sy} V${mid} H${bx} V${ey}`;
    }
    return e;
  });
  const { lanes, events, flows, ...rest } = spec;
  const stickyY = top + spec.lanes.length * (LANE_H + gap) + 10;
  const stickies = (spec.stickies || []).map((s) => ({ y: stickyY, h: 190, ...s }));
  const lanesEnd = top + spec.lanes.length * LANE_H + (spec.lanes.length - 1) * gap;
  const h = spec.bare ? lanesEnd + 40 : stickies.length ? stickyY + 190 + 50 : lanesEnd + 70; // no sticky band without stickies
  return { ...rest, canvas: { w: 1000, h, ...(spec.canvas || {}) }, panels, nodes, edges, stickies };
}
