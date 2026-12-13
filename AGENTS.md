# Personal-OS — Agent Entry Point

> Always loaded by every harness. `CLAUDE.md` symlinks here; add nothing there. Detail lives in [`docs/INDEX.md`](docs/INDEX.md).

Personal self-management system: daily logs → logic-engine alerts → weekly synthesis → next-week scheduling.

## Always
- Write everything in English (exception: `data/travel/`). Output is CommonMark.
- Never hardcode thresholds: read `data/config/thresholds.yaml`.
- Targeted doc edits keep existing tables, sections and layout.
- Done means `make test` passes ([session discipline](docs/dev-sop.md#agent-session-discipline)).
- Told to behave differently? Append to `reports/corrections/pending.md`; never edit this file yourself ([queue](docs/agent-protocol.md#correction-queue)).

## Before a task, read
- Any path → [`docs/repo-layout.md`](docs/repo-layout.md); commands → [`docs/commands.md`](docs/commands.md)
- Logs, schema, scripts, `web/`, 3D, integrations → [Repository Conventions](docs/agent-protocol.md#repository-conventions)
- Artifacts, images, posts, outward text, decision questions → [Collaboration Notes](docs/agent-protocol.md#collaboration-notes)
- Agent audits and recurring mistakes → [agent-protocol.md](docs/agent-protocol.md#audit-the-agent-itself-after-a-session-ends)
