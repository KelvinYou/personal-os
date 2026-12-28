# web feature map

One file per user-facing feature. Each answers four questions from the owner's point of view:
what exists (`Sub-features`), how a user reaches it (`How to get to it (user POV)`), the exact
drive command (`Driving it with drive.mjs`), and what misleads a verifier (`Gotchas`).

The left sidebar (Astryx SideNav, landmark `Side navigation`) groups Spaces (Office, Agent board, Home), Money
(Finance), Publishing (Social accounts) and Agents (Agent signals, Skill evals, Flows), with the appearance
toggle in its footer. It collapses to an icon rail (`Collapse sidebar` / `Expand sidebar`, remembered
in `localStorage` `os-sidenav-collapsed`; collapsed by default at ≤ 760 px). At ≤ 760 px the expanded
rail is a drawer over the page and closes on navigation. `/` renders the Office page.

| Feature | Route | Data source | Last driven |
| --- | --- | --- | --- |
| [Office](office.md) | `/`, `/office`, `/office?mode=demo`, `/office?scene=town`, `/office?dept=finance` (`?dept=content` and `/posts` removed 2026-12-18, moved to social-lab) | Codex + Claude Code transcripts via `/api/office/*`; demo = simulated | 2026-11-09 |
| [Agent board](board.md) | `/board`, `/board?mode=demo` | `/api/office/state` + `/api/office/execution`; demo = simulated | 2026-12-14 |
| [Finance](finance.md) | `/finance`, `/finance#cash|#stocks|#liabilities|#activity` | `scripts/wealth_check.py` over private `data/finance/` | 2026-11-09 |
| [Social accounts](social.md) | `/social`, `/social?account=<id>` | sibling `../social-lab/scripts/accounts_report.py` (private data stays there) | 2026-12-27 |
| [Flows](flows.md) | `/flows` | `web/public/flows.json` from `make flows` | 2026-11-08 |
| [Agent signals](agent-signals.md) | `/eval-rollup` | `scripts/session_eval.py --rollup-history` | 2026-11-08 |
| [Home](home.md) | `/home-design`, `/home-design/viewer` | owner's local `apartment.html` (gitignored) | 2026-11-08 |
| [Skill evals](skill-evals.md) | `/skill-regressions` | `scripts/skill_regressions.py --json` | 2026-11-08 |

Office characters (`/office/characters`) are covered by the Kenney Mini characters journey in [Office](office.md).

Sweep order for a full pass: Flows → Agent signals → Skill evals → Finance →
Home → Office (cheapest compile first; WebGL pages last).
