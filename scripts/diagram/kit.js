// Flat explainer-diagram kit. Pure browser JS, no dependencies.
// Diagram.render(spec, tokens, mountEl) -> { svg, setT(t), duration }
// Style lives in tokens.json; content lives in a spec JSON. See docs/diagram-visual-guide.md.
(function () {
  const NS = "http://www.w3.org/2000/svg";

  // ---- icon library: local coords centred on 0,0, about 140 x 120, class "ol" = outlined shape ----
  // `hw` half width, `ht` half height above centre; used to attach arrows.
  const ICONS = {
    git: { hw: 65, ht: 65, svg: (c) => `<rect class="ol" x="-45" y="-65" width="110" height="110" rx="18" fill="${c.lilac}"/><rect class="ol" x="-60" y="-50" width="110" height="110" rx="18" fill="#fff"/><path class="ol" d="M-22,-30 V30 M-22,16 C-22,-4 22,6 22,-14" fill="none"/><circle class="ol" cx="-22" cy="-30" r="10" fill="${c.yellow}"/><circle class="ol" cx="-22" cy="30" r="10" fill="${c.yellow}"/><circle class="ol" cx="22" cy="-14" r="10" fill="${c.coral}"/>` },
    jenkins: { hw: 70, ht: 55, svg: (c) => `<rect class="ol" x="-70" y="-55" width="140" height="100" rx="14" fill="${c.navy}"/><path class="ol" d="M-70,-30 H70" fill="none"/><circle cx="-52" cy="-43" r="5" fill="${c.coral}"/><circle cx="-36" cy="-43" r="5" fill="${c.yellow}"/><circle cx="-20" cy="-43" r="5" fill="${c.mint}"/><path d="M-48,-8 L-30,4 L-48,16" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M-14,20 H20" stroke="${c.yellow}" stroke-width="6" stroke-linecap="round"/><rect class="ol" x="-28" y="45" width="56" height="12" rx="5" fill="#fff"/>` },
    registry: { hw: 80, ht: 50, svg: (c) => `<path class="ol" d="M-75,-35 V35 A45,15 0 0 0 15,35 V-35" fill="#8FB4F2"/><ellipse class="ol" cx="-30" cy="-35" rx="45" ry="15" fill="${c.sky}"/><rect class="ol" x="-5" y="-5" width="85" height="55" rx="8" fill="${c.yellow}"/><path class="ol" d="M13,5 V40 M30,5 V40 M47,5 V40 M64,5 V40" fill="none"/>` },
    rollout: { hw: 65, ht: 60, svg: (c) => `<rect class="ol" x="-65" y="-60" width="130" height="36" rx="9" fill="${c.blue}"/><rect class="ol" x="-65" y="-18" width="130" height="36" rx="9" fill="${c.indigo}"/><rect class="ol" x="-65" y="24" width="130" height="36" rx="9" fill="${c.blue}"/><g fill="#fff"><circle cx="-45" cy="-42" r="5"/><circle cx="-45" cy="0" r="5"/><circle cx="-45" cy="42" r="5"/></g><path d="M-22,-42 H40 M-22,0 H40 M-22,42 H40" stroke="#fff" stroke-width="5" stroke-linecap="round"/>` },
    nexus: { hw: 70, ht: 48, svg: (c) => `<rect class="ol" x="-70" y="30" width="140" height="22" rx="8" fill="${c.indigo}"/><rect class="ol" x="-62" y="-48" width="76" height="62" rx="8" fill="${c.sand}"/><path class="ol" d="M-24,-48 V14" fill="none"/><rect class="ol" x="-8" y="-12" width="76" height="46" rx="8" fill="${c.amber}"/><rect class="ol" x="22" y="-12" width="16" height="30" fill="${c.cream}"/>` },
    app: { hw: 70, ht: 55, svg: (c) => `<rect class="ol" x="-70" y="-55" width="140" height="110" rx="14" fill="#fff"/><path d="M-70,-41 a14,14 0 0 1 14,-14 H56 a14,14 0 0 1 14,14 V-26 H-70z" fill="${c.coral}" stroke="#161616" stroke-width="4" stroke-linejoin="round"/><rect x="-54" y="-12" width="40" height="40" rx="6" fill="${c.sky}" stroke="#161616" stroke-width="3"/><path d="M-2,-4 H46 M-2,10 H46 M-2,24 H30" stroke="#161616" stroke-width="5" stroke-linecap="round"/><path class="ol" d="M38,22 v-10 a14,14 0 0 1 28,0 v10" fill="none"/><rect class="ol" x="28" y="22" width="48" height="34" rx="8" fill="${c.yellow}"/>` },
    user: { hw: 55, ht: 55, svg: (c) => `<path class="ol" d="M-50,52 a50,42 0 0 1 100,0 z" fill="${c.blue}"/><circle class="ol" cx="0" cy="-22" r="26" fill="${c.skin}"/>` },
    database: { hw: 50, ht: 55, svg: (c) => `<path class="ol" d="M-48,-38 V38 A48,16 0 0 0 48,38 V-38" fill="${c.blue}"/><path class="ol" d="M-48,-6 A48,16 0 0 0 48,-6 M-48,16 A48,16 0 0 0 48,16" fill="none"/><ellipse class="ol" cx="0" cy="-38" rx="48" ry="16" fill="${c.sky}"/>` },
    cloud: { hw: 75, ht: 50, svg: (c) => `<path class="ol" d="M-52,38 a28,28 0 0 1 2,-56 a38,38 0 0 1 72,-8 a30,30 0 0 1 24,64 z" fill="${c.sky}"/>` },
    api: { hw: 62, ht: 38, svg: (c) => `<rect class="ol" x="-62" y="-38" width="124" height="76" rx="18" fill="${c.coral}"/><text x="0" y="13" text-anchor="middle" font-size="36" font-weight="800" fill="#fff" stroke="none">API</text>` },
    queue: { hw: 72, ht: 32, svg: (c) => `<rect class="ol" x="-72" y="-32" width="144" height="64" rx="14" fill="${c.yellow}"/><path class="ol" d="M-24,-32 V32 M24,-32 V32" fill="none"/><path d="M-52,-8 l12,10 l12,-10 M-4,-8 l12,10 l12,-10 M44,-8 l12,10 l12,-10" fill="none" stroke="#161616" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" transform="translate(-2,2)"/>` },
    cache: { hw: 50, ht: 50, svg: (c) => `<rect class="ol" x="-50" y="-50" width="100" height="100" rx="20" fill="${c.coral}"/><path class="ol" d="M8,-38 L-26,6 H-2 L-8,38 L28,-8 H4 Z" fill="${c.yellow}"/>` },
    globe: { hw: 52, ht: 52, svg: (c) => `<circle class="ol" r="50" fill="${c.mint}"/><ellipse class="ol" rx="22" ry="50" fill="none"/><path class="ol" d="M-50,0 H50 M-42,-26 H42 M-42,26 H42" fill="none"/>` },
    phone: { hw: 34, ht: 60, svg: (c) => `<rect class="ol" x="-34" y="-60" width="68" height="120" rx="14" fill="${c.navy}"/><rect x="-25" y="-44" width="50" height="82" rx="5" fill="${c.sky}"/><circle cx="0" cy="49" r="4" fill="#fff"/>` },
    table: { hw: 70, ht: 52, svg: (c) => `<rect class="ol" x="-70" y="-52" width="140" height="104" rx="14" fill="#fff"/><path d="M-70,-38 a14,14 0 0 1 14,-14 H56 a14,14 0 0 1 14,14 V-24 H-70z" fill="${c.coral}" stroke="#161616" stroke-width="4" stroke-linejoin="round"/><g fill="${c.sky}" stroke="#161616" stroke-width="3"><rect x="-58" y="-12" width="52" height="26" rx="5"/><rect x="6" y="-12" width="52" height="26" rx="5"/><rect x="-58" y="20" width="52" height="22" rx="5"/><rect x="6" y="20" width="52" height="22" rx="5"/></g>` },
    decision: { hw: 64, ht: 52, svg: (c) => `<path class="ol" d="M0,-52 L64,0 L0,52 L-64,0z" fill="${c.yellow}"/><text x="0" y="15" text-anchor="middle" font-size="44" font-weight="800" fill="${c.navy}" stroke="none" style="fill:${c.navy}">?</text>` },
    doc: { hw: 45, ht: 58, svg: (c) => `<path class="ol" d="M-44,-58 H12 L44,-26 V58 H-44 Z" fill="#fff"/><path class="ol" d="M12,-58 V-26 H44" fill="${c.sky}"/><path d="M-26,-4 H26 M-26,14 H26 M-26,32 H8" stroke="#161616" stroke-width="5" stroke-linecap="round"/>` },
    gear: { hw: 52, ht: 52, svg: (c) => `<g class="ol" fill="${c.yellow}"><rect x="-10" y="-52" width="20" height="104" rx="4"/><rect x="-10" y="-52" width="20" height="104" rx="4" transform="rotate(45)"/><rect x="-10" y="-52" width="20" height="104" rx="4" transform="rotate(90)"/><rect x="-10" y="-52" width="20" height="104" rx="4" transform="rotate(135)"/></g><circle class="ol" r="36" fill="${c.yellow}"/><circle class="ol" r="14" fill="#fff"/>` },
    lock: { hw: 42, ht: 58, svg: (c) => `<path class="ol" d="M-24,-8 v-22 a24,24 0 0 1 48,0 v22" fill="none"/><rect class="ol" x="-42" y="-8" width="84" height="64" rx="14" fill="${c.yellow}"/><circle cx="0" cy="20" r="7" fill="#161616"/>` },
    wallet: { hw: 62, ht: 46, svg: (c) => `<rect class="ol" x="-62" y="-40" width="124" height="86" rx="16" fill="${c.sand}"/><path class="ol" d="M-62,-14 H40 a14,14 0 0 1 14,14" fill="none"/><rect class="ol" x="20" y="4" width="50" height="34" rx="10" fill="${c.amber}"/><circle cx="40" cy="21" r="5" fill="#161616"/>` },
    chart: { hw: 60, ht: 52, svg: (c) => `<rect class="ol" x="-60" y="-52" width="120" height="104" rx="14" fill="#fff"/><rect class="ol" x="-40" y="2" width="22" height="34" fill="${c.blue}"/><rect class="ol" x="-11" y="-20" width="22" height="56" fill="${c.coral}"/><rect class="ol" x="18" y="-38" width="22" height="74" fill="${c.mint}"/>` },
    mail: { hw: 60, ht: 42, svg: (c) => `<rect class="ol" x="-60" y="-42" width="120" height="84" rx="12" fill="#fff"/><path class="ol" d="M-58,-38 L0,6 L58,-38" fill="${c.cream}"/>` },
    check: { hw: 48, ht: 48, svg: (c) => `<circle class="ol" r="46" fill="${c.mint}"/><path d="M-22,2 L-6,20 L24,-18" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>` },
    chat: { hw: 70, ht: 50, svg: (c) => `<path class="ol" d="M-58,-44 H58 a12,12 0 0 1 12,12 V16 a12,12 0 0 1 -12,12 H-8 L-34,50 V28 H-58 a12,12 0 0 1 -12,-12 V-32 a12,12 0 0 1 12,-12z" fill="${c.mint}"/><path d="M-36,-14 H36 M-36,4 H12" stroke="#161616" stroke-width="5" stroke-linecap="round"/>` },
    bell: { hw: 56, ht: 40, svg: (c) => `<path class="ol" d="M-44,24 a44,44 0 0 1 88,0z" fill="${c.yellow}"/><rect class="ol" x="-56" y="24" width="112" height="16" rx="8" fill="${c.amber}"/><circle class="ol" cx="0" cy="-26" r="8" fill="${c.coral}"/>` },
    server: { hw: 65, ht: 60, svg: (c) => ICONS.rollout.svg(c) },
    package: { hw: 70, ht: 48, svg: (c) => ICONS.nexus.svg(c) },
    browser: { hw: 70, ht: 55, svg: (c) => ICONS.app.svg(c) },
    terminal: { hw: 70, ht: 55, svg: (c) => ICONS.jenkins.svg(c) },
  };

  const el = (tag, attrs, parent, html) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (html != null) e.innerHTML = html;
    if (parent) parent.appendChild(e);
    return e;
  };
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  // inline markup: `code` -> mono, **bold** -> bold
  const rich = (s, mono) =>
    esc(s).replace(/`([^`]+)`/g, (_, t) => `<tspan font-family="${mono}" font-size="0.9em">${t}</tspan>`).replace(/\*\*([^*]+)\*\*/g, '<tspan font-weight="800">$1</tspan>');
  const ease = (x) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x));

  function render(spec, T0, mount) {
    const themeName = spec.theme ?? T0.defaultTheme; // "classic" = the base tokens; others live under tokens.themes
    const th0 = themeName && themeName !== "classic" && T0.themes && T0.themes[themeName];
    const m = (k) => ({ ...T0[k], ...(th0 && th0[k]) });
    const T = th0 ? { ...T0, accent: th0.accent, ink: th0.ink, muted: th0.muted, canvas: { ...T0.canvas, bg: th0.bg }, hues: { ...T0.hues, ...th0.hues }, fonts: m("fonts"), stroke: m("stroke"), badge: m("badge"), icon: m("icon"), title: m("title"), text: m("text") } : T0;
    const L = (th0 && th0.look) || {}; // look switches: title/panel/sticky/badge = plain|rule|bar
    const W = spec.canvas?.w || T.canvas.w, H = spec.canvas?.h || T.canvas.h;
    const ink = T.ink, c = T.icon, hue = (n) => T.hues[n] || T.hues.blue;
    const svg = el("svg", { xmlns: NS, id: "s", width: W, height: H, viewBox: `0 0 ${W} ${H}` });
    svg.style.cssText = `display:block;font-family:${T.fonts.sans};fill:${ink}`;
    mount.appendChild(svg);
    const style = el("style", {}, svg, `.ol{stroke:${ink};stroke-width:${T.stroke.outline};stroke-linejoin:round;stroke-linecap:round}.arrow{fill:none;stroke:${ink};stroke-width:${T.stroke.arrow};stroke-dasharray:${T.stroke.dash}}`);
    const defs = el("defs", {}, svg);
    el("marker", { id: "ah", viewBox: "0 0 12 12", refX: 9, refY: 6, markerWidth: 7, markerHeight: 7, orient: "auto" }, defs,
      `<path d="M1 1 L10 6 L1 11" fill="none" stroke="${ink}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`);
    for (const k in ICONS) el("g", { id: "i-" + k }, defs, ICONS[k].svg(c));
    if (!spec.bare) el("rect", { width: W, height: H, fill: T.canvas.bg }, svg);

    const txt = (x, y, s, o = {}, parent = svg) => {
      const t = el("text", { x, y, "font-size": o.size || 20, "font-weight": o.weight || 400, "text-anchor": o.anchor || "start", fill: o.fill || ink, style: `fill:${o.fill || ink}`, ...(o.extra || {}) }, parent);
      t.innerHTML = rich(s, T.fonts.mono);
      return t;
    };
    const measure = (s, size, weight, extra) => {
      const t = txt(-9999, -9999, s, { size, weight, extra }); const w = t.getComputedTextLength(); t.remove(); return w;
    };

    // ---- header ----
    const th = T.title;
    if (spec.bare) spec = { ...spec, title: null, subtitle: null, brand: null, footer: null, stickies: [] };
    if (spec.title && L.title === "plain") { // editorial header: serif title, accent second half, hairline under
      const ts = spec.title.size || th.size, tf = { "font-family": T.fonts.title || T.fonts.sans };
      txt(th.x, th.y, spec.title.text, { size: ts, weight: th.weight || 700, extra: tf });
      if (spec.title.pill) txt(th.x + measure(spec.title.text, ts, th.weight || 700, tf) + 22, th.y, spec.title.pill, { size: ts, weight: th.weight || 700, fill: T.accent, extra: { ...tf, "font-style": "italic" } });
      el("path", { d: `M${th.x},${th.subY + 20} H${W - 40}`, stroke: ink, "stroke-width": 1.5, fill: "none" }, svg);
    } else if (spec.title) {
      el("rect", { x: 40, y: th.y - 64, width: 12, height: 118, rx: 6, fill: th.mint }, svg);
      const ts = spec.title.size || th.size, k = ts / th.size; // optional per-spec size for narrow canvases
      txt(th.x, th.y, spec.title.text, { size: ts, weight: 800 });
      if (spec.title.pill) {
        const tw = measure(spec.title.text, ts, 800), pw = measure(spec.title.pill, ts, 800) + 70 * k, px = th.x + tw + 20;
        const g = el("g", { transform: `rotate(-1.5 ${px + pw / 2} ${th.y - 8})` }, svg);
        el("rect", { x: px, y: th.y - 60 * k, width: pw, height: 84 * k, rx: 26 * k, fill: th.pill, stroke: ink, "stroke-width": 4 }, g);
        txt(px + pw / 2, th.y, spec.title.pill, { size: ts, weight: 800, anchor: "middle", fill: "#fff" }, g);
      }
    }
    if (spec.subtitle) txt(th.x, th.subY, spec.subtitle, { size: spec.subtitleSize || th.subSize, fill: th0 ? ink : "#2a2a2a" });
    if (spec.brand) txt(W - 40, th.y - 8, spec.brand, { size: th.brandSize, weight: 800, anchor: "end" });
    if (spec.footer) txt(W - 40, H - 28, spec.footer.toUpperCase(), { size: T.text.footer, weight: 700, anchor: "end", fill: T.muted, extra: { "letter-spacing": 1 } });

    // ---- panels ----
    const nodes = Object.fromEntries((spec.nodes || []).map((n) => [n.id, n]));
    for (const p of spec.panels || []) {
      const h = hue(p.hue);
      if (L.panel === "rule" && p.style === "rail") { // stage label column: small-caps title (+ icon), dashed separator
        const cx = p.x + (p.railW || 150) / 2;
        if (p.icon) el("g", { transform: `translate(${cx},${p.y + p.h / 2 - 14}) scale(0.5)` }, svg, `<use href="#i-${p.icon}"/>`);
        txt(cx, p.y + p.h / 2 + (p.icon ? 50 : 6), p.title.toUpperCase(), { size: 15, weight: 700, anchor: "middle", fill: h.text, extra: { "letter-spacing": 1.5 } });
        el("path", { d: `M${p.x},${p.y + p.h + 4} H${p.x + p.w}`, stroke: h.line, "stroke-width": T.stroke.panel, fill: "none" }, svg);
        continue;
      }
      if (L.panel === "rule") { // hairline rule with a small-caps title above it, no box
        el("path", { d: `M${p.x},${p.y} H${p.x + p.w}`, stroke: h.line, "stroke-width": T.stroke.panel, fill: "none" }, svg);
        txt(p.x, p.y - 12, p.title.toUpperCase(), { size: 17, weight: 700, fill: h.text, extra: { "letter-spacing": 2 } });
        continue;
      }
      if (p.style === "rail") { // stage label box on the left, dashed separator under the band
        el("rect", { x: p.x, y: p.y + 6, width: p.railW || 150, height: p.h - 12, rx: 18, fill: h.fill, stroke: h.line, "stroke-width": 4 }, svg);
        const cx = p.x + (p.railW || 150) / 2;
        if (p.icon) el("g", { transform: `translate(${cx},${p.y + p.h / 2 - 16}) scale(0.5)` }, svg, `<use href="#i-${p.icon}"/>`);
        txt(cx, p.y + p.h / 2 + (p.icon ? 52 : 8), p.title, { size: 24, weight: 800, anchor: "middle", fill: h.text });
        el("path", { d: `M${p.x + (p.railW || 150) + 20},${p.y + p.h + 6} H${p.x + p.w}`, fill: "none", stroke: h.line, "stroke-width": 3, "stroke-dasharray": "10 8" }, svg);
        continue;
      }
      if (spec.depth) el("rect", { x: p.x + 5, y: p.y + 8, width: p.w, height: p.h, rx: 30, fill: h.line, opacity: 0.16, class: "dg-shadow" }, svg);
      el("rect", { x: p.x, y: p.y, width: p.w, height: p.h, rx: 30, fill: h.fill, stroke: h.line, "stroke-width": T.stroke.panel, "stroke-dasharray": T.stroke.panelDash }, svg);
      if (p.style === "pill") { // title pill centred on the top border
        const pw = measure(p.title, 28, 800) + 64, px = p.x + p.w / 2 - pw / 2;
        el("rect", { x: px, y: p.y - 26, width: pw, height: 52, rx: 26, fill: h.ribbon, stroke: h.line, "stroke-width": 4 }, svg);
        txt(p.x + p.w / 2, p.y + 10, p.title, { size: 28, weight: 800, anchor: "middle", fill: "#fff" });
      } else if (p.style === "heading") {
        txt(p.x + 30, p.y + 47, p.title.toUpperCase(), { size: 26, weight: 800, fill: h.text });
      } else {
        const tw = measure(p.title, T.text.ribbon, 800), rw = tw + 44;
        el("polygon", { points: `${p.x + 8},${p.y - 20} ${p.x + 8 + rw},${p.y - 20} ${p.x + 32 + rw},${p.y + 5} ${p.x + 8 + rw},${p.y + 30} ${p.x + 8},${p.y + 30}`, fill: h.ribbon, stroke: h.ribbon, "stroke-width": 14, "stroke-linejoin": "round", class: "dg-ribbon" }, svg);
        txt(p.x + 30, p.y + 14, p.title, { size: T.text.ribbon, weight: 800, fill: "#fff", extra: { class: "dg-ribbon" } });
      }
      if (p.chain) { // chips joined by dashed arrows, env labels below the links
        let x = p.x + 30; const y = p.y + 75; const items = p.chain.items, gap = p.chain.gap ?? 80;
        items.forEach((it, i) => {
          el("rect", { x, y, width: it.w, height: 54, rx: 14, fill: "#fff", stroke: ink, "stroke-width": 3.5 }, svg);
          txt(x + it.w / 2, y + 35, it.text, { size: 20, weight: 800, anchor: "middle" });
          if (i < items.length - 1) {
            const gx = x + it.w + 3;
            el("path", { d: `M${gx},${y + 27} H${gx + gap - 10}`, class: "arrow", "marker-end": "url(#ah)", "stroke-width": 3.5 }, svg);
            const lab = p.chain.links?.[i];
            if (lab) txt(gx + (gap - 10) / 2, y + 83, lab, { size: 13, anchor: "middle", extra: { "font-family": T.fonts.mono } });
          }
          x += it.w + gap;
        });
      }
      if (p.note) txt(p.x + 30, p.y + p.h - 25, p.note, { size: 18 });
    }

    // ---- geometry of edges ----
    const geo = (n) => ({ hw: ICONS[n.icon]?.hw || 65, ht: ICONS[n.icon]?.ht || 55, ld: n.labelDy ?? 102 });
    const out = {};
    (spec.edges || []).forEach((e) => (out[e.from] = (out[e.from] || 0) + 1));
    const edges = (spec.edges || []).map((e) => {
      const a = nodes[e.from], b = nodes[e.to], ga = geo(a), gb = geo(b);
      let d;
      if (e.path) d = e.path;
      else if (Math.abs(b.y - a.y) > Math.abs(b.x - a.x)) {
        const na = [].concat(a.sub || []).length, sy = a.side === 'right' ? a.y + ga.ht + 12 : a.y + ga.ld + (na ? 27 + 23 * (na - 1) + 22 : 24), ey = b.y - gb.ht - 10;
        d = `M${a.x},${sy} V${ey}`;
      } else {
        const dir = Math.sign(b.x - a.x) || 1;
        const sx = a.x + dir * (ga.hw + 6), ex = b.x - dir * (gb.hw + 18);
        d = Math.abs(b.y - a.y) < 4 ? `M${sx},${a.y} H${ex}` : `M${sx},${a.y} C${sx + (ex - sx) * 0.45},${a.y} ${sx + (ex - sx) * 0.65},${b.y} ${ex},${b.y}`;
      }
      return { ...e, d };
    });
    const arrowEls = edges.map((e) => el("path", { d: e.d, class: "arrow", "marker-end": "url(#ah)", id: "edge-" + e.id }, svg));
    edges.forEach((e, i) => { // junction dot where one node fans out
      if (out[e.from] > 1 && !e.path && !e._dot) {
        const pt = arrowEls[i].getPointAtLength(34);
        el("circle", { cx: pt.x, cy: pt.y, r: 9, fill: "#fff", class: "ol", "stroke-width": 3 }, svg);
        edges.filter((o) => o.from === e.from).forEach((o) => (o._dot = true));
      }
    });

    // ---- nodes ----
    const nodeEls = {};
    for (const n of spec.nodes || []) {
      const g = el("g", { "data-x": n.x, "data-y": n.y }, svg, `<use href="#i-${n.icon}"/>`);
      nodeEls[n.id] = g;
      const ld = geo(n).ld, ss = n.subSize || T.text.detail;
      if (n.side === "right") { // checklist row: text to the right of the icon
        const tx = n.x + (n.textDx ?? 100);
        txt(tx, n.y - 2, n.label, { size: n.labelSize || T.text.label, weight: T.text.labelWeight || 800 });
        [].concat(n.sub || []).forEach((line, i) => txt(tx, n.y + 30 + i * (ss + 8), line, { size: ss }));
      } else {
        txt(n.x, n.y + ld, n.label, { size: n.labelSize || T.text.label, weight: T.text.labelWeight || 800, anchor: "middle" });
        [].concat(n.sub || []).forEach((line, i) => txt(n.x, n.y + ld + 27 + i * 23, line, { size: ss, anchor: "middle" }));
      }
    }

    // ---- edge labels ----
    edges.forEach((e, i) => {
      if (!e.label) return;
      const L = arrowEls[i].getTotalLength(), p = arrowEls[i].getPointAtLength(L / 2);
      const col = hue(e.hue || nodes[e.from]?.hue || "blue").text;
      if (e.labelAt) txt(e.labelAt[0], e.labelAt[1], e.label, { size: T.text.arrowLabel, weight: 700, anchor: e.labelAt[2] || "start", fill: col }); // grid layouts place it beside the first segment
      else txt(p.x, p.y - 32, e.label, { size: T.text.arrowLabel, weight: 700, anchor: "middle", fill: col });
    });

    // ---- stickies ----
    for (const s of spec.stickies || []) {
      const h = hue(s.hue || "yellow"), f = 22;
      if (L.sticky === "bar") { // left accent bar, small-caps title, no fill
        const bh = 44 + (s.rows?.length ? s.rows.length * 34 + 8 : 0) + (s.lines?.length || 0) * 28; // bar follows the content, not s.h
        el("path", { d: `M${s.x},${s.y} V${s.y + bh}`, stroke: h.line, "stroke-width": 4, fill: "none" }, svg);
        txt(s.x + 22, s.y + 24, s.title.toUpperCase(), { size: 16, weight: 700, fill: h.text, extra: { "letter-spacing": 1.5 } });
        let y = s.y + 58;
        for (const [k, v] of s.rows || []) { txt(s.x + 22, y, k, { size: 19, weight: 700 }); txt(s.x + 22 + (s.labelW || 110), y, v, { size: 19 }); y += 34; }
        if (s.rows?.length) y += 8;
        for (const line of s.lines || []) { txt(s.x + 22, y, line, { size: 19 }); y += 28; }
        continue;
      }
      el("polygon", { points: `${s.x},${s.y} ${s.x + s.w},${s.y} ${s.x + s.w},${s.y + s.h - f} ${s.x + s.w - f},${s.y + s.h} ${s.x},${s.y + s.h}`, fill: h.fill, stroke: h.line, "stroke-width": 3.5, "stroke-linejoin": "round" }, svg);
      el("polygon", { points: `${s.x + s.w - f},${s.y + s.h} ${s.x + s.w - f},${s.y + s.h - f} ${s.x + s.w},${s.y + s.h - f}`, fill: h.fold || h.fill, stroke: h.line, "stroke-width": 3.5, "stroke-linejoin": "round" }, svg);
      const big = (s.titleSize || 20) >= 24;
      txt(s.x + (big ? 30 : 16), s.y + (big ? 47 : 31), big ? s.title.toUpperCase() : s.title, { size: s.titleSize || 20, weight: 800, fill: big ? h.text : ink });
      let y = s.y + (big ? 92 : 60);
      for (const [k, v] of s.rows || []) {
        txt(s.x + 30, y, k, { size: 20, weight: 800 });
        txt(s.x + 30 + (s.labelW || 110), y, v, { size: 20 });
        y += 38;
      }
      if (s.rows?.length) y += 17;
      for (const line of s.lines || []) { txt(s.x + (big ? 30 : 16), y, line, { size: big ? 18 : 16 }); y += big ? 24 : 21; }
    }

    // ribbons sit above the connectors, so a line that runs under a lane title is hidden by it, not drawn through its text
    { let after = arrowEls[arrowEls.length - 1]; if (after) svg.querySelectorAll(".dg-ribbon").forEach((n) => { after.after(n); after = n; }); }

    // ---- badges ----
    const items = [];
    nodes && (spec.nodes || []).forEach((n) => n.step && items.push({ n: n.step, phase: n.phase ?? n.step, x: n.x - geo(n).hw - 10, y: n.y - geo(n).ht + 5 }));
    edges.forEach((e, i) => {
      if (!e.step) return;
      const p = arrowEls[i].getPointAtLength(arrowEls[i].getTotalLength() / 2);
      items.push({ n: e.step, phase: e.phase ?? e.step, x: p.x, y: p.y });
    });
    const badgeEls = items.map((b) => {
      const g = el("g", { transform: `translate(${b.x},${b.y})` }, svg);
      const inner = el("g", {}, g, `<circle r="${T.badge.r}" fill="${T.badge.fill}" stroke="${ink}" stroke-width="${T.badge.stroke ?? 4}"/><text y="${T.badge.dy ?? 8}" text-anchor="middle" font-size="${T.badge.font ?? T.text.badge}" font-weight="800" fill="${T.badge.text || "#fff"}" style="fill:${T.badge.text || "#fff"}">${b.n}</text>`);
      return { ...b, inner };
    });

    // ---- timeline: phases ordered by number; edges in a phase travel together ----
    const A = T.anim;
    const phases = {};
    const ph = (k) => (phases[k] ??= { k, edges: [], nodes: [], badges: [] });
    edges.forEach((e, i) => { const k = e.phase ?? e.step; if (k != null) ph(k).edges.push(i); });
    (spec.nodes || []).forEach((n) => { const k = n.phase ?? n.step; if (k != null) ph(k).nodes.push(n.id); });
    badgeEls.forEach((b) => ph(b.phase).badges.push(b));
    const order = Object.values(phases).sort((a, b) => a.k - b.k);
    let t0 = A.lead;
    for (const p of order) {
      p.s = t0;
      if (p.edges.length) { p.travel = [t0, t0 + A.travel]; p.arrive = [t0 + A.travel, t0 + A.travel + A.arrive]; t0 += A.travel + A.arrive; }
      else { p.pulse = [t0, t0 + A.pulseNode]; t0 += A.pulseNode; }
      p.e = t0;
    }
    const duration = Math.max(1, Math.ceil((t0 + A.hold) * 2) / 2);
    const tokens = edges.map((e, i) => el("rect", { x: -16, y: -16, width: 32, height: 32, rx: 9, class: "ol", fill: hue(e.token || e.hue || nodes[e.from]?.hue || "blue").token, display: "none" }, svg));
    const lens = arrowEls.map((p) => p.getTotalLength());

    const setT = (t) => {
      const live = t >= 0;
      arrowEls.forEach((a) => (a.style.strokeDashoffset = live ? -((t * A.dashSpeed) % T.stroke.dashPeriod) : 0));
      tokens.forEach((k) => k.setAttribute("display", "none"));
      const scale = {};
      for (const p of order) {
        if (!live) break;
        if (p.travel && t >= p.travel[0] && t <= p.travel[1]) p.edges.forEach((i) => {
          const pt = arrowEls[i].getPointAtLength(lens[i] * ease((t - p.travel[0]) / (p.travel[1] - p.travel[0])));
          tokens[i].setAttribute("transform", `translate(${pt.x},${pt.y})`); tokens[i].setAttribute("display", "");
        });
        const pulse = (win, ids) => { if (win && t >= win[0] && t <= win[1]) ids.forEach((id) => (scale[id] = 1 + A.arrivePulse * Math.sin(Math.PI * (t - win[0]) / (win[1] - win[0])))); };
        if (p.arrive) pulse(p.arrive, p.edges.map((i) => edges[i].to));
        if (p.pulse) pulse(p.pulse, p.nodes);
      }
      for (const id in nodeEls) { const g = nodeEls[id]; g.setAttribute("transform", `translate(${g.dataset.x},${g.dataset.y}) scale(${scale[id] || 1})`); }
      for (const p of order) for (const b of p.badges) {
        const on = live && t >= p.s && t <= p.e;
        b.inner.setAttribute("transform", `scale(${on ? T.badge.activeScale : 1})`);
      }
    };
    // tokens/badges drawn last so they sit on top
    tokens.forEach((k) => svg.appendChild(k));
    setT(-1);
    return { svg, setT, duration: order.length ? duration : 0 };
  }

  window.Diagram = { render, ICONS: Object.keys(ICONS) };
})();
