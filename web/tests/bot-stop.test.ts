import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { expect, test } from "vitest";
import { loadBotStops } from "@/lib/bot-stop";

test("a bot is reported only while its last-stop file exists", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "bot-stop-"));
  expect(await loadBotStops(root)).toEqual([]);
  const dir = path.join(root, "game-script-lab/games/tower-of-saviors/screenshots");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, "last-stop.txt"), "STOPPED: battle: no damage\n");
  expect(await loadBotStops(root)).toMatchObject([{ name: "神魔之塔", reason: "battle: no damage" }]);
  const social = path.join(root, "social-lab/data");
  await mkdir(social, { recursive: true });
  await writeFile(path.join(social, "xhs-last-stop.txt"), "STOPPED: demo: album not found\n");
  expect((await loadBotStops(root)).map(stop => stop.name)).toEqual(["神魔之塔", "XHS 发帖"]);
  await rm(root, { recursive: true });
});
