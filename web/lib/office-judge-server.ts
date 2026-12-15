import "server-only";
import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import { parseJudgements } from "./office-judge";

const run = promisify(execFile);
const ROOT = path.resolve(process.cwd(), "..");
/** Stored scores; the script starts a detached judge run when finished sessions are unscored. */
export async function loadJudgements() {
  const { stdout } = await run(path.join(ROOT, ".venv/bin/python3"), [path.join(ROOT, "scripts/session_judge.py"), "--json"], { cwd: ROOT, timeout: 15000, maxBuffer: 2 * 1024 * 1024 });
  return parseJudgements(JSON.parse(stdout));
}
