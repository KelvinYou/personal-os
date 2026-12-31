import { appendFile, mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { expect, test } from "vitest";
import type { MonitorSnapshot } from "@/lib/game-script-monitor";
import { loadMonitor, loadTftReplay, monitorImage, watchMonitor } from "@/lib/game-script-monitor-server";
import { renderTftReplay } from "@/lib/tft-replay-html";

const t = "2026-12-31T00:01:00Z";
const jsonLines = (...rows: object[]) => rows.map(row => JSON.stringify(row) + "\n").join("");

test("TFT keeps shop reads with their source frame and labels the round-end capture separately", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "game-monitor-"));
  try {
    const game = "teamfight-tactics";
    const dir = path.join(root, "games", game);
    const match = "2026-12-31T00-00-00-000Z";
    const runs = path.join(dir, "screenshots", "runs", match);
    await mkdir(runs, { recursive: true });
    await writeFile(path.join(runs, "shop.png"), "test frame");
    await writeFile(path.join(runs, "r002-2-1.png"), "test frame");
    await writeFile(path.join(dir, "runlog.jsonl"), jsonLines(
      { t, match, stage: "2-1", shopEvidence: ["Jax", null], shot: `/old/checkout/screenshots/runs/${match}/shop.png` },
      { t, match, stage: "2-1", round: 2, hp: 83, gold: 0, after: null, team: ["Jax"], bought: ["Jax"],
        fielded: ["Jax1:0", "??:2"], bench: ["Lux", "?"], benchUsed: 2 },
    ) + '{"incomplete":');
    const { events } = await loadMonitor(game, root);
    expect(events).toMatchObject([
      { match, shot: `runs/${match}/r002-2-1.png`, frameLabel: "回合末截图", comparison: "round",
        tftRound: { hp: 83, level: null, gold: 0, remainingGold: null,
          units: [{ name: "Jax", stars: 1, items: 0 }, { name: null, stars: null, items: 2 }],
          bench: ["Lux", null], benchUsed: 2 },
        actions: [{ label: "买入", value: "Jax" }] },
      { shot: `runs/${match}/shop.png`, frameLabel: "商店识别原帧", comparison: "shop", shopSlots: ["Jax", null], reads: [{ value: "Jax" }, { value: "未识别" }] },
    ]);
    expect(events[0].id).not.toBe(events[1].id);
    await symlink(path.join(dir, "runlog.jsonl"), path.join(runs, "escape.png"));
    expect(await monitorImage(game, `runs/${match}/escape.png`, root)).toBeNull();
    expect(await monitorImage(game, "runs/../other.png", root)).toBeNull();
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("a Tower of Saviors watcher delivers completed observations and keeps the original drag path", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "game-monitor-"));
  const dir = path.join(root, "games", "tower-of-saviors");
  const log = path.join(dir, "runlog.jsonl");
  const received: MonitorSnapshot[] = [];
  let close: (() => void) | undefined;

  try {
    await mkdir(dir, { recursive: true });
    const board = "EHDLEWFHDWDFELHWDWFWFFDLFWEEFW";
    close = watchMonitor("tower-of-saviors", snapshot => received.push(snapshot), () => {}, root);
    await expect.poll(() => received.at(-1)).toEqual({ events: [] });
    await appendFile(log, jsonLines({ t, wave: 1, turn: 2, board, path: [[2, 1], [2, 0]], predicted: { combos: 8 } }));
    await expect.poll(() => received.at(-1)?.events).toMatchObject([{
      phase: "第 1 波 · 第 2 回合", shot: null, comparison: "board", board, route: [[2, 1], [2, 0]],
      actions: [{ label: "动作", value: "拖珠" }, { label: "预测 Combo", value: "8" }],
    }]);
  } finally {
    close?.();
    await rm(root, { recursive: true, force: true });
  }
});

test("TFT streams source pixels with zero and missed reads even before the evidence PNG is ready", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "game-recognition-"));
  const game = "teamfight-tactics";
  const match = "run";
  const gameDir = path.join(root, "games", game);
  const runs = path.join(gameDir, "screenshots", "runs", match);
  const log = path.join(gameDir, "runlog.jsonl");
  const snapshot: MonitorSnapshot[] = [];
  let close: (() => void) | undefined;
  try {
    await mkdir(runs, { recursive: true });
    await writeFile(log, jsonLines({
      t, match, stage: "4-1", shot: "screenshots/runs/run/source.png",
      recognition: { source: "hud", observedAt: t, width: 2340, height: 1080, regions: [
        { key: "timer", rect: [1471, 0, 48, 43], value: 0 },
        { key: "gold", rect: [2204, 936, 98, 66], value: null },
        { key: "hp", rect: [2300, 100, 98, 66], value: 50 },
      ] },
    }));
    close = watchMonitor(game, data => snapshot.push(data), () => {}, root);
    await expect.poll(() => snapshot.at(-1)?.events[0]).toMatchObject({
      shot: null, phase: "阶段 4-1", tftEvidence: { source: "hud", observedAt: t, regions: [
        { key: "timer", rect: [1471, 0, 48, 43], value: 0 },
        { key: "gold", rect: [2204, 936, 98, 66], value: null },
      ] },
    });
    await writeFile(path.join(runs, "source.png"), "test frame");
    await expect.poll(() => snapshot.at(-1)?.events[0].shot).toBe("runs/run/source.png");
  } finally {
    close?.();
    await rm(root, { recursive: true, force: true });
  }
});

test("TFT replay exports the selected game with its failure records and escapes log text", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "tft-replay-"));
  const game = "teamfight-tactics";
  const match = "2026-12-31T00-00-00-000Z";
  const gameDir = path.join(root, "games", game);
  try {
    await mkdir(gameDir, { recursive: true });
    await writeFile(path.join(gameDir, "runlog.jsonl"), jsonLines(
      { t, match, stage: "2-1", shopEvidence: ["<script>bad</script>", null] },
      { t, match, stage: "2-1", round: 1, team: ["Lux"], bought: ["Lux"],
        roster: [{ name: "Lux", at: [830, 790] }, { name: "Jax", at: [-20, 790] }] },
      { t, match, done: true, placement: 4 },
      { t, match, stage: "1-1", round: 1, team: ["Jax"] },
      { t, match: "different-match", stage: "3-1", round: 1, team: ["Zoe"] },
    ));
    const { events } = await loadMonitor(game, root);
    const first = events.find(event => event.phase === "阶段 2-1" && event.tftRound)!;
    const report = await loadTftReplay(match, first.id, root);
    expect(report?.map(event => event.label)).toEqual(["商店识别", "回合操作", "对局结束"]);
    let document = "";
    for await (const chunk of renderTftReplay(report!, match, first.id, async () => null)) document += chunk;
    expect(document).toContain("1 项未识别");
    expect(document).toContain("没有可用截图");
    expect(document).toContain("&lt;script&gt;bad&lt;/script&gt;");
    expect(document).toContain("脚本动作");
    expect(document).toContain("棋子站位");
    expect(first.tftRound?.positions).toEqual([{ name: "Lux", x: 830, y: 790 }]);
    expect(document).not.toContain("<script>bad</script>");
    expect(document).not.toContain("Jax");
    expect(await loadTftReplay(match, "missing", root)).toBeNull();
    expect(await loadTftReplay("../other", null, root)).toBeNull();
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
