---
name: decision-log
description: >
  Capture important decisions and support later review using the owner’s context and evidence.
argument-hint: [one-line description of your decision, or leave blank to enter interactive mode]
allowed-tools: Read, Write, Bash, Grep, Glob
---

# Decision Journal

Capture the owner's decision with the context, reasoning, trade-offs, and evidence
that matter for later review. Use the existing private decision record format when
saving so the journal remains searchable. Choose a review date only when useful or
requested. Treat old entries and outcomes as evidence for subsequent decisions.

Attribute outcomes to the owner or their records. Preserve earlier observations
and distinguish later analysis from the original decision. Offer decision analysis
when requested, drawing on the owner's context and relevant research.

## Data integrity
- Show the inferred record (category, stakes, reversibility, review date) and write
  the file only after the owner confirms or corrects it.
- If a file with the same name exists, ask for a new slug or explicit overwrite.
- Never modify `actual_outcome` / `calibration_delta` / `lesson`: the owner fills them
  by hand at review time. Put your own analysis in a separate, labelled section.
