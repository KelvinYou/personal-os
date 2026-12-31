# Agent board

## Sub-features

- The count row filters the timeline by `All`, `Needs you`, `Working`, or `Finished`.
  Waiting sessions appear first, longest wait first. Finished covers review and done since local
  midnight, newest first.
- Each session has one row with its waiting time or current activity and plan progress when
  available. All bars use the same time scale across status filters. `State | Activity` changes
  the colours, with the legend next to the control. Long desktop timelines scroll with the ruler
  pinned. On mobile the bars span the row beneath the session label.
- `Cost` (also `/board?view=cost`) makes the horizontal scale USD. Each segment represents a priced model request or a
  cumulative usage update. A row opens the itemized list with timestamps, model names and costs,
  including any records marked `Unpriced`. The estimates use the configured list prices. Cost
  records describe model usage, so they do not map one-to-one to tools or plan steps.
- Click a row or press Enter to open the details under it. Opening another row closes the previous
  one. Details include the timeline range, plan checklist, time by activity, estimated cost,
  tokens, cache, model, delegated work and the last 12 steps.
- The total for the selected repo scope appears in the timeline header. Estimates include subagents
  and scripted Codex runs. A trailing `+` means some token usage is unpriced in `office.prices`.
- When `office.judge` is on, scored finished sessions show their value out of 10. The details contain
  the review, outcome and savings tips. `/api/office/judgements` also starts the background judge.
- Scripted Codex runs attach to their caller's row. An orphan run gets its own row and can link to
  its caller via `Started by` if that caller is on the board.
- The `Repository` dropdown updates the board scope and stores the selection in `?repo=`.
  `All repositories` shows the repo on each row. The board reads every repository under home up
  to `office.board_max_sessions`. The 3D office stays on personal-os.
- `?mode=demo` renders eight synthetic sessions with fixed scores for three finished sessions.

## How to get to it (user POV)

Sidebar **Workspace → Agent board** → `/board`. Data: `/api/office/state?scope=all` (Codex + Claude Code
transcripts via `scripts/office_monitor.py --scope all`) plus `/api/office/execution` for office-owned runs.
Session accounting and timeline data come from `lib/agent-board.ts`.

## Driving it with drive.mjs

```bash
cd web && node ../.agents/skills/verify-web/scripts/drive.mjs --port 3041 \
  --route "/board?mode=demo" --heading "Agent board" --click "Needs you 2" --click Cost --expect-text "Recorded cost (USD)" --full --read-only --label board-demo
cd web && node ../.agents/skills/verify-web/scripts/drive.mjs --port 3041 \
  --route /board --heading "Agent board" --wait-for '.board-chart-row' --read-only --label board-live
```

Add `--width 320` and `--dark` to check narrow dark mode. For keyboard disclosure, focus the
row button whose accessible name begins with `Rebalance the ETF watchlist`, press Enter, and check
that its `aria-expanded` becomes true and the AI review is visible.

## Gotchas

- Live data changes between drives. Use exact counts only in demo.
- `No agent sessions today` is a valid live empty state.
- Cost is a list-price estimate. Subscription plans are billed separately.
- Execution API returning 503 (not configured) is expected.
