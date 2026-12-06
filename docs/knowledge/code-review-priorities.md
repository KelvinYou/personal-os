---
type: howto
status: active
summary: Review a change in a fixed priority order (correctness, breakage, maintainability, security, performance) and label every comment as blocking, suggestion or question so the author knows what must change before merge.
updated: 2026-12-06
---

# Code review priorities

Code review is communication, not correction. The goal is a better codebase,
not proving the author wrong. Read the PR description first and understand the
intent before reading the code.

## Priority order

| Priority | Check | What goes wrong |
|---|---|---|
| 1 | Correctness | Logic doesn't match the requirement; edge cases missed |
| 2 | Breakage | Side effects on shared state, race conditions in async code, missing error handling at boundaries (API calls, DB queries, user input) |
| 3 | Maintainability | Hard to read in six months, unclear naming, over-abstracted or duplicated, hard to test |
| 4 | Security | Input not validated before it reaches logic or the database, secrets in code, authorization missing at the endpoint (see [API endpoint security](api-endpoint-security.md)) |
| 5 | Performance | N+1 queries, unnecessary re-renders, large payloads — only when it matters |

Stop at the first level that fails badly: a correctness bug makes style
comments noise.

## How to write feedback

- **Be specific.** "This is wrong" is useless; "this throws when `user` is
  null on line 34" is actionable.
- **Label every comment** so blocking and optional feedback never blur:

| Label | Meaning | Example |
|---|---|---|
| Blocking | Must fix before merge | "This throws when `user` is null" |
| Suggestion | Take it or leave it | "This could be simpler with X" |
| Question | I may be missing context | "Why X over Y here?" |

- **Name good work.** Saying what was done well reinforces it.

## What to avoid

- Style nitpicks: linters and formatters in CI own formatting, so reviewers
  spend attention on logic.
- Rewriting the author's code in a comment: suggest the approach, not the full
  implementation.
- Explaining the same standard twice: if it keeps coming up, document it once.

In Personal-OS, review findings for a decision-maker also follow the BLUF rule
in [BLUF decision questions](bluf-decision-questions.md).
