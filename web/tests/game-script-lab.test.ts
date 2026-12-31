import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { expect, test } from "vitest";
import { loadGameScriptLab } from "@/lib/game-script-lab";

test("lists local games and keeps the latest eval for each task and policy", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "game-script-lab-"));
  try {
    expect(await loadGameScriptLab(root)).toBeNull();
    const game = path.join(root, "games/example");
    await mkdir(path.join(game, "screenshots"), { recursive: true });
    await writeFile(path.join(game, "README.md"), "# Example\n");
    expect((await loadGameScriptLab(root))?.games).toMatchObject([{ id: "example", stop: null, evals: [] }]);

    const record = { at: "2026-12-30T12:00:00Z", game: "example", task: "board", policy: "baseline", n: 1, metrics: { score: 0 } };
    const rows = [
      { ...record, at: "2026-12-29T12:00:00Z", metrics: { score: 4 } },
      record,
      { ...record, policy: "random" },
      { ...record, at: "2026-12-31T12:00:00Z", n: 3, metrics: { score: 0.75 } },
      { ...record, game: "unlisted" },
    ];
    await writeFile(path.join(root, "eval-results.jsonl"), rows.map(row => JSON.stringify(row)).join("\n") + '\n{"partial":');
    await writeFile(path.join(game, "screenshots/last-stop.txt"), "STOPPED: no progress\n");

    expect((await loadGameScriptLab(root))?.games).toMatchObject([{
      id: "example",
      title: "Example",
      stop: { reason: "no progress" },
      evals: [
        { task: "board", policy: "baseline", score: 0.75, n: 3 },
        { task: "board", policy: "random", score: 0, n: 1 },
      ],
      histories: [
        [{ score: null, rawScore: 4, n: 1 }, { score: 0, n: 1 }, { score: 0.75, n: 3 }],
        [{ score: 0, n: 1 }],
      ],
    }]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
