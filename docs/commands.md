# Common Commands

Owner of the command reference. `make help` lists every target, including knowledge, Mermaid and web checks.

- `make setup` — create `.venv` and install dependencies
- `make setup-ideas` — install the optional Claude SDK for startup-idea model execution
- `make setup-private DATA_REPO=...` — attach the user's own private repo to `data/`; never overwrite existing files
- `make doctor` — environment self-check; distinguishes error / expected (e.g. data not checked out due to missing permission) / warning
- `make clean-web` — delete isolated Next.js build caches (`web/.next-*`, ~200 MB each) and `web/test-results`; Playwright and one-off `NEXT_DIST_DIR` builds never remove their own
- `make help` — discover the full command list, including knowledge, Mermaid, and web checks
- `make test` — Python tests + web typecheck + web unit tests (Vitest, `web/tests/*.test.ts`)
- `make test-browser [SUITES=...]` — real-browser Playwright regressions (`web/tests/browser/*.spec.ts`) on an isolated dev server; not part of `make test`; run it before and after any 3D movement/camera change
- `make kb-check` / `make kb-index` / `make kb-eval` / `make kb-graph` — knowledge-note contract, compact catalog, retrieval checks, and disposable Mermaid view
- `make kb-notes Q="question"` — search the private personal notes in `data/notes/` (notes with frontmatter only, `archive/` excluded); without `Q` it prints their catalog
- `make kb-notes-eval` — run the private golden queries in `data/notes/_queries.yaml` against `data/notes/`; a no-op when the private repo is absent
- `make today` — generate today's log template
- `make idea-validate IDEA_INPUT=...` — validate a startup-idea input without model calls
- `make idea-init IDEA_INPUT=...` — create a private startup-idea record
- `make idea-evaluate IDEA_INPUT=... [IDEA_MODE=multi]` — run the startup-idea pipeline
- `make idea-confirm-test IDEA_ID=... IDEA_RUN_ID=... IDEA_TEST_ID=...` — confirm one test contract
- `make idea-record-result IDEA_ID=... IDEA_RUN_ID=... IDEA_TEST_ID=...` — append a user-owned test result
- `make idea-add-evidence IDEA_ID=... IDEA_INPUT=...` — append evidence to an idea record
- `make coros-health` — evaluate normalized official COROS MCP evidence from stdin; no daily-log writes
- `make check` — run the logic engine against local recorded logs (does not query COROS)
- `make mcp` — start the read-only Personal-OS MCP server on stdio (`scripts/personal_os_mcp.py`); project `.mcp.json` registers it for Claude Code. Data dir override: `PERSONAL_OS_DATA`
- `make blender-smoke` / `make blender-build SCRIPT=... OUT=...` — headless Blender build (`--factory-startup`, fails on Python errors) + pinned `gltf-transform validate` for `.glb`/`.gltf`; Blender from `SCENE_BLENDER`, `PATH` or the macOS app bundle ([workflow](design/blender-scene-workflow.md))
- `make weekly` — aggregate local evidence; `COROS_INPUT=-` adds client-queried official MCP evidence via stdin
- `make report` — lint + logic check + weekly synthesis; prepares the prompt for an AI-authored report
- `make wealth` — Tracked Assets: cash/maturities/rates + stock valuation (NAV-priced products still excluded)
- `make finance-template` / `make finance-refresh [DRY=1]` — write a fill-in template (balances, rates, debt, trades) to `data/finance/refresh-input.yaml`, then apply it through `scripts/finance_edit.py` in one validated batch and record today's history snapshot
- `make nutrition-validate` — check `datasets/nutrition` structure (required fields, enums, unique ids, price/food references, RDA coverage)
- `make flows` — regenerate `web/public/flows.json` for the `/flows` dashboard (Makefile targets + script read/write edges + submodule touchpoints); `make doctor` warns if this drifts out of sync
- `make workflows` — list every workflow in `config/workflows.toml` (trigger, owning skill, make targets / hook scripts / launchd job) and report drift against `.agents/skills/`, `.claude/skills/` links, the Makefile, `.claude/settings.json` hooks and installed `com.personal-os.*` launchd jobs; filter with `AREA=` / `TRIGGER=`. Add a workflow there whenever you add a skill, hook or scheduled job
- `make office` / `make office-check` — launch the loopback-only attention radar / check local Codex + Claude Code observation; limits live under `office` in private thresholds
- `make office-push-test` — send one phone push (ntfy) and print the subscribe URL; config under `office.push` in private thresholds
- `make agent-wait [DATE=...]` — weekly agent wait on human (review latency) from local transcripts; also §4.6 of `make weekly`
- `make delivery [DATE=...] [WEEKS=4]` — AI delivery ledger: commits, AI-assisted share, reverts, fix-commit share, commit size and Claude Code tokens against the trailing baseline; also §4.7 of `make weekly`
- `make eval` — convert the most recent Claude Code session into an eval record (`SESSION=recent-3` to select one)
- `make eval-rollup` — monthly agent-signal rollup; the owner reads this, not individual evals
