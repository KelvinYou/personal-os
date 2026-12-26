---
type: concept
status: active
summary: Put release checks in one gate that every publishing path must call, because written rules and per-script checks get skipped.
updated: 2026-12-26
---

# Checks belong at the single exit

Two failures from one content pipeline, both on work that already had written rules:

- **Text did not stop repeats.** 24 of 37 rejected drafts repeated an earlier mistake. Half of the rules were only
  text, and the agent that made the work also judged it.
- **A new path skipped the old checks.** A second publishing script replaced the first but shared only its parser.
  Validation, data sync and approval stayed behind in the old script, and nothing reported that they were missing.

## What to do

1. Find the last step before work leaves: publish, send, merge, deploy. Put every check in one gate there.
2. Make each path call the gate. A new script gets the checks by calling it, not by copying them.
3. Let the gate read its rules per target from configuration, and stop when a target has none.
4. Have someone other than the maker review: a separate read-only reviewer with accepted examples and past rejections.
5. When a rule is broken a second time, move it from text to code or a test.
6. When replacing a script, list what the old one checked and show where each check lives now.

Taste stays with a person: a gate can prove that a check ran, not that the result is good.

Related: [verification before delegation](agent-delegation-verification.md).
