---
type: concept
status: active
summary: Agents save tokens by routing through the index, ranking a few candidates, and reading only the smallest complete source section.
updated: 2026-12-26
---

# Agent context budget

The useful unit of retrieval is a small, cited context slice—not the whole
repository. The default path is:

1. Read the [agent read order](../INDEX.md#agent-read-order).
2. Search titles, summaries, headings, and body text.
3. Expand only the candidates that match the question.
4. Read the matched heading or smallest complete note.
5. Return the source path, status, and freshness when available.

If no authoritative source is found, report the gap instead of filling it with
a nearby but unverified document. Add a new note only after the concept has a
clear owner and a stable answer.

## Long sessions cost quadratically

Every request re-reads the whole session, so cost ≈ requests × starting context + requests² × growth per step.
Measured 2026-12-18 with `make agent-costs`: sessions of 180–250 requests cost 28–52 M tokens; one of 66 cost 6 M.
In order of effect:

1. **One unit of work per session, then end it.** Hand over through files. Start lab sessions with
   `scripts/claude-lab <repo>` (about 33k tokens at start instead of 45–57k).
2. **Few, big script calls.** One command that runs to the end and prints a summary beats many small ones. Wait
   for long runs with a notification, never `sleep` + `tail` in a loop; see [unattended loops](unattended-agent-loops.md).
3. **Text before images.** Each image stays in context for the rest of the session. Read text first, then one contact sheet.
4. **Measure each unit** with `make agent-cost`. `scripts/budget_hook.py` warns during the session when it passes a budget.
