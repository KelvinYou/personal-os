import "server-only";
import { spawn } from "node:child_process";
import { realpath } from "node:fs/promises";
import path from "node:path";
import type { SocialReport } from "./social-lab";

/** Sibling repo (config/projects.yaml); its data/ is private and stays there. */
export const SOCIAL_LAB = process.env.SOCIAL_LAB_DIR || path.resolve(process.cwd(), "..", "..", "social-lab");

export class SocialLabError extends Error {
  constructor(public code: string) { super(code); }
}

function call(operation: "read" | "review", payload?: unknown): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const child = spawn(path.join(SOCIAL_LAB, ".venv/bin/python3"), [path.join(SOCIAL_LAB, "scripts/accounts_report.py"), operation],
      { cwd: SOCIAL_LAB, stdio: ["pipe", "pipe", "pipe"], timeout: 30_000 });
    const out: Buffer[] = [];
    let trace = "";
    child.stdout.on("data", (chunk: Buffer) => out.push(chunk));
    child.stderr.on("data", chunk => { trace = (trace + chunk).slice(-4000); });
    child.stdin.on("error", () => {});
    child.on("error", () => reject(new SocialLabError("social_lab_unavailable")));
    child.on("close", code => {
      let value: { error?: string } | null = null;
      try { value = JSON.parse(Buffer.concat(out).toString("utf8")); } catch {}
      if (value?.error) return reject(new SocialLabError(value.error));
      if (code !== 0 || !value) {
        console.error("social-lab accounts_report failed", trace);
        return reject(new SocialLabError("social_lab_unavailable"));
      }
      resolve(value);
    });
    child.stdin.end(payload === undefined ? "" : JSON.stringify(payload));
  });
}

export async function loadSocialReport(): Promise<SocialReport> {
  const report = await call("read") as SocialReport;
  if (report.report_schema_version !== 1) throw new SocialLabError("unsupported_report");
  return report;
}

export const submitReview = (payload: unknown) => call("review", payload);

/** Absolute path of a finished page or film, or null. Drafts, sources and records are never served. */
export async function mediaFile(file: string): Promise<string | null> {
  if (!/^[a-z0-9-]+\/(xhs|video)\/[A-Za-z0-9_-]+\.(png|mp4)$/.test(file)) return null;
  try {
    const root = await realpath(path.join(SOCIAL_LAB, "data", "posts"));
    const found = await realpath(path.join(root, file));
    return found.startsWith(root + path.sep) ? found : null;
  } catch { return null; }
}
