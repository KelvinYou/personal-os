<img src="docs/images/personal-os-mark.svg" width="80" height="80" alt="Personal-OS logo">

# Personal-OS

[![Python 3.11+](docs/images/badge-python.svg)](SETUP.md)
[![Web app runs locally](docs/images/badge-web.svg)](#web-app)
[![Office demo uses sample data](docs/images/badge-office.svg)](#try-the-office-demo)

Save notes about your day as observations next to your COROS fitness data, then let agents turn that evidence and current research into weekly reviews and plans. In the local Office and Agent board, see which Codex and Claude Code sessions need your attention and what each finished session cost, review finances, and track content work. Your personal records live in a separate private repository.

[Try the demo](#try-the-office-demo) · [Set up Personal-OS](#quick-start) · [Documentation](docs/INDEX.md)

## Try the Office demo

With Node.js and npm installed, run these commands from the repository root. The demo uses sample data and works without a private `data/` checkout.

```bash
npm --prefix web install
npm --prefix web run dev
```

Open [Office demo](http://127.0.0.1:3000/office?mode=demo&scenario=team). The radar shows sample agent sessions by status, and **Look at next** lists entries that need a response or review.

![Office demo with agent sessions grouped on the radar and the Look at next queue on the right](docs/images/web-office.png)

The [Quick Start](#quick-start) sets up the logging and planning workflow with your own data.

## Core Loop

```
Brain Dump → /daily-report → data/daily/observations.csv ─┐
COROS (daily refresh + MCP on demand) → data/fitness/*.csv ┤
                                                           ↓
                        /weekly-review · /coach-planner (evidence + research) → review / plan
```

**Example with fictional data**

1. **Record.** Give `/daily-report` this note: “I slept four hours. I have an interval session planned and a proposal to finish.” The skill appends the note to your daily observations CSV.
2. **Check.** `make check` compares recorded measurements with your configured thresholds. A crossing is context for the agent, not an automatic action. [Threshold comparisons](ARCHITECTURE.md#6-circuit-breakers)
3. **Plan.** Ask `/coach-planner` to “Revise today's schedule using the latest observations.” It reads the night's sleep and readiness data, checks current research, and could move the interval session and keep a shorter work block for the proposal. The plan stays a draft until you confirm it.

## Quick Start

> First time here, or want an agent to guide the setup? Read [SETUP.md](SETUP.md). Its top comment block is an interactive bootstrap script for the agent.

```bash
git clone https://github.com/KelvinYou/personal-os.git
cd personal-os
git submodule update --init repos/ai-stock-analysis   # as needed
make setup      # create .venv and install dependencies
make doctor     # environment self-check
```

Create your own **private** Git repo (an empty one is fine), then run
`make setup-private DATA_REPO=<your private repo URL>`. This clones it into `data/`
and copies the config examples for you to personalize. Review
`data/config/thresholds.yaml` and `data/config/settings.yaml`, set each file's
`owner_configured` to `true`, fill in `data/user_profile.md`, then run `make doctor`.
If `data/` already has files, the command refuses to overwrite them; move them
into your private repo first. This repo never records your private repo URL or commit.

Common commands (purpose only; the full list is in [docs/commands.md](docs/commands.md)):

| Command | Purpose |
|---------|---------|
| `make today` | Create today's row in the daily observations CSV |
| `make coros-health` | Evaluate official MCP evidence from stdin; no daily-log writes |
| `make sync-calendar WEEK=YYYY-w##` | Explicitly sync Google Calendar for the given week |
| `make check` | Compare local observations with your thresholds |
| `make weekly` / `make report` | Weekly observations and context for AI synthesis |
| `make wealth` | Tracked Assets: cash, maturities, rates and stock valuation |
| `make web` | Local web app |
| `make test` / `make lint` | Unit tests + web typecheck / log lint |
| `make kb-check` / `make kb-index` / `make kb-eval` / `make kb-graph` | Knowledge-note contract / catalog / retrieval eval / Mermaid view |
| `make archive` | Fold logs outside the 90-day hot window |
| `make decisions-due` / `make decision-new` | List decisions due for review / create a decision entry |
| `make calibration` | Decision calibration analysis |
| `make delivery` | AI delivery ledger: commits, AI share, reverts, tokens vs 4-week baseline |
| `make travel-build` / `make travel-lint` | Render / lint a travel plan |
| `make content-run` | Drain the Content Lab queue |

COROS uses the official OAuth MCP connector in your AI client. Follow
[the official setup guide](https://support.coros.com/hc/en-us/articles/50841795180948-Connect-Your-COROS-to-AI)
and [the integration contract](docs/design/coros-official-mcp.md). No COROS password
or internal Python client is required. `make check` and plain `make weekly` inspect
local recorded evidence only; skills pass live MCP evidence to Python on demand.
`scripts/coros_csv.py` refreshes the last seven days into `data/fitness/` (optionally
from a local LaunchAgent each morning, see [docs/commands.md](docs/commands.md)).

Thresholds live in your private `data/config/thresholds.yaml`; the public example is `templates/thresholds.example.yaml`.
Weekly reviews combine observations and relevant research. The earlier scoring rubric remains available through the explicit MCP score tool.
The wealth module currently targets Malaysia and MYR/USD; COROS, Calendar and the stock pipeline are enabled on demand.

## Directory Map

`make doctor` validates the full directory tree. [Repository layout](docs/repo-layout.md)

| Path | Purpose |
|------|---------|
| `.agents/skills/` | Agent skills, see [Claude Code Skills](#claude-code-skills) |
| `config/` | Public regulatory and pipeline settings. Personal thresholds live in `data/config/`. |
| `market/` | Public market facts, including rates, FX and jobs |
| `data/` | Your independent private repo for logs, config, decisions, finance and profile |
| `scripts/` | Python automation for rules, evidence validation, weekly aggregation and environment checks |
| `web/` | Local Next.js app, see [Web App](#web-app) |
| `repos/` | External project submodules |
| `docs/` | [Documentation index](docs/INDEX.md) for direction, roadmap, decisions and knowledge notes |
| `templates/` · `tests/` | Blank templates and unit tests |

See the [architecture](ARCHITECTURE.md), [project direction](docs/VISION.md), and [agent instructions](AGENTS.md) for more detail.

## Web App

The local Next.js app opens on the Office radar. Use the Agent board for today's sessions, Finance for tracked assets and liabilities, or select the Finance and Content Lab desks from the Office.

```bash
npm --prefix web install # first run only
make web                 # check web dependencies, then start the local app
make office              # start the app on 127.0.0.1:3000
make flows              # regenerate web/public/flows.json for /flows
```

| Route | Shows |
|---|---|
| `/` · `/office` | Office radar for agent sessions, with Finance and Content Lab desks |
| `/board` | Agent board: who needs you now, today's session timeline, finished sessions with cost and an AI value score |
| `/finance` | Tracked assets, balance sheet and journal |
| `/office?scene=town` | Classic Office town |
| `/office/team` · `/office/collaboration` · `/office/characters` | Skill roster, collaboration board and character previews |
| `/home-design` | Home design preview |
| `/flows` | Workflow map (trigger → workflow → make → data) plus the full Makefile, script and submodule graph |
| `/posts` | Final post carousels and publication copy from the private post collection |
| `/skill-regressions` | Skill regression evidence |
| `/eval-rollup` | Monthly agent-signal rollup |

Rules that keep the app safe and consistent:

- **Local only, never deploy.** It reads Tracked Assets (not full net worth) from your private `data/` repo, and `repos/ai-stock-analysis` is public. The isolation is intentional (see [ARCHITECTURE.md](ARCHITECTURE.md) §4). Any deployment must first solve the hosting boundary for private data.
- **The page does not compute.** Every number comes from `scripts/wealth_check.py --json`, the same code `make wealth` runs, and `web/lib/report.ts` only spawns it, parses the JSON and renders. To change a definition, edit `scripts/lib/wealth/`; the CLI and web change together.
- **Shared components are copied, not imported.** `web/components/shared/` is copied from `repos/ai-stock-analysis/web/components/shared/`. The repos differ in visibility, and a compile-time dependency would let a public-repo change break this private app.
- **Balance-sheet scope.** Finance renders report v4: gross tracked assets, known outstanding MYR debt, recorded monthly commitments and assets after known debt. Missing loan balances stay unknown, so the adjusted figure is not full net worth. Credit-card `outstanding` requires `as_of`; `statement_due` and `payment_due_date` describe a separate payment obligation. Monthly installments are not deducted from assets. Optional private `data/finance/travel-cash.yaml` wallets are shown in CNY without conversion and excluded from MYR totals. History and allocation keep their gross-asset basis.
- **Interface design** uses [Astryx](https://github.com/meta/astryx) (`@astryxdesign/core` + `@astryxdesign/theme-neutral`); there is no local design system, token file or design lint. Before changing any 3D scene, camera or movement control, read [docs/design/3d-scene-standard.md](docs/design/3d-scene-standard.md).

Tests: `make test` runs Python tests, web typecheck and Vitest. `make test-browser` runs Playwright against an isolated dev server and is not part of `make test`; run it before and after any 3D movement or camera change.

## Claude Code Skills

| Command | Purpose |
|---------|---------|
| `/daily-report` | Save a brain dump in the daily observations CSV |
| `/weekly-review` | Weekly synthesis and next-week objectives |
| `/coach-planner` | Coach-style scheduling and real-time decision support |
| `/wealth-manager` | Portfolio analysis, buy-the-dip timing, net-asset summary |
| `/learning-agent` | AI-era skill radar and learning plan |
| `/decision-log` | Capture decisions |
| `/profile-optimizer` | Rewrite LinkedIn / portfolio copy and ordering from JD data |
| `/contract-guardian` | Semantic-contract review for cross-layer changes (schema / scripts / docs) |
| `/quant-backtest-review` | Adversarial review of ai-stock-analysis backtests and signal code |
| `/repo-orchestrator` | Multi-repo coordination: submodule sync, integration checks, pre-commit gate |
| `/social-post` | Plan, generate and review XHS image-carousel posts |
| `/xhs-curate-post` | Research XHS on the phone, curate into an IG carousel + Reel, stage it for Share |
| `/travel-plan` | Trip plans with a verification gate before drafting |
| `/design-doc` | Size the right planning doc (plan, design doc, ADR) for a change |
| `/verify-web` | Drive the local web app and capture evidence before calling a change done |
| `/content-ideas` · `/world-builder` | Content Lab idea pipeline / 3D world building |
| `/git-commit` · `/diagram-flow` | Safe atomic commits across submodules / Mermaid and pipeline diagrams |
| `/skill-creator` | Create, optimize and eval skills (upstream open-source skill, not maintained here) |

Generic versions of `/git-commit`, `/diagram-flow`, `/design-doc`, `/contract-guardian` and `/repo-orchestrator` (plus `session-eval`, `kb-search`, `deck-lint` and the verify/deck Stop hooks) are published as a plugin in [agent-toolkit](https://github.com/KelvinYou/agent-toolkit); the copies here keep Personal-OS-specific rules:

```
/plugin marketplace add KelvinYou/agent-toolkit
/plugin install agent-toolkit@agent-toolkit
```

## Dependencies

`requirements.txt` is the only owner of the dependency list. `make setup` installs it; `make doctor` verifies the venv, private data, the stock-price pipeline and web dependencies. COROS uses client-managed OAuth; the web app additionally requires `cd web && npm i`.
