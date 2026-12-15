# Scheduling and Calendar Reference

The private standing week, profile and previous deltas are sources of context
for a new plan. The owner's current request determines its format and scope.
The sidecar below is used when publishing to Calendar.

## Google Calendar sidecar

`scripts/sync_calendar.py` has two independent modes:

- `--protocol`: reads `data/protocol/standard_week.yaml`, syncs recurring anchors.
- `--week` (required for weekly publication): reads `data/reports/YYYY-w##-calendar.yaml` and syncs that week.

Dated Calendar sidecar schema:

```yaml
week: "YYYY-W##"
timezone: "<IANA timezone>"
calendar_id: "primary" # optional; defaults to GOOGLE_CALENDAR_ID
events:
  - date: "YYYY-MM-DD"
    start: "HH:MM"
    end: "HH:MM"
    title: "Calendar event"
    description: "Optional context"
```

Sync is delete-then-insert keyed by `week`; the sidecar must be regenerated in full, never append a
single event. A delta alone never creates a sidecar; write
`data/reports/YYYY-w##-calendar.yaml` for an explicit publication request. OAuth and
permission notes are in `scripts/lib/gcal.py`.

## Weekly delta output

```markdown
# YYYY-W## Delta

> Baseline: `data/protocol/standard_week.md`

## Exceptions
- YYYY-MM-DD: which time block changed, and how it's compensated

## Constraints
- active breaker / objective / experiment
```

Present as a Draft and wait for user confirmation before saving. Only after confirmation write to
`data/reports/YYYY-w##-delta.md`; if there's no exception, state explicitly that no file is needed.

## Timetable output templates

### Daily

```markdown
## [Day] MM-DD Timetable (Draft)

> State snapshot: Sleep Xh | Energy X/10 | Breaker: [None / breaker names]

| Time | Action | Notes |
|------|------|------|
| HH:MM | Action | Details from private protocol/profile |
| ... | ... | ... |
| HH:MM | [Forced shutdown] | lights-out from private protocol/profile |
```

### Weekly delta

```markdown
## YYYY-W## Delta (Draft)

> Only write changes relative to `data/protocol/standard_week.md`.

| Date | Protocol block | Change | Reason |
|------|----------------|--------|--------|
| YYYY-MM-DD | section/time block | exception | report / user input |
```

## Training detail

When a training day is included, the schedule row should only give a summary; the detailed section
should include:

1. HRV / sleep gate: thresholds come from `data/config/thresholds.yaml` — don't copy the numbers.
2. Weight table: weights come from the equipment tiers in the private `standard_week.md`; when
   unchanged, reference the last confirmed protocol.
3. Each training day's exercises, sets/reps, tempo, rest between sets, execution cues, and de-load
   conditions.

If the user requests a full timetable, still read the standing protocol first, then merge profile,
daily state, weekly objectives, and temporary exceptions; the full output is an escape hatch and
should not become the weekly default.
</content>
