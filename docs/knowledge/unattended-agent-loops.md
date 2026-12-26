---
type: howto
status: active
summary: Supervise long automation in the background, review one short text report per run, and repair problems between runs.
updated: 2026-12-26
---

# Unattended agent loops

An agent that polls a long run pays for its whole context at every check. On 2026-12-26 one game session spent about
40 minutes of requests per match on `sleep` + `tail` and full screenshots, although the written rules already forbade
it. So ship these with the loop itself:

1. **Runs without the agent.** A supervisor starts it in the background with `start`, `status` and `stop`; the agent
   ends its turn. A notification with the exit code is the signal.
2. **One text report.** About ten lines: result, timing, what went wrong. Open one image only when the report points at it.
3. **A log that can be replayed.** Every row has a run id, the last row has the result, and each finished run adds one
   evaluation row.
4. **Old evidence is deleted by code.** Keep the newest few runs. Count short failed starts apart, or they push the
   full runs out.
5. **Fix between runs, in a new session.** Start the next run only after the tests pass. Pause when the result is
   missing or a repair fails.

Also give the loop a stop condition of its own: no visible progress for a set number of steps, a step limit and a time limit.

Reference implementation: `shared/supervise.sh`, `matchlog.mjs`, `prune.mjs` and `stuck.mjs` in Game Script Lab.
Cost model: [agent context budget](agent-context-budget.md#long-sessions-cost-quadratically).
