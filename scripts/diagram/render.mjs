// Render a flat explainer diagram from a spec: node scripts/diagram/render.mjs <spec.json> [outDir] [--still|--lint]
// Outputs <outDir>/<name>.png (2x), diagram.html (standalone, editable), and when the spec has steps
// <name>.mp4 + <name>.gif (needs ffmpeg). Style tokens: scripts/diagram/tokens.json.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { expandLanes } from "./lanes.mjs";
import { expandGrid } from "./grid.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const { chromium } = createRequire(path.join(root, "web/package.json"))("@playwright/test");
const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const stillOnly = process.argv.includes("--still");
const lintOnly = process.argv.includes("--lint"); // report Diagram.lint findings and exit 1 on errors; writes only the .html
if (!args[0]) { console.error("usage: render.mjs spec.json [outDir] [--still]"); process.exit(2); }
const specPath = path.resolve(args[0]);
const outDir = path.resolve(args[1] || path.dirname(specPath));
const name = path.basename(specPath, ".json").replace(/\.spec$/, "");
const spec = expandGrid(expandLanes(JSON.parse(fs.readFileSync(specPath, "utf8")))); // swimlane specs expand to panels/nodes/edges
const tokens = JSON.parse(fs.readFileSync(path.join(here, "tokens.json"), "utf8"));
const W = spec.canvas?.w || tokens.canvas.w, H = spec.canvas?.h || tokens.canvas.h;

fs.mkdirSync(outDir, { recursive: true });
const html = fs.readFileSync(path.join(here, "template.html"), "utf8")
  .replace("__TITLE__", () => `${spec.title?.text ?? name} ${spec.title?.pill ?? ""}`.trim())
  .replace("__BG__", (() => { const n = spec.theme ?? tokens.defaultTheme; return (n && n !== "classic" && tokens.themes?.[n]?.bg) || tokens.canvas.bg; })())
  .replace("%%TOKENS%%", () => JSON.stringify(tokens))
  .replace("%%SPEC%%", () => JSON.stringify(spec))
  .replace("%%KIT%%", () => fs.readFileSync(path.join(here, "kit.js"), "utf8"));
const htmlPath = path.join(outDir, `${name}.html`);
fs.writeFileSync(htmlPath, html);

const browser = await chromium.launch({ channel: process.env.CHROME_PATH ? undefined : "chrome", executablePath: process.env.CHROME_PATH });
try {
  const shot = async (scale, file, t) => {
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: scale });
    await page.goto(pathToFileURL(htmlPath).href);
    await page.evaluate(() => document.fonts.ready);
    const duration = await page.evaluate(() => window.DURATION);
    const size = await page.evaluate(() => { const s = document.querySelector("#s"); return { w: +s.getAttribute("width"), h: +s.getAttribute("height") }; });
    if (size.h > H || size.w > W) await page.setViewportSize({ width: Math.max(W, size.w), height: Math.max(H, size.h) }); // the legend may grow the canvas
    return { page, duration };
  };
  const { page: still, duration } = await shot(tokens.export.scale);
  const findings = await still.evaluate(() => window.LINT());
  for (const f of findings) console.error(`[${f.severity === "error" ? "Status: Critical" : "Status: Warning"}] ${name}: ${f.rule}: ${f.msg}`);
  const errors = findings.filter((f) => f.severity === "error").length;
  if (lintOnly) {
    console.log(JSON.stringify({ ok: !errors, spec: path.relative(root, specPath), errors, warnings: findings.length - errors }));
    process.exitCode = errors ? 1 : 0;
  } else {
  await still.locator("#s").screenshot({ path: path.join(outDir, `${name}.png`) });
  const result = { png: `${name}.png`, html: `${name}.html`, lint: { errors, warnings: findings.length - errors } };
  if (duration > 0 && !stillOnly) {
    const { page } = await shot(1);
    const fps = tokens.anim.fps, n = Math.round(duration * fps);
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "diagram-"));
    for (let i = 0; i < n; i++) {
      await page.evaluate((t) => window.setT(t), (i * duration) / n);
      await page.locator("#s").screenshot({ path: path.join(tmp, `f-${String(i).padStart(4, "0")}.png`) });
    }
    const inp = ["-loglevel", "error", "-y", "-framerate", String(fps), "-i", path.join(tmp, "f-%04d.png")];
    execFileSync("ffmpeg", [...inp, "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2", "-c:v", "libx264", "-preset", "slow", "-crf", String(tokens.export.crf), "-pix_fmt", "yuv420p", "-movflags", "+faststart", path.join(outDir, `${name}.mp4`)]);
    execFileSync("ffmpeg", [...inp, "-vf", `scale=${tokens.export.gifWidth}:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse=dither=none`, "-loop", "0", path.join(outDir, `${name}.gif`)]);
    fs.rmSync(tmp, { recursive: true, force: true });
    Object.assign(result, { mp4: `${name}.mp4`, gif: `${name}.gif`, seconds: duration, frames: n });
  }
  console.log(JSON.stringify({ ok: true, outDir, ...result }));
  }
} finally { await browser.close(); }
