# Personal-OS Documentation Index

This directory is the durable, agent-readable knowledge layer of Personal-OS. It is not the owner of private personal state; private facts remain under `data/`.

## Start here

- Agent protocol: [`agent-protocol.md`](agent-protocol.md) — repository conventions (logs, schema, `web/`, 3D, integrations), writing, artifacts, images, posts, audits and the correction queue; `AGENTS.md` keeps only the always-on rules
- Directory map: [`repo-layout.md`](repo-layout.md) — validated by `make doctor`; commands in [`commands.md`](commands.md)
- Skill cheat sheet: [`skills-cheatsheet.md`](skills-cheatsheet.md) — owner-facing "I want to do X → which skill / which doc"; generated, agents still route by each skill's `description`
- System direction: [`VISION.md`](VISION.md); owner preferences live in `data/reference/personal-direction.md` when provided
- Architecture and invariants: [`../ARCHITECTURE.md`](../ARCHITECTURE.md)
- Settled decisions: [`DECISIONS.md`](DECISIONS.md)
- Unfinished work: [`ROADMAP.md`](ROADMAP.md) and [`plans/`](plans/)
- Interface design: [Astryx](https://github.com/meta/astryx) components and tokens; setup notes in [`../web/README.md`](../web/README.md#interface-design)
- Travel source/build contract: [`design/travel-md-html-build.md`](design/travel-md-html-build.md); content remains in private `data/travel/`
- Skill regression evidence: [`../reports/skill-regressions/README.md`](../reports/skill-regressions/README.md); synthetic cases, independent reviews and the local `/skill-regressions` view
- Knowledge base: [note contract, index, retrieval eval and graph](design/knowledge-base.md) behind `make kb-check` / `kb-index` / `kb-eval` / `kb-graph`; notes live in `knowledge/`
- Implementation-ready designs: [`design/`](design/)
- Office collaboration: [task, handoff and managed-team contract](design/office-collaboration.md); private board, advisory resource claims and fresh read-only teams
- Office attention radar: [purpose, observation v2, zones, replay and agent-wait metric](design/office-attention-radar.md) — owns the office direction; the garden town below is frozen as the classic view
- Proposed immersive Office: [fullscreen world, Lab/Finance boards and Malaysia sky](design/office-immersive-world.md) — draft implementation plan; both departments operate inside one fullscreen world
- Content Lab: moved to `~/Documents/dev/social-lab` (2026-12-18) with its design, plan and headless pipeline; the town keeps an empty Content Lab building shell with no department
- Malaysian folklore party game: delivery plan in private `data/plans/malaysian-folklore-web-game.md` — same-room multiplayer rule-based horror for friend dinners, XHS-first, solo prologue, licence-only revenue; planned, separate public repo
- Quiet Library (healing study room): plans, design and validation live in its own repo, `~/Documents/dev/quiet-library/docs/`
- Finance workbench: [durable funding tasks, policy audit and cash-only planning](design/finance-workbench.md) — private revisions and saved results; existing holdings and transaction evidence keep their owners
- Finance research desk: [Finance manager proposals, buy-vs-rent model and owner review](design/finance-research.md) — Python owns every number; public market rules in `config/research/`
- Office town: [Lab and Finance as departments of one flat town](design/office-world.md) — `/office` shows both buildings at once; no doors, street or page changes; `?dept=`/`?station=` deep links
- Virtual office: [role wardrobes and character preview](design/office-character-styles.md), [modern garden town](design/office-garden-town.md), [courtyard studio and skill neighborhoods](design/office-courtyard.md), [host movement and cameras](design/office-player-controls.md), [action inbox and persistent results](design/office-workbench.md), [implementation phases](plans/virtual-office.md), [observation design](design/ai-office-monitor.md) and [direct web tasks](design/office-direct-tasks.md) and [fixed skill employees](design/office-skill-employees.md); local Codex records, separate demo mode and opt-in owned execution
- Office posts: the `/posts` reader and posts board were removed; posts data and design moved to `~/Documents/dev/social-lab` (2026-12-18)
- Time-bound evidence: [`analysis/`](analysis/); check each document's re-verification date before citing it
- Evergreen, cross-project notes: [`knowledge/`](knowledge/)
- Agent automation: [session cost](knowledge/agent-context-budget.md), [unattended loops](knowledge/unattended-agent-loops.md), [checks at the single exit](knowledge/checks-at-the-single-exit.md)
- Personal study notes (tech / thinking / health), migrated from the retired notes site: private `data/notes/`; nutrition data itself stays in `datasets/nutrition/`, Malaysian work rules (EPF, tax, leave, holidays) in `datasets/malaysia-work/`. Use `make kb-notes Q="<question>"` to retrieve relevant owner notes and consider them alongside current evidence
- Solo startup engineering: [database and Git practices from prototype to production](knowledge/solo-startup-database-and-git.md)
- Release and deploy: [cross-repo standard](release-standard.md) — tags, version scheme by repository kind, rollback, per-repo gaps; each repo's own release doc keeps the mechanics
- 3D construction: [fast world workflow](design/3d-world-workflow.md) — local asset catalog/import, warm previews, scoped final checks and the world-builder skill
- 3D scenes: [scene standard](design/3d-scene-standard.md) (units, colour, lighting, palettes, acceptance) for any runtime 3D change; [AI assisted asset workflow](knowledge/ai-3d-asset-workflow.md) for generating an asset; [Sculta workflow](design/sculta-scene-workflow.md) for authoring a scene in Sculta (`make sculta-build`); private scene evidence remains in the project record
- Video editing reference: [`workflow and creative acceptance`](knowledge/video-editing-workflow.md), then [`HDR to SDR and export checks`](knowledge/hdr-to-sdr-video.md); personal cases belong under `data/reference/video-editing/`
- Authored artifacts: [shared design and delivery](artifact-design-guide.md), with private `data/reference/artifact-style.md` for selected appearance; [presentation format](presentation-guide.md) for PPT. Post identity is not inherited by other media. Process/architecture diagrams and live GIF/MP4 loops: [diagram visual guide](diagram-visual-guide.md); layout picker: [diagram components](diagram-components.md).
- Social post graphics: visual guide, `social-post` skill and private posts data moved to `~/Documents/dev/social-lab` (2026-12-18); current platform focus is XHS only
- External facts: [`../market/`](../market/) and public submodules; do not copy private values here
- Stock pipeline, individual-ticker research, and backtest results: [`../repos/ai-stock-analysis/docs/`](../repos/ai-stock-analysis/docs/) and [`../repos/ai-stock-analysis/reports/analysis/`](../repos/ai-stock-analysis/reports/analysis/)

## Source-of-truth matrix

| Question | Canonical owner | Do not duplicate into `docs/` |
|---|---|---|
| System invariants and data-flow contracts | `ARCHITECTURE.md` | Design prose that contradicts them |
| COROS live connection and evidence normalization | [`design/coros-official-mcp.md`](design/coros-official-mcp.md), official provider/client schemas | Password-client setup or a second live health source |
| Authored artifact design and delivery | [`artifact-design-guide.md`](artifact-design-guide.md); private appearance in `data/reference/artifact-style.md` | Duplicate palette/style rules in medium adapters |
| Presentation format | [`presentation-guide.md`](presentation-guide.md) | Social account identity or portrait carousel constraints |
| Post format and identity | `~/Documents/dev/social-lab`: `docs/social-post-visual-guide.md`, private `data/posts/brand.md` and `README.md` (moved 2026-12-18) | Account identity in general-purpose artifact defaults |
| Shared interface design | [Astryx](https://github.com/meta/astryx) (upstream); wiring in [`../web/README.md`](../web/README.md#interface-design) | Local token files, custom primitives or design lint rules |
| 3D scene conventions and palettes | [`design/3d-scene-standard.md`](design/3d-scene-standard.md) | Per-design-doc lighting, colour or unit rules |
| Agent collaboration conventions | [`agent-protocol.md`](agent-protocol.md); always-on subset in `AGENTS.md` | A second copy of a rule in `AGENTS.md` or a skill |
| Release, tag and deploy rules across repositories | [`release-standard.md`](release-standard.md) | Per-repo copies of the shared rules; repo docs keep only their mechanics |
| Directory layout and `make` commands | [`repo-layout.md`](repo-layout.md), [`commands.md`](commands.md) | Path or command lists in README or skills |
| Product direction | `docs/VISION.md` | A second active direction document |
| Settled trade-offs | `docs/DECISIONS.md` | Reopening them without a new decision |
| Unfinished implementation work | `docs/ROADMAP.md` and linked plans | A second checklist in a design doc |
| Public external facts | `market/` or owning public submodule | Personal holdings, targets, or transactions |
| Stock pipeline code, ticker analyses, and backtest records | `repos/ai-stock-analysis/` | Duplicate stock research artifacts in Personal-OS `reports/analysis/` |
| Personal wealth and cross-asset allocation analysis | `data/analysis/` and `.agents/skills/wealth-manager` | Recasting portfolio planning as stock-pipeline research |
| Finance dashboard and transaction evidence | [`design/finance-overview.md`](design/finance-overview.md); balances and journal under private `data/finance/` | Inferring investment returns from balance growth |
| Daily state, profile, finance, travel, ideas | Owner's independent private `data/` repository | Any copy of the private source text |
| Evergreen understanding | `docs/knowledge/` | Time-series logs or stale research without provenance |

## Agent read order

1. Read this index and choose the owner.
2. Search the owner's directory by title, summary, or heading.
3. Read only the relevant heading or the smallest complete note.
4. Return the source path, document status, and freshness/re-verification date when present.
5. Research missing external facts when needed and distinguish them from repository contracts.

## Knowledge-note contract

New files under `docs/knowledge/` are small, concept-oriented notes. They require `type`, `status`, `summary`, and `updated` frontmatter. Add `review_after` only when the note can expire. Use standard relative Markdown links so GitHub, local tools, and Obsidian can read the same source.

Existing root documents and lifecycle directories keep their current owners. Do not bulk-migrate them just to make the tree look uniform.

## Privacy and lifecycle

- `docs/` is shareable repository knowledge. Older analyses and plans may describe the original author; never treat those examples as a fork owner's facts or goals.
- Private personal facts belong in `data/`; public abstractions may link to them conceptually without copying the values.
- Drafts are not evergreen knowledge until their claims are resolved and their owner is clear.
- Superseded notes should point to their replacement rather than silently disappearing.

## Views

Obsidian search/graph/backlinks and generated Mermaid or HTML pages are views. Markdown files and their links remain the source of truth; generated views must be disposable and reproducible.
