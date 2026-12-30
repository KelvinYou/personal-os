# Repository Layout

Owner of the full directory map. `AGENTS.md` routes here; `make doctor` and the `/flows` graph parse this file.

## Directory Structure
> This block is validated line-by-line via `test -e` by `make doctor` (entries under `data/` are exempt when it isn't checked out).
> If you change the layout, update this too — `AGENTS.md` sends every agent here for the map, and a wrong path makes an agent read the wrong file outright.
```
/config/                  — public regulatory and pipeline settings (wealth_rules.yaml / idea_pipeline.yaml) and the workflow registry (workflows.toml); personal thresholds live in data/config/
/config/projects.yaml     — project registry: siblings (../x) and repos/ submodules with kind/status; new projects start as siblings, validated by `make projects`
/config/skills-cheatsheet.yaml — source of the owner-facing skill/doc cheat sheet (`make skills-cheatsheet` → docs/skills-cheatsheet.md)
/market/                  — externally observable market facts (interest_rates / fx.yaml, jobs/); public, no personal info
/data/                    — user's own independent private repo; ignored by the public parent
/data/config/             — private thresholds.yaml and settings.yaml (timezone); required for personal runs
/data/daily/observations.csv — private daily observations and free-form notes
/data/fitness/            — sleep, readiness, training and activity CSVs, retained official COROS responses
/data/archive/            — cold-data archive (YYYY-Qn.md weekly summaries + body.csv full body-composition series)
/data/protocol/           — recorded routines and the recurring Calendar projection
/data/finance/            — financial holdings (savings / portfolio / policy.yaml)
/data/ideas/              — private startup-idea briefs, evidence, immutable runs, and append-only test events
/data/office/             — private canonical collaboration tasks, resource claims, and handoff evidence; separate from disposable observation caches
/data/runtime/ai-office/  — private, disposable Codex observation projection; source records remain in the client's own directory
/data/reports/            — saved reviews, plans, and explicitly requested Calendar projections
/data/notes/              — personal notes (tech-notes / thinking / health / investing-trading-notes), migrated from the retired notes Docusaurus site; plain Markdown, no site build
/data/research/social-lab/ — one-way text mirror of social-lab research, written by its scripts/retention.py; checked product numbers stay in /datasets/nutrition
/data/travel/             — private trip plans (city-YYYY-MM.md)
/data/user_profile.md     — global user profile (routine/diet/training preferences)
/docs/                    — long-form docs; route through INDEX.md; VISION / ROADMAP / DECISIONS remain their named owners
/docs/INDEX.md            — durable-doc routing, source-of-truth matrix, and agent read order
/docs/repo-layout.md    — this directory map; validated by `make doctor`, parsed by the flow graph
/docs/commands.md       — full `make` command reference
/docs/skills-cheatsheet.md — generated "I want to do X → skill / doc" index for the owner; edit config/skills-cheatsheet.yaml instead
/docs/agent-protocol.md — collaboration protocol: writing, artifacts, images, posts, wrap-up, audits, corrections
/docs/knowledge/          — evergreen cross-project notes; new notes use the minimal knowledge-note contract
/docs/personal-direction.md — public routing note for optional private data/reference/personal-direction.md
/docs/voice-guide.md      — public routing note for optional private data/reference/voice-guide.md
/docs/artifact-design-guide.md — shared authored-artifact design and delivery; private selected style in data/reference/artifact-style.md
/docs/presentation-guide.md — PPT format adapter; inherits shared artifact design
/docs/social-post-visual-guide.md — moved to ~/Documents/dev/social-lab (2026-12-18) with data/posts/
/docs/dev-sop.md          — feature/bug-fix SOP (design → implement → test → review → merge; simple vs. complex/subtask-loop paths)
/docs/design/             — technical design docs (implementation-ready specs, ADR-adjacent)
/docs/plans/              — multi-phase project plans with phase-by-phase status; ROADMAP §4 links into these, don't duplicate their checklists
/docs/analysis/           — Personal-OS quantitative and wealth analysis; stock-pipeline analysis is owned by repos/ai-stock-analysis
/docs/drafts/             — content drafts pending external publish (profile copy, public-mirror README) — copy manually, don't paste blind
/ARCHITECTURE.md          — system architecture + invariants; read before changing data flow/contracts
/SETUP.md                 — first-time bootstrap flow; the top comment block is an interactive script for the agent
/templates/               — blank template files
/reports/evals/           — session eval records (produced by make eval; audits the agent itself, not me); not private, so it lives here rather than data/
/reports/agent-cost/       — token / tool-call / manual-tap cost per unit of lab work (social-lab posts, game-script-lab games), one jsonl per repo (make agent-cost); private work repos go to /data/reports/agent-cost/
/reports/corrections/     — pending.md is the correction queue (see [agent-protocol.md](agent-protocol.md#correction-queue)); archive.md holds merged/rejected entries
/scripts/                 — automation scripts (Python 3)
/tests/                   — unit tests + fixtures (never read real private data)
/web/                     — local wealth dashboard (Next.js, localhost only)
/.agents/skills/          — AI agent skills (weekly-review / wealth-manager / ...)
/repos/                   — external project submodules, managed centrally + read by skills (registered in config/projects.yaml; incubating projects live at ../x instead)
/repos/portfolio-website  — personal website (unified entry point for career-related content)
/repos/ai-stock-analysis  — stock analysis tool; sole owner of stock price data, ticker research snapshots, and pipeline/backtest analysis docs
/datasets/nutrition/    — nutrition dataset (foods / prices / branded products / dated market_prices / schema / rda_reference); sole owner of food macros and prices, structure checked by `make nutrition-validate`
/datasets/malaysia-work/ — EPF, payroll, tax, Employment Act and public-holiday facts with source, validity and re-check dates; sole owner, read by social-lab `scripts/lib/facts.py`, checked by tests/test_malaysia_work.py
/.agents/skills/travel-plan/ — trip-plan skill; owns the verification gate that must run BEFORE a plan is drafted (verify-class defects outnumber lint-class 26:17 and no review pass finds them)
/scripts/travel_lint.py   — travel-plan consistency linter (`make travel-lint`); only checks what needs no external source
/scripts/lib/travel/      — lint rules; each rule maps to a defect in tests/fixtures/travel_known_defects.yaml
/scripts/diagram/         — flat explainer-diagram kit (tokens.json style source, kit.js icons/layout/animation, render.mjs → PNG/HTML/GIF/MP4, examples/ specs, components/ reusable layouts); rules in docs/diagram-visual-guide.md
/scripts/diagram/interactive/ — clickable diagrams for HTML pages (lane-flow, choice, timebar specs → build.mjs) and check-page.mjs, the overflow/overlap check for any HTML page; rules in docs/diagram-interactive.md
/scripts/sync_toolkit.py  — copies shared skill files from ../agent-toolkit; edit them there, never here
/docs/diagram-components.md — which component to pick for which content shape
/docs/diagram-visual-guide.md — diagram and live-diagram rules, spec reference and workflow; style values live in scripts/diagram/tokens.json
/scripts/deck_lint.py     — PPTX visual-acceptance lint (`make deck-lint`): cover artwork, dominant element, geometry-derived layout rhythm; rules in scripts/lib/deck.py; scripts/deck_hook.py gates delivery as a Claude Code Stop hook
/scripts/verify_hook.py   — Claude Code Stop hook: runs Python and/or web checks for code changed this session and blocks newly added skip/only/xfail test markers (docs/dev-sop.md § Agent session discipline)
/scripts/toolkit_sync.py  — publishes reusable files to ../agent-toolkit (`make toolkit-sync`, Claude Code Stop hook); list in config/toolkit_sync.yaml, hashes in config/toolkit_sync.lock.json; commits and pushes only the files it synced
/.agents/skills/doc-writing/ — document-writing rules; references/corrections.md is the public-safe log of the owner's document corrections
/scripts/personal_os_mcp.py — read-only MCP server (stdio): daily logs, alerts, weekly base score, thresholds, decisions, reports, profile; query logic in scripts/lib/pos_mcp.py, fixtures in tests/fixtures/pos_mcp/
/scripts/sculta_build.py — headless Sculta runner + glTF validation (`make sculta-build`); scene build scripts live in scripts/sculta/ (`.sculta`), outputs in ignored output/sculta/; `scripts/scene_assets.py import-built` ships an approved GLB into web/public/office-materials/ with its build script as provenance
/.mcp.json                — project MCP registration for the Personal-OS server
/scripts/delivery_ledger.py — AI delivery ledger (`make delivery`, weekly §4.7): outcome metrics from git log + Claude Code token use; parsing in scripts/lib/delivery.py
/scripts/git_hours.py     — working-hours check for commits and pushes, installed into other repos' hooks (`make git-hours`, `make day-off`)
/scripts/nutrition.py     — nutrition query adapter (reads datasets/nutrition)
/scripts/nutrition_validate.py — nutrition dataset structure validator (`make nutrition-validate`)
/scripts/lib/nutrition/   — shared implementation for the nutrition adapter (basis conversion, macro/cost derivation)
/scripts/flow_graph.py    — derives web/public/flows.json for the `/flows` dashboard (`make flows`); structural parts auto-derived, see lib/flows/
/scripts/lib/flows/       — Makefile/script/submodule parsing for the flow graph; a `# flow: <group>` header in a script is the only manual input it reads
/scripts/office_monitor.py — on-demand, read-only Codex + Claude Code session observation for the local `/office` attention radar
/scripts/lib/office/      — bounded incremental transcript adapters; attention.py owns zones, replay segments and the agent-wait definition
```
