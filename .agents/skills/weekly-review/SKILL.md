---
name: weekly-review
description: >
  Review a week using the owner’s observations, relevant context, and current research. Use for weekly reviews, summaries, trends, or requests for a saved weekly report.
---

# Weekly Review

Use the owner's recorded observations, relevant previous weeks, and current research
to answer the review question. Select the evidence and structure for this review.
Explain meaningful changes, plausible causes, and actions supported by the evidence.

Where useful, run `make weekly DATE=YYYY-MM-DD` for local measurements or pass a
verified COROS snapshot as JSON on stdin with `make weekly DATE=YYYY-MM-DD COROS_INPUT=-`.
Keep dates, units, source provenance, and coverage. Read the underlying notes where
context matters. Treat unobserved values as unknown and connect external research
to the owner's actual circumstances. Use scoring only when requested and state
the method. Include next steps when the evidence supports them.

Save a requested weekly report under `data/reports/` and link it. Use the language
and level of detail that fit the request.
