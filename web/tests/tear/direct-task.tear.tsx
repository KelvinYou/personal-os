/**
 * DirectTask (components/office/direct-task.tsx) against a stand-in execution API.
 *
 * The panel polls `GET /api/office/execution` and posts `send`/`stop` actions to the same route,
 * and both replies go through `accept()`. tear answers every call in any order, so a poll read
 * before a POST can land after it. The stand-in server reads its state when a GET arrives
 * (like the real route), applies a POST when it answers, and stamps each state with a version
 * shown in `activity` ("v3") and an increasing `updated_at`.
 *
 * Invariants:
 *  - newest-wins: the page shows the newest version it has been given, never an older one.
 *  - busy-locks-send: while the task is busy, "Send task" is disabled.
 *  - send-once: a retried send reuses its request_id, so one click never becomes two tasks.
 *
 * Run from web/: npx tear test tests/tear/direct-task.tear.tsx --runs 100
 */
import { assert, choice, expect, reply, test, type Choice, type OpenCall, type World } from "@anomaly/tear/mbt";
import { browser, type MountContext } from "@anomaly/tear-browser";
import { createRoot } from "react-dom/client";
import { DirectTask } from "@/components/office/direct-task";
import type { ExecutionSnapshot, ExecutionStatus } from "@/lib/office-execution-contract";

type UiAction = { kind: "type" } | { kind: "send" } | { kind: "stop" } | { kind: "retry" };
type Act =
  | { ui: UiAction }
  // "finish": the server finishes the running task in the background just before answering.
  | { api: { call: string; outcome: "ok" | "lost" | "finish" } }
  | { env: { kind: "advance"; by: { ms: number } } };

interface Snap {
  version: number | null;
  status: string;
  draft: string;
  draftEnabled: boolean;
  sendEnabled: boolean;
  stopEnabled: boolean;
  retryVisible: boolean;
}

interface Server {
  v: number;
  status: ExecutionStatus;
  messages: { id: string; role: "user" | "assistant"; text: string }[];
  applied: string[]; // request_ids already applied
}

interface Ref {
  server: Server;
  /** The server state each GET read when it arrived, by call id. */
  reads: Record<string, Server>;
  /** The newest version handed to the page. */
  delivered: number;
  /** Times the owner pressed Send task, and the distinct send request_ids the page posted. */
  sendClicks: number;
  sendIds: string[];
}

const POLL_MS = 3000;
const BASE_MS = Date.UTC(2026, 11, 15);
const BUSY = new Set(["Working", "Connecting", "Needs your answer", "Stopping"]);

function snapshotOf(s: Server): ExecutionSnapshot {
  return {
    schema_version: 1, thread_id: null, turn_id: null,
    status: s.status, activity: `v${s.v}`, error: null,
    messages: s.messages, input_request: null,
    poll_interval_ms: POLL_MS, max_prompt_chars: 8000,
    updated_at: new Date(BASE_MS + s.v * 1000).toISOString(),
    task: null, agents: [],
  };
}

const clone = (s: Server): Server => JSON.parse(JSON.stringify(s));
const snapOf = (w: World<Ref>): Snap => w.snapshots["ui"] as Snap;
const apiCalls = (w: World<Ref>): OpenCall[] => w.calls.filter((c) => c.service === "api");

/** Record what each newly arrived GET reads: the server state at arrival. */
function trackReads(w: World<Ref>): void {
  for (const call of apiCalls(w)) {
    if (call.method === "GET" && !(call.id in w.state.reads)) w.state.reads[call.id] = clone(w.state.server);
    const body = call.body as { action?: string; request_id?: string } | null;
    if (call.method === "POST" && body?.action === "send" && body.request_id && !w.state.sendIds.includes(body.request_id)) w.state.sendIds.push(body.request_id);
  }
}

/** Apply a POST to the server state, once per request_id. */
function applyPost(w: World<Ref>, body: { action?: string; request_id?: string; text?: string }): void {
  const s = w.state.server;
  if (!body.request_id || s.applied.includes(body.request_id)) return;
  s.applied.push(body.request_id);
  if (body.action === "send") {
    s.messages.push({ id: body.request_id, role: "user", text: body.text ?? "" });
    s.status = "working";
  } else if (body.action === "stop") {
    s.status = "interrupted";
  }
  s.v += 1;
}

const onNoop = () => {};

export default test({
  id: "office-direct-task",
  description: "poll and POST replies in any order: the panel shows the newest state and never double-sends",
  maxSteps: 14,
  hosts: {
    ui: browser<void, UiAction, Snap>({
      viewport: { width: 720, height: 900 },
      act: async (page, a) => {
        if (a.kind === "type") await page.fill("#office-task-prompt", "do the thing");
        else if (a.kind === "send") await page.click("form.office-direct-composer button[type=submit]");
        else if (a.kind === "stop") await page.click(".office-direct-stop");
        else await page.getByRole("button", { name: "Retry operation" }).click();
      },
      observe: (page) =>
        page.evaluate(() => {
          const bottom = document.querySelector(".office-direct-bottom span")?.textContent ?? "";
          const m = /^v(\d+)/.exec(bottom);
          const send = document.querySelector<HTMLButtonElement>("form.office-direct-composer button[type=submit]");
          const stop = document.querySelector<HTMLButtonElement>(".office-direct-stop");
          const retry = Array.from(document.querySelectorAll("button")).some((b) => b.textContent?.includes("Retry operation"));
          return {
            version: m ? Number(m[1]) : null,
            status: document.querySelector(".office-direct-status")?.textContent ?? "",
            draft: document.querySelector<HTMLTextAreaElement>("#office-task-prompt")?.value ?? "",
            // Astryx marks a disabled field aria-disabled + readOnly, not the native attribute.
            draftEnabled: !!document.querySelector("#office-task-prompt:not([aria-disabled=true]):not([readonly])"),
            sendEnabled: !!send && !send.disabled && send.getAttribute("aria-disabled") !== "true",
            stopEnabled: !!stop && !stop.disabled && stop.getAttribute("aria-disabled") !== "true",
            retryVisible: retry,
          };
        }),
    }),
  },
  services: ["api"],
  state: (): Ref => ({ server: { v: 1, status: "ready", messages: [], applied: [] }, reads: {}, delivered: 0, sendClicks: 0, sendIds: [] }),
  choices(w: World<Ref>): Choice<Act>[] {
    const s = snapOf(w);
    const calls = apiCalls(w);
    const out: Choice<Act>[] = [];
    if (s.draft === "" && s.draftEnabled) out.push(choice<Act>({ ui: { kind: "type" } }));
    if (s.sendEnabled) out.push(choice<Act>({ ui: { kind: "send" } }, 2));
    if (s.stopEnabled) out.push(choice<Act>({ ui: { kind: "stop" } }));
    if (s.retryVisible) out.push(choice<Act>({ ui: { kind: "retry" } }, 2));
    for (const call of calls) {
      out.push(choice<Act>({ api: { call: call.id, outcome: "ok" } }, 3));
      if (call.method === "POST") out.push(choice<Act>({ api: { call: call.id, outcome: "lost" } }));
      if (w.state.server.status === "working") out.push(choice<Act>({ api: { call: call.id, outcome: "finish" } }));
    }
    if (!calls.some((c) => c.method === "GET")) out.push(choice<Act>({ env: { kind: "advance", by: { ms: POLL_MS } } }, 2));
    return out;
  },
  act(w: World<Ref>, action: Act) {
    trackReads(w);
    if ("ui" in action) {
      if (action.ui.kind === "send") w.state.sendClicks += 1;
      w.hosts.ui.send(action.ui);
    } else if ("api" in action) {
      const call = apiCalls(w).find((c) => c.id === action.api.call)!;
      if (action.api.outcome === "finish" && w.state.server.status === "working") {
        const s = w.state.server;
        s.messages.push({ id: `a${s.v}`, role: "assistant", text: "done" });
        s.status = "idle";
        s.v += 1;
      }
      let state: Server;
      if (call.method === "GET") {
        state = w.state.reads[call.id]!;
      } else {
        // The server applies the action even when its response is lost on the way back.
        applyPost(w, call.body as { action?: string; request_id?: string; text?: string });
        state = clone(w.state.server);
      }
      if (action.api.outcome === "lost") {
        w.services.api.reply(call.id, reply.cut());
      } else {
        w.state.delivered = Math.max(w.state.delivered, state.v);
        w.services.api.reply(call.id, reply.json(200, snapshotOf(state)));
      }
    } else {
      w.env.advance(action.env.by.ms);
    }
  },
  reply(w: World<Ref>) {
    trackReads(w);
  },
  check(w: World<Ref>) {
    const s = snapOf(w);
    if (w.state.delivered > 0) expect(s.version, "newest-wins").toEqual(w.state.delivered);
    assert(!(BUSY.has(s.status) && s.sendEnabled), "busy-locks-send", `"${s.status}" but Send task is enabled`);
    // A retry must reuse its request_id: one click, one id, however many POSTs.
    assert(w.state.sendIds.length <= w.state.sendClicks, "send-once", `${w.state.sendIds.length} send ids from ${w.state.sendClicks} clicks`);
  },
});

/** Runs in the page: DirectTask, its /api/ calls redirected to the stand-in service. */
export function mount(root: HTMLElement, ctx: MountContext) {
  const base = ctx.urls["api"] ?? "";
  const original = window.fetch.bind(window);
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) =>
    original(typeof input === "string" && input.startsWith("/api/") ? base + input : input, init);
  createRoot(root).render(
    <DirectTask roster={[{ id: "s1", name: "Coach", path: "skills/s1" }]} skillId="s1" onSkill={onNoop}
      onSnapshot={onNoop} onConnection={onNoop} onFocus={onNoop} onAgent={onNoop} canFocus={false} />,
  );
}
