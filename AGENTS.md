# Personal-OS — AI Agent Collaboration Protocol

> Short, always-loaded rules for all harnesses (Claude Code / Codex / …). Detail lives in `docs/`; route through [`docs/INDEX.md`](docs/INDEX.md).
> `CLAUDE.md` is a symlink to this file — do not add content there.

## Project Overview
A personal management system that drives data-driven self-management through structured logs + AI agents. Core loop: daily logging → logic-engine alerts → weekly synthesis analysis → next-week scheduling.

## Where to Look
- Directory map (`make doctor` validates it): [`docs/repo-layout.md`](docs/repo-layout.md) — read before guessing a path
- Commands: [`docs/commands.md`](docs/commands.md); `make help` lists every target
- Collaboration protocol: [`docs/agent-protocol.md`](docs/agent-protocol.md) — read the named section before the matching task below
- Everything else (design, plans, decisions, knowledge): [`docs/INDEX.md`](docs/INDEX.md)

## Key Conventions
- Daily log filename format: `YYYY-MM-DD.md`
- YAML frontmatter must validate against `scripts/lib/schema.py`; the field list must stay in parity with the template (optional fields may be left blank)
- All thresholds are read from the owner's `data/config/thresholds.yaml` — no hardcoded magic numbers in scripts
- `web/` UI uses [Astryx](https://github.com/meta/astryx) (`@astryxdesign/core/<Name>` components, `var(--color-*)` tokens); there is no local design system — don't add token files, custom primitives or design lint ([wiring](web/README.md#interface-design))
- Scripts use Python 3, dependencies in `requirements.txt` (`make setup` installs into `.venv/`)
- All output must conform to the CommonMark standard
- Before extending a custom external-service integration, check whether an official connector or MCP meets the required capabilities. Verify coverage and affected consumers before retiring the existing integration.
- When a request concerns weekend design, travel framing, public writing, or personal knowledge direction, read the owner's `data/reference/personal-direction.md` if present; otherwise ask when needed
- Before saying a `web/` change works, drive it with `.agents/skills/verify-web/` (isolated launch → doctor → journey → evidence → cleanup) and cite the evidence folder; when a route, control or entry point changes, update its `features/` file in the same change
- Before creating or changing any 3D scene, asset, camera or movement control (`/office`, `/home-design`, or new), read `docs/design/3d-scene-standard.md`; office and home follow the same standard, and only §4 per-scene parameters may differ

## Always-On Rules
- All content — logs, reports, skills — is written in English. Sole exception: `data/travel/` (trip plans may use the traveler's preferred language).
- Scheduling: reference `data/user_profile.md`. Scoring uses Output 40 / Health 30 / Mental 20 / Habits 10. Log style: engineer's-eye view with `[Status: OK/Warning/Critical]`.
- Targeted edits to an existing document preserve its tables, sections and presentation unless a structural change is requested.
- Done means checked: `make test` (Python + web typecheck + Vitest, ~30 s) passes; the Stop hook `scripts/verify_hook.py` enforces it for code changed this session. Session rules: [Agent session discipline](docs/dev-sop.md#agent-session-discipline).
- Wrap-up: offer 3 next steps only after a concrete task; skip it in exploratory or research-only conversations (details: [Give Three Next Steps](docs/agent-protocol.md#give-three-next-steps-when-wrapping-up)).
- Corrections: when told to behave differently going forward, append an entry to `reports/corrections/pending.md`; never edit this file or merge an entry yourself (details: [Correction Queue](docs/agent-protocol.md#correction-queue)).

## Read Before These Tasks
Read the matching section of [`docs/agent-protocol.md`](docs/agent-protocol.md#collaboration-notes) first:
- Visual artifacts (PPT, post, explanatory graphics) → artifact rule
- Image generation → ask style (cartoon 3D / abstract editorial), save under `data/reference/photo-editing/`
- Social posts → Malaysian Chinese colloquial wording; pinned comment asks one concrete question readers can answer
- Outward-facing text (blog / LinkedIn / README prose / commit body) → `data/reference/voice-guide.md`
- Questions for a decision-maker, review findings, status updates → BLUF decision-questions rule
- Weekly agent audits and mistake-class fixes → Audit and Learn from Corrected Outputs sections
