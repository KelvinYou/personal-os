import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { readBotStop } from "./bot-stop";

export interface GameEval {
  at: string;
  game: string;
  task: string;
  policy: string;
  n: number;
  rawScore: number | null;
  score: number | null;
}

function parseEval(line: string): GameEval | null {
  try {
    const row = JSON.parse(line);
    if (typeof row?.at !== "string" || !Number.isFinite(Date.parse(row.at)) ||
        typeof row.game !== "string" || typeof row.task !== "string" || typeof row.policy !== "string" ||
        !Number.isInteger(row.n) || row.n < 1) return null;
    const rawScore = Number.isFinite(row.metrics?.score) ? row.metrics.score : null;
    return {
      at: row.at, game: row.game, task: row.task, policy: row.policy, n: row.n,
      rawScore,
      score: rawScore !== null && rawScore >= 0 && rawScore <= 1 ? rawScore : null,
    };
  } catch {
    return null;
  }
}

async function loadEvals(file: string) {
  const byGame = new Map<string, GameEval[][]>();
  try {
    const lines = (await readFile(file, "utf8")).trim().split("\n");
    const series = new Map<string, GameEval[]>();
    for (const line of lines) {
      const row = parseEval(line);
      if (!row) continue;
      const key = JSON.stringify([row.game, row.task, row.policy]);
      const history = series.get(key);
      if (history) history.push(row);
      else series.set(key, [row]);
    }
    // Keep chronological history per task/policy and show the most recent series first.
    const histories = [...series.values()].map(rows => rows.sort((a, b) => Date.parse(a.at) - Date.parse(b.at)));
    histories.sort((a, b) => Date.parse(b.at(-1)!.at) - Date.parse(a.at(-1)!.at));
    for (const history of histories) {
      const id = history[0].game;
      const group = byGame.get(id);
      if (group) group.push(history);
      else byGame.set(id, [history]);
    }
    return { byGame, unavailable: false };
  } catch (error) {
    return { byGame, unavailable: (error as NodeJS.ErrnoException).code !== "ENOENT" };
  }
}

export async function loadGameScriptLab(root = path.resolve(process.cwd(), "../../game-script-lab")) {
  const gamesRoot = path.join(root, "games");
  const entries = await readdir(gamesRoot, { withFileTypes: true }).catch(() => null);
  if (!entries) return null;
  const { byGame, unavailable } = await loadEvals(path.join(root, "eval-results.jsonl"));
  const games = await Promise.all(entries.filter(entry => entry.isDirectory()).map(async ({ name: id }) => {
    const dir = path.join(gamesRoot, id);
    const readme = await readFile(path.join(dir, "README.md"), "utf8").catch(() => null);
    if (readme === null) return null;
    const title = /^# (.+)$/m.exec(readme)?.[1].trim().replace(/\s*\([^()]+\)$/, "").replace(/\s+experiment$/i, "") || id;
    const stop = await readBotStop(title, path.join(dir, "screenshots", "last-stop.txt"));
    const histories = byGame.get(id) ?? [];
    return { id, title, stop, evals: histories.map(rows => rows.at(-1)!), histories };
  }));
  return {
    games: games.filter(game => game !== null).sort((a, b) =>
      Number(Boolean(b.stop)) - Number(Boolean(a.stop)) || a.title.localeCompare(b.title)),
    evalsUnavailable: unavailable,
  };
}
