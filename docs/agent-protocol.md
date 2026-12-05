# Agent Collaboration Protocol

Owner of the detailed collaboration conventions for all harnesses (Claude Code / Codex / …). `AGENTS.md` keeps the always-on rules and points here for each task-specific section.

## Collaboration Notes
- When generating a schedule, always reference the routine/diet preferences in `data/user_profile.md`
- The scoring framework uses four weighted dimensions (Output 40 / Health 30 / Mental 20 / Habits 10)
- Log style: engineer's-eye view, marked with `[Status: OK/Warning/Critical]`
- All content — logs, reports, and skills alike — is written in English. Sole exception: `data/travel/` (see [repo-layout.md](repo-layout.md)) — trip plans may use the traveler's preferred language, because map search queries, mini-program names and restaurant names have to stay in the local script to be usable on the ground
- Before creating or editing authored visual artifacts (PPT, post, explanatory graphics), read `docs/artifact-design-guide.md` and private `data/reference/artifact-style.md` when present, then the medium adapter (`docs/presentation-guide.md` or `docs/social-post-visual-guide.md`) and applicable artifact skill. Load `data/posts/brand.md` and account identity images only for posts unless explicitly requested for another medium. Blog structural rules do not govern slides or carousels; artifact language follows the user's brief.
- Any process, architecture or flow diagram (still or GIF/MP4 loop), in a post, slide, doc or README: write a spec and render it with `scripts/diagram/render.mjs` per [`docs/diagram-visual-guide.md`](diagram-visual-guide.md). Change style in `scripts/diagram/tokens.json` / `kit.js`, never per diagram.
- Before writing questions for a decision-maker, review findings, status updates or handoffs, follow [`knowledge/bluf-decision-questions.md`](knowledge/bluf-decision-questions.md): question-first titles, A/B options with a recommendation, "default unless you object" for trivial items, openable evidence.
- Read `data/reference/voice-guide.md` if present before writing **outward-facing text** (blog / LinkedIn / README prose / commit body). Internal repo reports use the `[Status: ...]` convention.
- For targeted updates to an existing document, preserve its tables, section coverage and presentation unless the user explicitly requests a structural change. Scope a request to simplify one part to that part.
- For image generation requests, read `data/reference/photo-editing/STYLE-PREFERENCES.md` if present. Ask whether the owner wants cartoon 3D or abstract editorial before generating when the style is unspecified. If the current request or ongoing task already specifies a style or requests both, proceed without asking again. Honor other explicit image instructions. Save all generated variants and revisions under `data/reference/photo-editing/<YYYY-MM-DD>-<subject>/`, preserve source inputs, and link the saved outputs when delivering.
- Write every social post's title, caption, pinned comment and in-image text in moderate Malaysian Chinese colloquial wording (e.g. scan, e-wallet, lah/leh used sparingly). Slang must not alter verified facts or disclaimers.
- Every social post's `publish.txt` pinned comment must ask which topic readers want covered in the next post. Follow the established next-topic A/B format when applicable; do not substitute an opinion poll or an unrelated engagement question. Keep the pinned-comment draft in `post.md` aligned.

## Give Three Next Steps When Wrapping Up
After answering a request, proactively offer 3 optional next steps — don't ask "anything else you need?":
- **The first one must be something I wouldn't have thought of but would find useful** — an opportunity visible from this context, not a restatement of what I just said.
- The 2nd and 3rd are natural follow-ups (what command to run, which file to change).
- One line each, with a concrete command or path. If you can't figure it out, don't guess.

Exceptions — skip this when: I'm issuing rapid consecutive instructions (meaning I already have a sequence in mind, and inserting suggestions would interrupt); this turn is itself me answering your question; or the conversation is exploratory or research-only, or I've said I'm not ready to act. Offer next steps there only when asked or when a concrete action is pending.

## Audit the Agent Itself After a Session Ends
`make eval` converts a transcript into a record under `reports/evals/`: facts + mechanical
signals (write-before-read / unverified-mutation / tool-error-loop / user-correction …),
each signal annotated with "what evidence would falsify it."

- The `judgement` / `agents_md_change` / `notes` fields are **always null at generation time**.
  An auditor that scores itself is equivalent to giving the audited party write access —
  that's the same pitfall as in `/decision-log`. A human or `/meta-coach` fills these in afterward.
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
