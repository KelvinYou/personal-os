// Look at a finished HTML page the way a reader does: node <kit>/interactive/check-page.mjs <page.html> [--langs=zh,en] [--shots=dir]
// Opens every <details>, at 1360, 760 and 390 px. Critical: text outside its box, text on text, a broken picture, a script error,
// sideways page scroll. Warning: a line through a label, drawn text under 10 px. Exit 1 on any Critical.
import path from "node:path";
import { pathToFileURL } from "node:url";
import fs from "node:fs";
import { loadChromium, launch } from "../playwright.mjs";

const opt = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith("--")).map((a) => a.slice(2).split("=")));
const files = process.argv.slice(2).filter((a) => !a.startsWith("--"));
if (!files.length) { console.error("usage: check-page.mjs <page.html>... [--langs=zh,en] [--shots=dir]"); process.exit(2); }

const inspect = async () => {
  for (const d of document.querySelectorAll("details")) d.open = true;
  await new Promise((r) => setTimeout(r, 200));
  const out = [], add = (level, rule, what) => out.push({ level, rule, what: what.trim().replace(/\s+/g, " ").slice(0, 90) });
  if (document.documentElement.scrollWidth > innerWidth + 1) add("Critical", "page-scrolls-sideways", `${document.documentElement.scrollWidth} px wide`);
  for (const i of document.images) { i.loading = "eager"; try { await i.decode(); } catch { add("Critical", "broken-picture", i.getAttribute("src")); } }
  for (const svg of document.querySelectorAll("svg")) {
    const S = svg.getBoundingClientRect();
    if (!S.width) continue;
    const texts = [...svg.querySelectorAll("text")].map((el) => ({ el, s: el.textContent, r: el.getBoundingClientRect() })).filter((x) => x.s.trim() && x.r.width);
    const boxes = [...svg.querySelectorAll("rect")].filter((r) => !r.closest("defs")).map((r) => r.getBoundingClientRect()).filter((r) => r.width);
    const clip = getComputedStyle(svg).overflow !== "visible";
    texts.forEach((a, i) => {
      if (clip && (a.r.left < S.left - 1 || a.r.right > S.right + 1)) add("Critical", "text-off-canvas", a.s);
      const cx = (a.r.left + a.r.right) / 2, cy = (a.r.top + a.r.bottom) / 2;
      const inside = boxes.filter((b) => cx > b.left && cx < b.right && cy > b.top && cy < b.bottom).sort((p, q) => p.width * p.height - q.width * q.height)[0];
      if (inside && (a.r.left < inside.left + 2 || a.r.right > inside.right - 2)) add("Critical", "text-outside-box", a.s);
      const el = a.el, size = parseFloat(getComputedStyle(el).fontSize) * (el.getScreenCTM()?.a || 1);
      if (size < 10) add("Warning", "text-too-small", `${size.toFixed(1)} px: ${a.s}`);
      for (const b of texts.slice(i + 1)) if (Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 1 && Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) > 0.35 * Math.min(a.r.height, b.r.height)) // stacked lines of one paragraph touch by less
        add("Critical", "text-on-text", `${a.s} | ${b.s}`);
    });
    for (const p of svg.querySelectorAll("path")) {
      const st = getComputedStyle(p);
      if (p.closest("defs") || st.fill !== "none" || st.stroke === "none" || !p.getTotalLength) continue;
      const m = p.getScreenCTM(), len = p.getTotalLength(), hit = new Set();
      for (let d = 0; d <= len; d += 5) { const q = p.getPointAtLength(d).matrixTransform(m); for (const x of texts) if (q.x > x.r.left + 2 && q.x < x.r.right - 2 && q.y > x.r.top + 4 && q.y < x.r.bottom - 4) hit.add(x.s); }
      for (const s of hit) add("Warning", "line-through-text", s);
    }
  }
  return out;
};

const browser = await launch(loadChromium());
let critical = 0;
try {
  const jobs = files.flatMap((f) => (opt.langs ? opt.langs.split(",") : [""]).flatMap((lang) => [1360, 760, 390].map((w) => ({ f, lang, w }))));
  const found = new Map();
  await Promise.all(jobs.map(async ({ f, lang, w }) => {
    const page = await browser.newPage({ viewport: { width: w, height: 900 } }), where = `${lang ? lang + " " : ""}${w}px`;
    const note = (x) => { const k = `${f}\0${x.level}\0${x.rule}\0${x.what}`; found.set(k, [...(found.get(k) || []), where]); };
    page.on("pageerror", (e) => note({ level: "Critical", rule: "script-error", what: e.message }));
    await page.goto(pathToFileURL(path.resolve(f)).href + (lang ? `?lang=${lang}` : ""));
    (await page.evaluate(inspect)).forEach(note);
    if (opt.shots) { fs.mkdirSync(opt.shots, { recursive: true }); await page.screenshot({ path: path.join(opt.shots, `${path.basename(f, ".html")}-${lang || "page"}-${w}.png`), fullPage: true }); }
    await page.close();
  }));
  for (const [k, at] of [...found].sort()) { const [f, level, rule, what] = k.split("\0"); if (level === "Critical") critical++; console.log(`[Status: ${level}] ${path.basename(f)} ${rule}: ${what} (${at.sort().join(", ")})`); }
} finally { await browser.close(); }
if (critical) process.exit(1);
console.log(`[Status: OK] ${files.length} page(s): nothing overlaps, spills or breaks`);
