// Bake a diagram's animation into one self-contained animated SVG (CSS keyframes, no JS).
//   node scripts/diagram/bake-svg.mjs <name>.html [out.svg] [--fps=30]
// Input is the <name>.html that render.mjs writes. Text stays real <text>, so it is selectable
// when the SVG is inlined or opened directly (an <img> embed animates but is not selectable).
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const { chromium } = createRequire(path.join(root, "web/package.json"))("@playwright/test");
const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const fps = Number((process.argv.find((a) => a.startsWith("--fps=")) || "--fps=30").slice(6));
if (!args[0]) { console.error("usage: bake-svg.mjs <name>.html [out.svg] [--fps=30]"); process.exit(2); }
const htmlPath = path.resolve(args[0]);
const uid = (process.argv.find((a) => a.startsWith("--id=")) || "").slice(5) || path.basename(htmlPath, ".html").replace(/[^a-z0-9]+/gi, "-");
const tokens = JSON.parse(fs.readFileSync(path.join(here, "tokens.json"), "utf8"));
const outPath = path.resolve(args[1] || htmlPath.replace(/\.html$/, ".animated.svg"));

// ---- light/dark theming: dark rules key off an ancestor `.dark` (the site toggle); a standalone file also follows the OS ----
const rgb = (h) => `rgb(${[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(", ")})`; // outerHTML re-serialises inline styles as rgb()
const mix = (a, b, t) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const [x, y] = [p(a), p(b)];
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
function themeRules(scope) { // scope = this figure's own class, so its rules never reach another inlined figure
  const ink = tokens.ink, inkDark = "#ECECE8", out = [];
  const rule = (sel, body) => out.push([sel, body]);
  rule("", `fill:${inkDark}!important`); // root fill
  rule("[fill=\"" + ink + "\" i],[style*=\"fill: " + rgb(ink) + "\"]", `fill:${inkDark}!important`);
  rule("[stroke=\"" + ink + "\" i],.ol,.arrow:not(.k-colored)", `stroke:${inkDark}!important`); // coloured edge kinds keep their colour
  rule("text[fill=\"#555555\" i]", "fill:#A8A8A2!important");
  rule(".dg-shadow", "fill:#000!important;opacity:.38!important");
  for (const h of Object.values(tokens.hues)) {
    const panel = mix(h.line, "#15151a", 0.84);
    rule(`rect[fill="${h.fill}" i]`, `fill:${panel}!important`);
    rule(`:not(polygon)[stroke="${h.line}" i]`, `stroke:${mix(h.line, "#ffffff", 0.2)}!important`);
    rule(`text[fill="${h.text}" i],text[style*="fill: ${rgb(h.text)}"]`, `fill:${mix(h.text, "#ffffff", 0.5)}!important`);
  }
  const root = (pre) => out.map(([sel, body]) => `${sel ? `${pre} ${sel.split(",").join(`,${pre} `)}` : pre}{${body}}`).join("");
  const dark = `.dark .${scope}`, own = `svg.${scope}:root`;
  return `${dark}{fill:${inkDark}!important}` + root(dark).replace(`${dark}{fill:${inkDark}!important}`, "")
    + `@media (prefers-color-scheme:dark){${own}{fill:${inkDark}!important}${root(own).replace(`${own}{fill:${inkDark}!important}`, "")}}`
    + `@media (prefers-reduced-motion:reduce){.${scope} *{animation:none!important}}`;
}
// make the SVG embeddable inline: unique ids, responsive, transparent, themed
function finish(svg) {
  const P = `dg-${uid}-`;
  svg = svg.replace(/ id="s"/, ` class="dg-svg ${P}root"`).replace(/^<svg(?![^>]*\brole=)/, `<svg role="img"`).replace(/ width="(\d+)" height="(\d+)"/, " width=\"$1\" height=\"$2\"")
    .replace(/id="ah(-\w+)?"/g, (_, k = "") => `id="${P}ah${k}"`).replace(/url\(#ah(-\w+)?\)/g, (_, k = "") => `url(#${P}ah${k})`)
    .replace(/id="dg-(title|desc)"/g, `id="${P}$1"`).replace(/aria-labelledby="([^"]*)"/, (_, ids) => `aria-labelledby="${ids.replace(/dg-/g, P)}"`).replace(/id="edge-/g, `id="${P}edge-`).replace(/id="i-/g, `id="${P}i-`).replace(/href="#i-/g, `href="#${P}i-`);
  svg = svg.replace(/(<svg[^>]*?) width="(\d+)" height="(\d+)"([^>]*>)/, "$1$4").replace(/display:block;/, "display:block;max-width:100%;height:auto;");
  return svg.replace("</style>", `${themeRules(`${P}root`)}</style>`);
}

const browser = await chromium.launch({ channel: process.env.CHROME_PATH ? undefined : "chrome", executablePath: process.env.CHROME_PATH });
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1200 } });
  await page.goto(pathToFileURL(htmlPath).href);
  await page.evaluate(() => document.fonts.ready);
  const baked = await page.evaluate(async ([fps, uid]) => {
    const D = window.DURATION, svg = document.querySelector("#mount svg");
    const A = window.__TOKENS__.anim, period = window.__TOKENS__.stroke.dashPeriod;
    // animated elements = anything whose transform/display attr changes across the timeline
    const n = Math.round(D * fps);
    const all = [...svg.querySelectorAll("*")];
    const samples = new Map(); // el -> [{t, transform, hidden}]
    for (let i = 0; i <= n; i++) {
      const t = Math.min((i * D) / n, D - 0.0001);
      window.setT(t);
      all.forEach((el) => {
        if (!samples.has(el)) samples.set(el, []);
        samples.get(el).push({ p: i / n, tr: el.getAttribute("transform") || "", hidden: el.getAttribute("display") === "none" });
      });
    }
    const css = [];
    let id = 0;
    const animated = [];
    for (const [el, arr] of samples) {
      const distinct = new Set(arr.map((s) => `${s.tr}|${s.hidden}`));
      if (distinct.size < 2) continue;
      const name = `dg-${uid}-a${id++}`;
      el.classList.add(name);
      const hasHide = arr.some((s) => s.hidden) && el.getAttribute("display") !== null;
      const px = (tr) => tr.replace(/translate\(([^,]+),([^)]+)\)/g, "translate($1px,$2px)");
      const keep = arr.filter((s, i) => i === 0 || i === arr.length - 1 || `${s.tr}|${s.hidden}` !== `${arr[i - 1].tr}|${arr[i - 1].hidden}` || `${s.tr}|${s.hidden}` !== `${arr[i + 1].tr}|${arr[i + 1].hidden}`);
      const frames = keep.map((s) => `${(s.p * 100).toFixed(2)}%{${s.tr ? `transform:${px(s.tr)};` : ""}${hasHide ? `opacity:${s.hidden ? 0 : 1};` : ""}}`).join("");
      css.push(`@keyframes ${name}{${frames}}.${name}{animation:${name} ${D}s linear infinite;${hasHide ? "opacity:0;" : ""}}`);
      animated.push(el);
    }
    // live dash flow on dashed arrows; each edge kind has its own dash period (period/speed seconds per cycle divides D)
    const periods = new Set();
    svg.querySelectorAll("path").forEach((p) => {
      if (p.style.strokeDashoffset === "") return;
      const per = +(p.dataset.period || period); p.style.strokeDashoffset = "";
      if (per > 0) { p.classList.add(`dg-${uid}-flow${per}`); periods.add(per); }
    });
    for (const per of periods) css.push(`@keyframes dg-${uid}-dash${per}{to{stroke-dashoffset:${-per}}}.dg-${uid}-flow${per}{animation:dg-${uid}-dash${per} ${per / A.dashSpeed}s linear infinite}`);
    window.setT(-1);
    if (window.__SPEC__.crop) { // free-form layouts: trim the empty header/sticky bands the bare mode leaves behind
      const b = svg.getBBox(), m = 28;
      svg.setAttribute("viewBox", `${Math.floor(b.x - m)} ${Math.floor(b.y - m)} ${Math.ceil(b.width + 2 * m)} ${Math.ceil(b.height + 2 * m)}`);
    }
    animated.forEach((el) => el.removeAttribute("display")); // setT(-1) re-hides tokens; CSS opacity drives them now
    const style = document.createElementNS("http://www.w3.org/2000/svg", "style");
    style.textContent = css.join("\n");
    svg.insertBefore(style, svg.firstChild);
    svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    return { svg: svg.outerHTML, duration: D, animated: id };
  }, [fps, uid]);
  fs.writeFileSync(outPath, `<?xml version="1.0" encoding="UTF-8"?>\n${finish(baked.svg)}\n`);
  console.log(JSON.stringify({ out: outPath, seconds: baked.duration, animatedElements: baked.animated, kb: Math.round(fs.statSync(outPath).size / 1024) }));
} finally { await browser.close(); }
