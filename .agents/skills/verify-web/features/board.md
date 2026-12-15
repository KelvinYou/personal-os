# Agent board

## Sub-features

- Top line answers "does anything need me?": a large headline (`Nothing needs you.` or
  `N agents need you.` in amber) and a subline with working count, sessions finished today and
  today's list-price spend.
- `Today, hour by hour`: one bar per session from local midnight to now, coloured by state
  (green working, amber waiting on you, muted idle). Same-title runs share one lane. Wide bars carry
  their title; hover/focus shows a tooltip. Clicking a bar scrolls to that session and opens its details.
- `Needs you` band appears only when something waits; each card shows the wait as a large number.
- `Working now` groups cards into lanes by office station; empty lanes are hidden.
- `Finished today`: review + done since local midnight, newest first. The office's "Ready for review"
  zone is only a timer, so it is folded in and marked `New`. A bar under each row scales to the
  largest cost. Two or more rows with the same title collapse into `N× title` with a total.
- Cards and rows are named by session title (Claude ai-title/custom-title, Codex thread name).
  `codex exec` runs ride inside the card of the session that started them (`N Codex runs` + cost,
  added to its total); a run whose caller is off the board keeps its own row ("Scripted Codex run",
  or `Codex run for "<caller>"` with a `Started by` link). The 3D office keeps its character names.
- AI value score (`office.judge` on): a coloured 1–10 chip leads each finished row ("–" while unscored);
  the row's details open with the reason, the result and up to three savings tips. Data:
  `/api/office/judgements`, which also starts a background `scripts/session_judge.py` run. Demo mode
  uses fixed scores for the three finished demo sessions.
- Cost includes subagents; a trailing `+` means some tokens used a model without a price in
  `office.prices` (private thresholds).
- `Details` (cards) or clicking a row opens the plan checklist, a flow strip with time per activity,
  cost, tokens, cache, model, start time and active span, a per-subagent cost table and the last 12
  steps, each with its detail (file, command, query or message line).
- Visualisation (2026-12-15, radar §3.5): cards show the current step's detail under the activity
  line, a plan bar (`Step N of M`, percent, one tick per step, `Now` / `Next`) when the agent keeps a
  plan, and a flow strip coloured by activity. The headline adds `Live plans: X of Y steps done`.
  Finished rows carry an `X/Y` plan chip. The timeline has a `State | Activity` toggle; Activity
  colours each bar by tool kind. No plan → no percentage.
- `?mode=demo` renders the synthetic team scenario; it never reads sessions.
- Repo scope (2026-12-15): the board reads every repo under home (`/api/office/state?scope=all`); the 3D
  office stays on personal-os. Chips under the header (`All repos N`, then one per repo, busiest first)
  filter all sections; the choice is kept in `?repo=`. A repo nested in another reads `outer/inner`
  (`personal-os/data`). With more than one repo and `All` selected, cards and rows show a repo tag.
  The judge scores sessions from every repo. Cap: `office.board_max_sessions` (thresholds).

## How to get to it (user POV)

Sidebar **Spaces → Agent board** → `/board`. Data: `/api/office/state?scope=all` (Codex + Claude Code
transcripts via `scripts/office_monitor.py --scope all`) plus `/api/office/execution` for office-owned runs.
Columns, timeline and grouping come from `lib/agent-board.ts`.

## Driving it with drive.mjs

```bash
cd web && node ../.agents/skills/verify-web/scripts/drive.mjs --port 3041 \
  --route "/board?mode=demo" --heading "Agent board" --expect-text "AI value score" --full --label board-demo
cd web && node ../.agents/skills/verify-web/scripts/drive.mjs --port 3041 \
  --route /board --heading "Agent board" --expect-text "Today, hour by hour" --full --label board-live
```

Add `--width 320` and `--dark` for layout changes. Check `document.documentElement.scrollWidth`
equals the viewport width at 320px (bar tooltips and the needs grid have overflowed before).

## Gotchas

- `Details` and Finished rows are `<summary>` elements, not buttons: `--click` cannot find them.
  Assert their text with `--expect-text`, or click with Playwright MCP.
- Timeline bars are buttons with `aria-label` starting with the title; click one with Playwright
  (`button[aria-label^="Rebalance the ETF watchlist"]` in demo) to test scroll-and-open.
- Live data changes between drives; compare `after.png`, not exact counts.
- An empty board is a valid state (`No agent sessions today`), not a failure.
- Cost is a list-price estimate, not a bill: subscription plans are not charged per token.
- Execution API returning 503 (not configured) is expected; the board then shows observed sessions only.
