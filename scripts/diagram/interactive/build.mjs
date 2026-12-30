// Build an interactive explainer part from a spec: node <kit>/interactive/build.mjs <spec.json> <out.html> [--fragment]
// Default: a standalone page (with a language button when the spec has both). --fragment: HTML to paste into an existing page.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { layoutFlow } from "./layout.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const pair = (v) => Array.isArray(v) && v.length === 2 && v.every((x) => typeof x === "string");

/** Check a spec and return what the browser needs. Throws with the reason. */
export function prepare(spec) {
  const fail = (m) => { throw new Error(`${spec.type}: ${m}`); };
  const text = (v, where) => { if (!(typeof v === "string" && v.trim()) && !(pair(v) && v.every((x) => x.trim()))) fail(`${where} needs text, or ["中文", "English"]`); };
  if (spec.type === "lane-flow") {
    text(spec.alt, "alt");
    spec.nodes.forEach((n) => { text(n.label, `node ${n.id} label`); if (!Array.isArray(n.detail) || !n.detail.length) fail(`node ${n.id} needs detail: a list of short lines for its popover`); n.detail.forEach((d) => text(d, `node ${n.id} detail`)); });
    return layoutFlow(spec);
  }
  if (spec.type === "choice") {
    text(spec.title, "title"); text(spec.question, "question");
    spec.cases.forEach((c, i) => {
      for (const k of ["me", "foe", "target"]) { text(c[k]?.title, `case ${i + 1} ${k}.title`); text(c[k]?.sub, `case ${i + 1} ${k}.sub`); }
      if (!c.options?.[c.ok]) fail(`case ${i + 1}: ok must be the index of the right option`);
      c.options.forEach((o, j) => { text(o.why, `case ${i + 1} option ${j + 1} why`); if (o.steps?.length !== 3) fail(`case ${i + 1} option ${j + 1} needs exactly 3 steps`); });
    });
    return spec;
  }
  if (spec.type === "timebar") {
    text(spec.alt, "alt");
    if (!(spec.to > spec.from)) fail("to must be after from");
    spec.rows.forEach((r) => r.bars.forEach((b) => { if (b.from < spec.from || b.to > spec.to || b.to <= b.from) fail(`bar ${b.from} to ${b.to} is outside ${spec.from} to ${spec.to}`); }));
    return spec;
  }
  throw new Error(`unknown type "${spec.type}"; use lane-flow, choice or timebar`);
}

const read = (f) => fs.readFileSync(path.join(here, f), "utf8");
const json = (o) => JSON.stringify(o).replace(/</g, "\\u003c"); // text can never close the script tag
export const fragment = (spec) => `<div class="dx"><script type="application/json">${json(prepare(spec))}</script></div>`;
export const assets = () => `<style>${read("widgets.css")}</style>\n<script>${read("widgets.js")}</script>`;
const hasTwo = (v) => pair(v) || (v && typeof v === "object" && Object.values(v).some(hasTwo));

export function page(spec) {
  const name = String([].concat(spec.title || spec.alt)[0]).replace(/[&<>]/g, "");
  const lang = hasTwo(spec) ? `<button id="lang" type="button">English</button>` : "";
  const script = lang ? `<script>(()=>{const b=document.getElementById('lang'),set=l=>{document.documentElement.lang=l;b.textContent=l==='en'?'中文':'English';document.dispatchEvent(new Event('langchange'))};b.onclick=()=>set(document.documentElement.lang==='en'?'zh-CN':'en');if(new URLSearchParams(location.search).get('lang')==='en')set('en')})()</script>` : "";
  return `<!DOCTYPE html>\n<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${name}</title><link rel="icon" href="data:,"><style>body{margin:0 auto;max-width:1040px;padding:24px 16px;background:#edf1f8}#lang{font:inherit}</style></head><body>${lang}\n${fragment(spec)}\n${assets()}\n${script}</body></html>\n`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [specPath, out] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  if (!specPath || !out) { console.error("usage: build.mjs <spec.json> <out.html> [--fragment]"); process.exit(2); }
  try {
    const spec = JSON.parse(fs.readFileSync(specPath, "utf8"));
    const html = process.argv.includes("--fragment") ? `${fragment(spec)}\n${assets()}\n` : page(spec);
    fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
    fs.writeFileSync(out, html);
    console.log(`[Status: OK] ${spec.type} → ${out}`);
  } catch (e) { console.error(`[Status: Critical] ${specPath}: ${e.message}`); process.exit(1); }
}
