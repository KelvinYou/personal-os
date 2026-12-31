import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import type { DailyData } from "./daily";

const run = promisify(execFile);
const ROOT = path.resolve(process.cwd(), "..");

export async function loadDaily(days?: number): Promise<DailyData | null> {
  try {
    const args = [path.join(ROOT, "scripts", "overview_daily.py")];
    if (days !== undefined) args.push("--days", String(days));
    const { stdout } = await run(path.join(ROOT, ".venv", "bin", "python3"), args, { cwd: ROOT });
    return JSON.parse(stdout) as DailyData;
  } catch {
    return null;
  }
}
