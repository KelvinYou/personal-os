# Agent Collaboration Protocol

Owner of the detailed collaboration conventions for all harnesses (Claude Code / Codex / …). `AGENTS.md` keeps the always-on rules and points here for each task-specific section.

## Repository Conventions
- All thresholds are read from the owner's `data/config/thresholds.yaml` — no hardcoded magic numbers in scripts
- Scripts use Python 3, dependencies in `requirements.txt` (`make setup` installs into `.venv/`)
- `web/` UI uses [Astryx](https://github.com/meta/astryx) (`@astryxdesign/core/<Name>` components, `var(--color-*)` tokens); there is no local design system — don't add token files, custom primitives or design lint ([wiring](../web/README.md#interface-design))
- Before saying a `web/` change works, drive it with `.agents/skills/verify-web/` (isolated launch → doctor → journey → evidence → cleanup) and cite the evidence folder; when a route, control or entry point changes, update its `features/` file in the same change
- Before creating or changing any 3D scene, asset, camera or movement control (`/office`, `/home-design`, or new), read [`design/3d-scene-standard.md`](design/3d-scene-standard.md); office and home follow the same standard, and only §4 per-scene parameters may differ
- Before extending a custom external-service integration, check whether an official connector or MCP meets the required capabilities. Verify coverage and affected consumers before retiring the existing integration.
- Git: approval to do the work is not approval to commit. Leave changes uncommitted until the owner explicitly asks to commit, sibling repos (e.g. `interview-cue`) included. A pull request I open for requested work is merged into `main` once CI is green, without asking; a failing or flaky check blocks the merge. `scripts/toolkit_sync.py` may commit and push the files it syncs to `agent-toolkit` without asking (owner decision 2026-12-30).
- Git identity: before any commit, verify author and committer email are `ykekelvin0220@gmail.com` in the main repo, every initialized submodule and the private `data/` repo (repo-local config); leave company-wide Git settings untouched.
- Done means checked: `make test` (Python + web typecheck + Vitest, ~30 s) passes; the Stop hook `scripts/verify_hook.py` enforces it for code changed this session. Session rules: [Agent session discipline](dev-sop.md#agent-session-discipline).

## Collaboration Notes
- Before asking the owner for a fact, try to find it yourself (web search, official pages, repo data). Ask only for what is private to the owner or not published, and say what you already checked.
- Read the owner's recorded preferences in `data/reference/preferences.md` (language, post wording, pinned comment, image style) before writing chat replies, posts, images or outward text.
- Use the owner's observations, preferences, and relevant current research. Treat routines, thresholds, previous reports, and style guides as context. Choose the sources, language, and format to suit the task and audience.
- Use design guides, personal reference material, and reusable renderers where they help the requested deliverable. Preserve source evidence and private information.
- Use [the decision-question guide](knowledge/bluf-decision-questions.md) when it fits the audience and purpose.
- For a personal avatar or a job-application photo, use the owner's preferred portrait recorded in `data/career/application-profile.md`.
- During an authorized browser walkthrough, continue routine reversible verification and cleanup without asking; keep any confirmation the active tool policy requires.
- The owner’s voice guide can inform outward-facing copy when relevant to the brief.
- For targeted updates to an existing document, preserve its tables, section coverage and presentation unless the user explicitly requests a structural change. Scope a request to simplify one part to that part.
- Consult the owner’s image preferences when relevant. Preserve source inputs and save the requested deliverables in the task’s destination.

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
- Each entry: date, what I did, your correction (quoted), a **target file** with the proposed
  wording, and the proposed enforcement level (see the ladder above) with why a higher level
  doesn't work. Status starts `pending`.
- **Target the narrowest owner of the behavior:** the skill's `SKILL.md` or reference file when one
  skill owns it, the topic doc under `docs/` for a repo convention, a lint/test when the ladder allows.
  `AGENTS.md` is the target only for a rule that applies to every task.
- I never apply an entry myself before review. You review the queue (ask me to "review the
  correction queue" any time), accept/reword/reject each one. On accept I edit the target file in
  the same session, add or update the row in `reports/corrections/enforcement.md`, and move the
  entry to `reports/corrections/archive.md` with the outcome and the file it landed in.
  Exception: when you directly ask for the file change in the same message (e.g. "delete the
  playbook"), I make it at once and the entry records it as already applied.
- A correction about a document or explainer page also gets a general, public-safe row in
  [the doc-writing log](../.agents/skills/doc-writing/references/corrections.md) in the same turn
  (owner request 2026-12-30). Give its queue entry `**Class:** doc-writing`; `make test` fails when the
  log has no row with that date.
- Low volume is fine — this isn't meant to fire every session. If it's firing constantly, that's
  itself a signal the underlying instructions are wrong often enough to need a bigger rewrite, not
  a queue of patches.
