import { readFile } from "node:fs/promises";
import { tftBoardPoint, tftEvidenceFor, tftReading, tftReadLabels, tftRoundReference,
  type MonitorEvent, type TftEvidence, type TftPosition } from "./game-script-monitor";

const time = new Intl.DateTimeFormat("zh-CN", { timeZone: "Asia/Kuala_Lumpur", dateStyle: "medium", timeStyle: "medium" });
const html = (value: string | number) => String(value).replace(/[&<>"']/g,
  char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char);

const css = `
*{box-sizing:border-box}
:root{color-scheme:light dark;--paper:light-dark(#eef1f7,#151d2d);--card:light-dark(#fff,#202c40);
--ink:light-dark(#18253b,#edf2fa);--muted:light-dark(#536581,#b7c7de);--line:light-dark(#ccd7e6,#43526b);
--accent:light-dark(#264bb8,#a9beff);--miss:light-dark(#8a490a,#ffc587)}
body{margin:0;background:var(--paper);color:var(--ink);font:1rem/1.55 system-ui,sans-serif}
main{max-width:68rem;margin:auto;padding:clamp(.8rem,4vw,3rem)}
h1,h2,p,ul,dl,dd,figure{margin:0} h1{font-size:clamp(1.6rem,4vw,2.5rem)}
header p,small,figcaption{color:var(--muted)}
nav{display:flex;flex-wrap:wrap;gap:.4rem;margin:1rem 0}
nav a{padding:.2rem .65rem;color:var(--accent);border:1px solid var(--line);border-radius:.35rem}
a:focus-visible,summary:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
article{margin:.65rem 0;background:var(--card);border:1px solid var(--line);border-radius:.55rem;overflow:hidden}
summary{padding:.55rem .8rem;cursor:pointer}
.body{padding:0 .8rem .85rem;display:grid;gap:.65rem}
.stats{display:flex;flex-wrap:wrap;gap:.3rem .85rem}
.stats div{display:flex;gap:.25rem;overflow-wrap:anywhere}
.stats dt{color:var(--muted)} .missing{color:var(--miss)}
figure{max-width:56rem} figcaption{margin-bottom:.3rem;font-size:.85rem}
.frame{position:relative;background:#101620}
.frame img{display:block;width:100%;height:auto}
.box{position:absolute;border:2px solid #a2f3d6;color:#a2f3d6;box-shadow:0 0 0 1px #121921}
.box.missing,.box.reference{border-style:dashed}
.box.missing{border-color:#ffc587;color:#ffc587}
.box.reference:not(.missing){border-color:#afe5fd;color:#afe5fd}
.box span{position:absolute;right:0;bottom:100%;background:#101620;padding:0 .25rem;font-size:.75rem;white-space:nowrap}
.box.top span{top:100%;bottom:auto}
.layouts{display:grid;gap:.3rem}
.formation{position:relative;width:min(100%,28rem);aspect-ratio:1.9;margin:.35rem 0;border:1px solid var(--line);
background:repeating-linear-gradient(0deg,transparent 0 24%,var(--line) 24% 25%),
repeating-linear-gradient(90deg,transparent 0 13.6%,var(--line) 13.6% 14.3%)}
.formation span{position:absolute;left:.2rem;font-size:.75rem;background:var(--card);color:var(--muted)}
.formation .front{top:.2rem}.formation .back{bottom:.2rem}
.formation strong{position:absolute;transform:translate(-50%,-50%);display:grid;place-items:center;
width:1.5rem;height:1.5rem;border-radius:50%;border:1px solid var(--accent);background:var(--card);color:var(--accent);font-size:.75rem}
.positionNames{display:flex;flex-wrap:wrap;gap:.2rem 1.5rem;margin:.25rem 0;padding-inline-start:1.35rem}
`;

function fields(entries: MonitorEvent["reads"]) {
  return entries.length ? `<dl class="stats">${entries.map(({ label, value }) =>
    `<div><dt>${html(label)}</dt><dd>${html(value)}</dd></div>`).join("")}</dl>` : "";
}

function boxes(regions: TftEvidence["regions"], width: number, height: number, reference: boolean) {
  return regions.map(({ rect: [x, y, w, h], value }, index) =>
    `<div class="box ${reference ? "reference" : ""} ${value === null ? "missing" : ""} ${y < 40 ? "top" : ""}" style="left:${x / width * 100}%;top:${y / height * 100}%;width:${w / width * 100}%;height:${h / height * 100}%"><span>${index + 1}</span></div>`).join("");
}

function recognitionList(regions: TftEvidence["regions"], reference: boolean, event: MonitorEvent) {
  return regions.length ? `<ol class="layouts">${regions.map(region => {
    const label = reference && region.key === "gold" && event.tftRound?.remainingGold === null
      ? "操作前金币" : tftReadLabels[region.key];
    return `<li${region.value === null ? ' class="missing"' : ""}>${html(label)} · ${
      html(reference && region.value === null ? "无读数" : tftReading(region))}</li>`;
  }).join("")}</ol>` : "";
}

function formation(positions: TftPosition[], recorded: boolean) {
  if (!positions.length) return "";
  return `<section aria-label="棋子站位"><strong>棋子站位</strong>
<div class="formation" role="img" aria-label="上方为前排，下方为后排"><span class="front">前排</span><span class="back">后排</span>
${positions.map((point, index) => {
    const { left, top } = tftBoardPoint(point);
    return `<strong style="left:${left}%;top:${top}%">${index + 1}</strong>`;
  }).join("")}</div>
${recorded ? `<ol class="positionNames">${positions.map(point => `<li>${html(point.name ?? "未识别")}</li>`).join("")}</ol>`
    : `<small>从回合截图检测到 ${positions.length} 个血条位置，旧日志没有对应棋子名。</small>`}</section>`;
}

export async function* renderTftReplay(events: MonitorEvent[], match: string, focus: string | null,
  imagePath: (shot: string) => Promise<string | null>, legacyPositions?: (shot: string) => Promise<TftPosition[]>) {
  const rounds = events.filter(event => event.tftRound);
  const sources = events.flatMap(event => tftEvidenceFor(event)?.regions ?? []);
  const last = events[events.length - 1];
  const nav = events.flatMap((event, index) => event.tftRound || event.kind !== "step"
    ? [`<a href="#record-${index + 1}">${html(event.tftRound ? event.phase : event.label)}</a>`] : []);
  yield `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'">
<title>TFT 对局证据复盘</title><style>${css}</style><main><header>
<h1>TFT 对局证据复盘</h1><p>${html(time.format(new Date(events[0].at)))} 至 ${html(time.format(new Date(last.at)))} MYT</p>
<p>${rounds.length} 笔回合 · ${events.length} 笔记录 · ${sources.length ? `${sources.filter(region => region.value === null).length} 项未识别` : "无识别原帧记录"}</p>
<small>运行 ${html(match)} · ${last.kind === "step" ? "导出时尚无结束记录" : html(last.label)}</small></header>
<nav aria-label="跳到回合">${nav.join("")}</nav><section aria-label="按时间排列的对局记录">`;
  for (const [index, event] of events.entries()) {
    const evidence = tftEvidenceFor(event);
    const path = event.shot ? await imagePath(event.shot) : null;
    const image = path ? await readFile(path).catch(() => null) : null;
    const png = image && image.length >= 24 && image.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"));
    const width = png ? image.readUInt32BE(16) : 0;
    const height = png ? image.readUInt32BE(20) : 0;
    const reference = !evidence && !!event.tftRound;
    const regions = evidence?.regions ?? tftRoundReference(event, width, height);
    const aligned = width > 0 && height > 0 && (!evidence || width === evidence.width && height === evidence.height);
    const frameLabel = reference && regions.length
      ? "回合末截图 · 编号为位置参考，读数来自回合日志" : event.frameLabel ?? "记录截图";
    const missed = evidence?.regions.filter(region => region.value === null).length ?? 0;
    const recorded = event.tftRound?.positions;
    const positions = recorded ?? (event.tftRound && event.shot && path && legacyPositions
      ? await legacyPositions(event.shot) : []);
    yield `<article id="record-${index + 1}"><details${event.id === focus || event.tftRound || event.kind !== "step" ? " open" : ""}>
<summary><strong>${html(event.phase)} · ${html(event.label)}</strong> <small>${html(time.format(new Date(event.at)))}</small>
${missed ? ` <span class="missing">${missed} 项未识别</span>` : ""}</summary><div class="body">
${png && image ? `<figure><figcaption>${html(frameLabel)}${evidence && !aligned ? " · 尺寸与读取坐标不符" : ""}</figcaption>
<div class="frame"><img alt="${html(event.phase)}截图" width="${width}" height="${height}" loading="lazy" src="data:image/png;base64,${image.toString("base64")}">
${aligned ? boxes(regions, width, height, reference) : ""}</div></figure>` : "<p>没有可用截图。</p>"}
${recognitionList(regions, reference, event)}${evidence ? "" : fields(event.reads)}
${formation(positions, Boolean(recorded?.length))}
${event.actions.length ? `<div><strong>脚本动作</strong>${fields(event.actions)}</div>` : ""}
</div></details></article>`;
  }
  yield "</section></main></html>";
}
