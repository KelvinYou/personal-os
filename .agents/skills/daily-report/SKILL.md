---
name: daily-report
description: Save the user's daily observations to their private CSV.
argument-hint: [brain-dump text]
---

Use the date the user gives or today's date in the configured timezone. Append the user's observations as free-form notes with `.venv/bin/python scripts/daily_observation.py [YYYY-MM-DD] --note`, passing the notes on standard input. The command adds or updates the date in `data/daily/observations.csv`. Record explicitly supplied measurements in their matching CSV columns when requested.

Blank means unknown. An explicit zero means the owner observed zero. Never invent an observation from silence, a routine schedule, or a value remembered from an earlier session.
