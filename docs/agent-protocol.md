# Agent Collaboration Protocol

Owner of the detailed collaboration conventions for all harnesses (Claude Code / Codex / …). `AGENTS.md` keeps the always-on rules and points here for each task-specific section.

## Repository Conventions
- Daily log filename format: `YYYY-MM-DD.md`
- YAML frontmatter must validate against `scripts/lib/schema.py`; the field list must stay in parity with the template (optional fields may be left blank)
- All thresholds are read from the owner's `data/config/thresholds.yaml` — no hardcoded magic numbers in scripts
- Scripts use Python 3, dependencies in `requirements.txt` (`make setup` installs into `.venv/`)
- All output must conform to the CommonMark standard
- `web/` UI uses [Astryx](https://github.com/meta/astryx) (`@astryxdesign/core/<Name>` components, `var(--color-*)` tokens); there is no local design system — don't add token files, custom primitives or design lint ([wiring](../web/README.md#interface-design))
- Before saying a `web/` change works, drive it with `.agents/skills/verify-web/` (isolated launch → doctor → journey → evidence → cleanup) and cite the evidence folder; when a route, control or entry point changes, update its `features/` file in the same change
- Before creating or changing any 3D scene, asset, camera or movement control (`/office`, `/home-design`, or new), read [`design/3d-scene-standard.md`](design/3d-scene-standard.md); office and home follow the same standard, and only §4 per-scene parameters may differ
- Before extending a custom external-service integration, check whether an official connector or MCP meets the required capabilities. Verify coverage and affected consumers before retiring the existing integration.
- Git: approval to do the work is not approval to commit. Leave changes uncommitted until the owner explicitly asks to commit, sibling repos (e.g. `interview-cue`) included. A pull request I open for requested work is merged into `main` once CI is green, without asking; a failing or flaky check blocks the merge.
- Git identity: before any commit, verify author and committer email are `ykekelvin0220@gmail.com` in the main repo, every initialized submodule and the private `data/` repo (repo-local config); leave company-wide Git settings untouched.
- Done means checked: `make test` (Python + web typecheck + Vitest, ~30 s) passes; the Stop hook `scripts/verify_hook.py` enforces it for code changed this session. Session rules: [Agent session discipline](dev-sop.md#agent-session-discipline).

## Collaboration Notes
- Scheduling and scoring rules live in the `coach-planner` skill
- Log style: engineer's-eye view, marked with `[Status: OK/Warning/Critical]`
- When a request concerns weekend design, travel framing, public writing, or personal knowledge direction, read the owner's `data/reference/personal-direction.md` if present; otherwise ask when needed
- All content — logs, reports, and skills alike — is written in English. Sole exception: `data/travel/` (see [repo-layout.md](repo-layout.md)) — trip plans may use the traveler's preferred language, because map search queries, mini-program names and restaurant names have to stay in the local script to be usable on the ground
- Before creating or editing authored visual artifacts (PPT, post, explanatory graphics), read `docs/artifact-design-guide.md` and private `data/reference/artifact-style.md` when present, then the medium adapter (`docs/presentation-guide.md` or `docs/social-post-visual-guide.md`) and applicable artifact skill. Load `data/posts/brand.md` and account identity images only for posts unless explicitly requested for another medium. Blog structural rules do not govern slides or carousels; artifact language follows the user's brief.
- Process, architecture or flow diagrams rendered as images (still or GIF/MP4 loop) for a post, slide or explainer: write a spec and render it with `scripts/diagram/render.mjs` per [`docs/diagram-visual-guide.md`](diagram-visual-guide.md). Change style in `scripts/diagram/tokens.json` / `kit.js`, never per diagram. Mermaid inside Markdown docs stays Mermaid.
- Before writing questions for a decision-maker, review findings, status updates or handoffs, follow [`knowledge/bluf-decision-questions.md`](knowledge/bluf-decision-questions.md): question-first titles, A/B options with a recommendation, "default unless you object" for trivial items, openable evidence. The same BLUF order applies to any conclusion-bearing document: the conclusion and its practical consequence sit directly under the title, then verification scope, then evidence.
- For a personal avatar or a job-application photo, use the owner's preferred portrait recorded in `data/career/application-profile.md`.
- During an authorized browser walkthrough, continue routine reversible verification and cleanup without asking; keep any confirmation the active tool policy requires.
- Read `data/reference/voice-guide.md` if present before writing **outward-facing text** (blog / LinkedIn / README prose / commit body). Internal repo reports use the `[Status: ...]` convention.
- For targeted updates to an existing document, preserve its tables, section coverage and presentation unless the user explicitly requests a structural change. Scope a request to simplify one part to that part.
- For image generation requests, follow `data/reference/photo-editing/STYLE-PREFERENCES.md` if present (it owns style choice and when to ask). Save all generated variants and revisions under `data/reference/photo-editing/<YYYY-MM-DD>-<subject>/`, preserve source inputs, and link the saved outputs when delivering.
- Write every social post's title, caption, pinned comment and in-image text in moderate Malaysian Chinese colloquial wording (e.g. scan, e-wallet, lah/leh used sparingly). Slang must not alter verified facts or disclaimers.
- Every social post's `publish.txt` pinned comment asks one concrete question readers can answer from their own experience, tied to the post (revised 2026-12-11 from the next-topic A/B rule; replies and comments are the signals Threads and XHS distribute on). A next-topic A/B choice is allowed when it is that question; do not substitute a generic opinion poll or an unrelated engagement question. Keep the pinned-comment draft in `post.md` aligned.

## Audit the Agent Itself After a Session Ends
`make eval` converts a transcript into a record under `reports/evals/`: facts + mechanical
signals (write-before-read / unverified-mutation / tool-error-loop / user-correction …),
each signal annotated with "what evidence would falsify it."

- The `judgement` / `agents_md_change` / `notes` fields are **always null at generation time**.
  An auditor that scores itself is equivalent to giving the audited party write access —
  that's the same pitfall as in `/decision-log`. The owner fills these in afterward.
- Regenerating never overwrites already-filled review fields (unless `--force`).
- A single eval proves nothing; the distribution from `make eval-rollup` is the evidence. If the
  same signal fires in over half the sessions in a month → that's a bug in AGENTS.md, not in that session.

## Learn from Corrected Outputs


When the user indicates that an output missed their intent, fix the current result first,
then consider whether the cause was execution error, missing context, conflicting
documentation, unclear skill guidance, or repeatable work better handled by a template,
script, or validator. Do not turn every correction into a new rule. When a small systemic
improvement could substantially reduce future rework or prevent consequential errors,
explain the evidence, expected benefit, and smallest proposed change, and seek the user's
agreement before applying it. Follow the Correction Queue for changes to agent behavior.

When a mistake class recurs (two or more occurrences), fix it at the highest level that works:
architecture (one owner, one supported way) → types/schema → lint, hook or CI check whose error
names the fix → behavior test → docs/agent rule last, for judgment calls only. Prove a new check
fails on the real past mistake. `reports/corrections/enforcement.md` pairs each rule with what
enforces it; a rule that recurs while only docs enforce it is a repeat — escalate it, don't reword it.

## Correction Queue
When I (the agent) recognize mid-session that you're correcting my behavior — not just fixing a
file, but telling me to do something differently going forward — I append an entry to
`reports/corrections/pending.md` instead of editing `AGENTS.md` directly. Same pitfall as the eval
records above: the party being corrected can't be the one deciding its own instruction change.

- Detecting "this is a correction" is a judgment call I make in the moment — there is no hook that
  fires on this deterministically, so I can miss one. If you notice I should have logged something
  and didn't, tell me to log it retroactively.
- Each entry: date, what I did, your correction (quoted), a proposed AGENTS.md wording change, and
  the proposed enforcement level (see the ladder above) with why a higher level doesn't work.
  Status starts `pending`.
- I never merge an entry into AGENTS.md myself. You review the queue (ask me to "review the
  correction queue" any time, or batch it into a session like the one that added this section),
  accept/reword/reject each one, and only then does it land in AGENTS.md — the entry then moves to
  `reports/corrections/archive.md` with the outcome noted.
- Low volume is fine — this isn't meant to fire every session. If it's firing constantly, that's
  itself a signal the underlying instructions are wrong often enough to need a bigger rewrite, not
  a queue of patches.
