import { readFile, stat } from "node:fs/promises";
import path from "node:path";

export interface BotStop { name: string; reason: string; at: string }

// Each script writes its file when it stops and removes it on the next start.
const bots = [
  { name: "神魔之塔", file: "game-script-lab/games/tower-of-saviors/screenshots/last-stop.txt" },
  { name: "XHS 发帖", file: "social-lab/data/xhs-last-stop.txt" },
];

/** Stopped bots in the repos beside Personal-OS; a missing file means nothing to report. */
export async function loadBotStops(devRoot = path.resolve(process.cwd(), "../..")): Promise<BotStop[]> {
  const found = await Promise.all(bots.map(async ({ name, file }) => {
    try {
      const full = path.join(devRoot, file);
      const [text, info] = await Promise.all([readFile(full, "utf8"), stat(full)]);
      return { name, reason: text.trim().replace(/^STOPPED:\s*/, "").slice(0, 200), at: info.mtime.toISOString() };
    } catch { return null; }
  }));
  return found.filter(stop => stop !== null);
}
