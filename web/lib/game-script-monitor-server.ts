import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream, watch } from "node:fs";
import { open, realpath, stat } from "node:fs/promises";
import path from "node:path";
import { createInterface } from "node:readline";
import { promisify } from "node:util";
import { tftReadLabels, tftSourceLabels, type MonitorEvent, type MonitorGame, type MonitorSnapshot,
  type TftEvidence, type TftPosition, type TftRound } from "./game-script-monitor";

const lab = path.resolve(process.cwd(), "../../game-script-lab");
const directory = (game: MonitorGame, root = lab) => path.join(root, "games", game);
const imagePattern = /^(runs\/[\w.-]+\/|stops\/)[\w.-]+\.png$/i;
const logWindowBytes = 256 * 1024;
const recentEventCount = 30;
const replayMatchPattern = /^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z$/;

function eventId(at: string, line: string) {
  return `${at}/${createHash("sha256").update(line).digest("base64url")}`;
}

function shotKey(gameDir: string, raw: unknown) {
  if (typeof raw !== "string") return null;
  const prefix = path.join(gameDir, "screenshots");
  const marker = "/screenshots/";
  // Older notes may contain the absolute location of a different Lab checkout.
  const relative = raw.startsWith("screenshots/") ? raw.slice("screenshots/".length)
    : raw.startsWith(prefix + "/") ? raw.slice(prefix.length + 1)
    : raw.startsWith("/") && raw.includes(marker) ? raw.slice(raw.lastIndexOf(marker) + marker.length)
    : "";
  return imagePattern.test(relative) ? relative : null;
}

export async function monitorImage(game: MonitorGame, key: string, root = lab) {
  if (!imagePattern.test(key) || key.split("/").some(part => part === "." || part === "..")) return null;
  try {
    const gameDir = await realpath(directory(game, root));
    const screenshots = path.join(gameDir, "screenshots");
    const file = await realpath(path.join(screenshots, key));
    if (!file.startsWith(screenshots + path.sep) || !(await stat(file)).isFile()) return null;
    return file;
  } catch {
    return null;
  }
}

type Row = Record<string, unknown>;

function record(value: unknown): Row {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Row : {};
}

function field(label: string, value: unknown): MonitorEvent["reads"] {
  if (typeof value === "boolean") return [{ label, value: value ? "是" : "否" }];
  if (typeof value === "number" && Number.isFinite(value) || typeof value === "string" && value.length > 0) {
    return [{ label, value: String(value) }];
  }
  if (Array.isArray(value) && value.length && value.every(item => item === null || typeof item === "string")) {
    return [{ label, value: value.map(item => item ?? "未识别").join(" · ") }];
  }
  return [];
}

function count(value: unknown) {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : null;
}

function unitName(value: unknown) {
  return typeof value === "string" && value.trim() && value !== "?" ? value : null;
}

function tftPosition(at: unknown, name: unknown): TftPosition[] {
  if (!Array.isArray(at) || at.length !== 2) return [];
  const [x, y] = at;
  if (!Number.isFinite(x) || !Number.isFinite(y) || x < 540 || x > 1850 || y < 330 || y > 895) return [];
  return [{ x, y, name: unitName(name) }];
}

const readPositions = promisify(execFile);

export async function loadLegacyTftPositions(shot: string, root = lab): Promise<TftPosition[]> {
  if (!/^runs\/[\w.-]+\/r\d+-\d+-\d+\.png$/.test(shot)) return [];
  const image = await monitorImage("teamfight-tactics", shot, root);
  if (!image) return [];
  const reader = path.join(directory("teamfight-tactics", root), "replay-positions.mjs");
  try {
    const { stdout } = await readPositions(process.execPath, [reader, image], { timeout: 5000 });
    const bars: unknown = JSON.parse(stdout);
    return Array.isArray(bars) ? bars.flatMap(at => tftPosition(at, null)) : [];
  } catch { return []; }
}

function tftRound(row: Row): TftRound {
  const units = Array.isArray(row.fielded) ? row.fielded.flatMap(value => {
    // Lab records each observed unit as name + star rank + ":" + item count.
    const unit = typeof value === "string" ? /^(.*?)([1-4?]):(\d+)$/.exec(value) : null;
    return unit ? [{ name: unitName(unit[1]), stars: count(Number(unit[2])), items: count(Number(unit[3])) }] : [];
  }) : [];
  const positions = Array.isArray(row.roster) ? row.roster.flatMap(item => {
    const { at, name } = record(item);
    return tftPosition(at, name);
  }) : [];
  return {
    hp: count(row.hp), level: count(row.level), gold: count(row.gold), remainingGold: count(row.after),
    units: units.length > 0 ? units : Array.isArray(row.team)
      ? row.team.map(name => ({ name: unitName(name), stars: null, items: null })) : [],
    bench: Array.isArray(row.bench) ? row.bench.map(unitName) : [],
    benchUsed: count(row.benchUsed),
    ...(positions.length ? { positions } : {}),
  };
}

function tftEvidence(row: Row): TftEvidence | undefined {
  const { source, width, height, regions, observedAt } = record(row.recognition);
  if (typeof source !== "string" || !Object.hasOwn(tftSourceLabels, source) ||
      typeof width !== "number" || !Number.isSafeInteger(width) || width <= 0 ||
      typeof height !== "number" || !Number.isSafeInteger(height) || height <= 0 ||
      typeof observedAt !== "string" || !Number.isFinite(Date.parse(observedAt)) || !Array.isArray(regions)) return;
  const boxes = regions.flatMap<TftEvidence["regions"][number]>(item => {
    const { key, rect, value, detail } = record(item);
    if (typeof key !== "string" || !Object.hasOwn(tftReadLabels, key) ||
        !Array.isArray(rect) || rect.length !== 4 || !rect.every(n => typeof n === "number" && Number.isSafeInteger(n)) ||
        !(value === null || typeof value === "number" && Number.isFinite(value) || typeof value === "string" && value.trim())) return [];
    const [x, y, w, h] = rect;
    if (x < 0 || y < 0 || w <= 0 || h <= 0 || x + w > width || y + h > height) return [];
    return [{ key: key as keyof typeof tftReadLabels, rect: [x, y, w, h], value, detail: detail === "estimate" ? detail : undefined }];
  });
  if (boxes.length) return { source: source as TftEvidence["source"], observedAt, width, height, regions: boxes };
}

function tft(row: Row, gameDir: string): Omit<MonitorEvent, "id" | "at"> | null {
  const stage = typeof row.stage === "string" ? row.stage : typeof row.foe === "string" ? row.foe : null;
  const phase = stage ? `阶段 ${stage}` : typeof row.round === "number" ? `回合 ${row.round}` : "对局";
  let shot = shotKey(gameDir, row.shot);
  if (!shot && Array.isArray(row.fielded) && typeof row.match === "string" && /^[\w-]+$/.test(row.match)
    && typeof row.round === "number" && Number.isSafeInteger(row.round) && stage && /^\d+-\d+$/.test(stage)) {
    shot = `runs/${row.match}/r${String(row.round).padStart(3, "0")}-${stage}.png`;
  }
  if (typeof row.stop === "string" || row.done) {
    return { phase, label: row.stop ? "脚本停止" : "对局结束", shot, frameLabel: "结束截图",
      kind: row.stop ? "stop" : "result",
      reads: [...field("名次", row.placement), ...field("等级", row.level)],
      actions: field("停止原因", row.stop) };
  }
  if (Array.isArray(row.shopEvidence)) {
    const shopSlots = row.shopEvidence.slice(0, 5).map(offer => typeof offer === "string" && offer.trim() ? offer : null);
    return { phase, label: "商店识别", kind: "step", shot, frameLabel: "商店识别原帧", comparison: "shop", shopSlots,
      reads: shopSlots.flatMap((offer, index) => field(`卡位 ${index + 1}`, offer ?? "未识别")), actions: [] };
  }
  const evidence = tftEvidence(row);
  if (evidence) {
    return { phase: row.unread && stage ? `上次阶段 ${stage}` : phase, label: `${tftSourceLabels[evidence.source]}识别`,
      kind: "step", shot, frameLabel: "识别原帧", tftEvidence: evidence,
      reads: evidence.regions.map(({ key, value }) => ({ label: tftReadLabels[key], value: String(value ?? "未识别") })),
      actions: [] };
  }
  if (typeof row.round === "number" && stage && (Array.isArray(row.team) || row.planningCutoff)) {
    return { phase, label: row.planningCutoff ? "备战时间到" : "回合操作", kind: "step", shot, frameLabel: "回合末截图", comparison: "round",
      tftRound: tftRound(row), reads: [...field("生命值", row.hp), ...field("等级", row.level), ...field("金币（操作前）", row.gold),
        ...field("上场阵容", row.team), ...field("备战席", row.bench)],
      actions: [...field("买入", row.bought), ...field("合成", row.crafted),
        ...field("刷新", row.rolls), ...field("购买经验", row.xp), ...field("剩余金币", row.after)] };
  }
  if (row.augment || Array.isArray(row.offer) || row.carousel || row.carouselWant || row.skippedShop || row.heldShop || row.settledBuy
    || row.rankedLobby || row.fieldEvidence || row.lootEvidence) {
    return { phase, label: row.augment ? "海克斯选择" : Array.isArray(row.offer) ? "道具选择"
      : row.carousel || row.carouselWant ? "选秀" : row.rankedLobby ? "排位大厅"
      : row.fieldEvidence ? "上场人数检查" : row.lootEvidence ? "拾取战利品" : "买牌判断",
      kind: "step", shot, frameLabel: "事件截图",
      reads: [...field("候选", row.offers ?? row.offer ?? row.offered), ...field("金币", row.balance),
        ...field("上场阵容", row.team), ...field("人数状态", row.headcount)],
      actions: [...field("选择", row.augment ?? row.took ?? row.carouselWant), ...field("买入", row.settledBuy),
        ...field("保留商店", row.heldShop), ...field("跳过", row.skippedShop),
        ...field("原因", row.reason), ...field("大厅状态", row.rankedLobby)] };
  }
  return null;
}

export async function loadTftReplay(match: string, focus: string | null, root = lab) {
  if (!replayMatchPattern.test(match)) return null;
  const gameDir = directory("teamfight-tactics", root);
  const log = path.join(gameDir, "runlog.jsonl");
  const size = (await stat(log).catch(() => null))?.size;
  if (!size) return null;
  const reader = createInterface({ input: createReadStream(log, { end: size - 1 }), crlfDelay: Infinity });
  const events: MonitorEvent[] = [];
  let segment: MonitorEvent[] = [];
  for await (const line of reader) {
    let row: Row;
    try { row = record(JSON.parse(line)); } catch { continue; }
    if (row.match !== match || typeof row.t !== "string" || !Number.isFinite(Date.parse(row.t))) continue;
    const shot = shotKey(gameDir, row.shot);
    const fallback = shot ? { phase: typeof row.stage === "string" ? `阶段 ${row.stage}`
      : typeof row.after === "string" ? `阶段 ${row.after}之后` : "对局",
      label: row.unread ? "阶段未识别" : "记录截图", kind: "step" as const, shot,
      frameLabel: "事件截图", reads: [], actions: [] } : null;
    const entry = tft(row, gameDir) ?? fallback;
    if (!entry) continue;
    const event = { ...entry, at: row.t, id: eventId(row.t, line), match };
    events.push(event);
    segment.push(event);
    if (event.kind === "result") {
      if (focus && segment.some(item => item.id === focus)) return segment;
      segment = [];
    }
  }
  if (focus) return segment.some(item => item.id === focus) ? segment : null;
  return events.length ? events : null;
}

function tos(row: Row, gameDir: string): Omit<MonitorEvent, "id" | "at"> | null {
  const board = typeof row.board === "string" && /^[WFELDH?]{30}$/.test(row.board) ? row.board : undefined;
  const route = Array.isArray(row.path) && row.path.every(point => Array.isArray(point) && point.length === 2 &&
    Number.isInteger(point[0]) && point[0] >= 0 && point[0] < 5 && Number.isInteger(point[1]) && point[1] >= 0 && point[1] < 6)
    ? row.path as MonitorEvent["route"] : undefined;
  const phase = typeof row.wave === "number" ? `第 ${row.wave} 波${typeof row.turn === "number" ? ` · 第 ${row.turn} 回合` : ""}`
    : typeof row.step === "number" ? `步骤 ${row.step}` : "战斗";
  const shot = shotKey(gameDir, row.shot ?? row.file);
  if (!board && !row.stop && !row.action && !shot) return null;
  const predicted = record(row.predicted);
  return { phase, label: row.stop ? "脚本停止" : board ? "棋盘识别" : "画面判断", kind: row.stop ? "stop" : "step",
    shot, frameLabel: board ? (route?.length ? "拖珠前原帧" : "棋盘截图") : "事件截图",
    comparison: board ? "board" : undefined, board, route: row.pulledCard ? undefined : route,
    reads: [...field("识别画面", row.screen), ...field("队伍生命值", typeof row.teamPct === "number" ? `${Math.round(row.teamPct * 100)}%` : null),
      ...field("敌方规则", Array.isArray(row.ruleTexts) ? row.ruleTexts : undefined),
      ...field("OCR 文字", typeof row.text === "string" ? row.text : undefined)],
    actions: [...field("动作", row.action ?? (route?.length ? (row.pulledCard ? "拉角色珠" : "拖珠") : null)),
      ...field("步数", predicted.steps), ...field("预测 Combo", predicted.combos),
      ...field("路线满足规则", row.satisfied), ...field("停止原因", row.stop)] };
}

export async function loadMonitor(game: MonitorGame, root = lab): Promise<MonitorSnapshot> {
  const gameDir = directory(game, root);
  let handle;
  try {
    handle = await open(path.join(gameDir, "runlog.jsonl"), "r");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return { events: [] };
    throw error;
  }

  try {
    const { size } = await handle.stat();
    const start = Math.max(0, size - logWindowBytes);
    const buffer = Buffer.alloc(size - start);
    const { bytesRead } = await handle.read(buffer, 0, buffer.length, start);
    const lines = buffer.subarray(0, bytesRead).toString("utf8").split("\n");
    if (start > 0) lines.shift();
    lines.pop(); // The writer may still be appending the last line.
    const events: MonitorEvent[] = [];
    let lastTftEvidence: MonitorEvent | undefined;
    let foundEvidence = false;
    for (let index = lines.length - 1; index >= 0; index--) {
      if (events.length >= recentEventCount && (game !== "teamfight-tactics" || foundEvidence)) break;
      let row: Row;
      try { row = record(JSON.parse(lines[index])); } catch { continue; }
      if (typeof row.t !== "string" || !Number.isFinite(Date.parse(row.t))) continue;
      const event = game === "teamfight-tactics" ? tft(row, gameDir) : tos(row, gameDir);
      if (!event) continue;
      // A timestamp can occur twice; hash the original line for a stable replay selection.
      const id = eventId(row.t, lines[index]);
      const match = game === "teamfight-tactics" && typeof row.match === "string" && row.match ? row.match : undefined;
      const entry = { ...event, match, id, at: row.t };
      if (events.length < recentEventCount) {
        events.push(entry);
        if ((event.tftEvidence || event.shopSlots?.length) && event.shot) foundEvidence = true;
      } else if ((event.tftEvidence || event.shopSlots?.length) && event.shot && await monitorImage(game, event.shot, root)) {
        lastTftEvidence = entry;
        foundEvidence = true;
      }
    }
    return { ...(lastTftEvidence ? { lastTftEvidence } : {}), events: await Promise.all(events.map(async event => event.shot &&
      !await monitorImage(game, event.shot, root) ? { ...event, shot: null } : event)) };
  } finally {
    await handle.close();
  }
}

export function watchMonitor(game: MonitorGame, emit: (data: MonitorSnapshot) => void, fail: () => void, root = lab) {
  let reading = false;
  let dirty = false;
  let closed = false;
  const refresh = async () => {
    if (closed) return;
    if (reading) { dirty = true; return; }
    reading = true;
    try {
      do {
        dirty = false;
        const snapshot = await loadMonitor(game, root);
        if (!closed) emit(snapshot);
      } while (dirty && !closed);
    } catch {
      if (!closed) fail();
    } finally {
      reading = false;
    }
  };
  const watcher = watch(directory(game, root), { recursive: true }, (_event, filename) => {
    if (!filename || filename === "runlog.jsonl" || /^screenshots\/.*\.png$/.test(filename)) void refresh();
  });
  watcher.on("error", fail);
  void refresh();
  return () => {
    closed = true;
    watcher.close();
  };
}
