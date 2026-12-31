# web feature map

One file per user-facing feature. Each answers four questions from the owner's point of view:
what exists (`Sub-features`), how a user reaches it (`How to get to it (user POV)`), the exact
drive command (`Driving it with drive.mjs`), and what misleads a verifier (`Gotchas`).

The desktop sidebar uses the shared dashboard theme. It has Workspace (Overview, Agent board, Finance, Health & daily life, Social accounts, Game Script),
Spaces (3D Office, Home design), and a collapsible Diagnostics group (Agent signals, Skill evals,
Flows). Appearance is in the footer. At ≤ 760 px, **Menu** opens the same links in a dialog.
The dialog closes when a destination is selected. The root is the Overview, and legacy root
links with Office query parameters redirect to Office.

| Feature | Route | Data source | Last driven |
| --- | --- | --- | --- |
| [Overview](overview.md) | `/` | Observed local agent sessions and recorded asset snapshots | 2026-12-31 |
| [Office](office.md) | `/office`, `/office?mode=demo`, `/office?scene=town`, `/office?dept=finance` (`?dept=content` and `/posts` removed 2026-12-18, moved to social-lab) | Codex + Claude Code transcripts via `/api/office/*`; demo = simulated | 2026-11-09 |
| [Agent board](board.md) | `/board`, `/board?mode=demo` | `/api/office/state` + `/api/office/execution`; demo = simulated | 2026-12-14 |
| [Finance](finance.md) | `/finance`, `/finance#cash|#stocks|#liabilities|#activity` | `scripts/wealth_check.py` over private `data/finance/` | 2026-11-09 |
| [Health & daily life](health.md) | `/health` | `scripts/overview_daily.py` over local daily, fitness and decision records | 2026-12-31 |
| [Social accounts](social.md) | `/social`, `/social?account=<id>` | sibling `../social-lab/scripts/accounts_report.py` (private data stays there) | 2026-12-27 |
| [Game Script](game-script.md) | `/game-script` | sibling `../game-script-lab` evals, stop files, run logs and saved frames | 2026-12-31 |
| [Flows](flows.md) | `/flows` | `web/public/flows.json` from `make flows` | 2026-11-08 |
| [Agent signals](agent-signals.md) | `/eval-rollup` | `scripts/session_eval.py --rollup-history` | 2026-11-08 |
| [Home](home.md) | `/home-design`, `/home-design/viewer` | owner's local `apartment.html` (gitignored) | 2026-11-08 |
| [Skill evals](skill-evals.md) | `/skill-regressions` | `scripts/skill_regressions.py --json` | 2026-11-08 |

Office characters (`/office/characters`) are covered by the Kenney Mini characters journey in [Office](office.md).

Sweep order for a full pass: Flows → Agent signals → Skill evals → Finance →
Home → Office (cheapest compile first; WebGL pages last).
