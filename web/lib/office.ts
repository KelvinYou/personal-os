import "server-only";
import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import { parseOfficeSnapshot } from "./office-contract";

const run = promisify(execFile);
const ROOT = path.resolve(process.cwd(), "..");
/** `workspace`: this repo (3D office). `all`: every repo under home (agent board). */
export type OfficeScope = "workspace" | "all";
export async function loadOfficeSnapshot(scope: OfficeScope = "workspace") {
  const args = [path.join(ROOT, "scripts/office_monitor.py"), "--json", ...(scope === "all" ? ["--scope", "all"] : [])];
  const { stdout } = await run(path.join(ROOT, ".venv/bin/python3"), args, {
    cwd: ROOT, timeout: 10000, maxBuffer: 8 * 1024 * 1024,
  });
  return parseOfficeSnapshot(JSON.parse(stdout));
}
