# Feature / Bug-Fix SOP

Day-to-day dev loop: ticket intake to deploy. Splits into a simple path and a
complex path right after Design — complexity decides how much structure the
implementation phase needs, not whether design/test/review happen at all.

```mermaid
flowchart TD
    A["Ticket<br/>Jira / Meegle / GitHub Issue"] --> K{"Runtime bug?"}
    K -- "No" --> B["Design<br/>design-doc skill:<br/>plan / lite-spec / ADR"]
    K -- "Yes" --> R["Confirm original failure<br/>and acceptance source"]
    R --> RG{"Usable failure evidence?"}
    RG -- "Yes" --> B
    RG -- "No" --> Q["Collect missing evidence<br/>Draft PR if a candidate exists"]
    Q --> R
    B --> C{"Complexity?"}

    C -- "Simple" --> D1["Implement<br/>single pass, code + unit tests"]
    D1 --> D2["AI-automated Playwright test"]
    D2 --> D2A{"Pass?"}
    D2A -- "No" --> F{"Two failed candidate fixes<br/>or cause contradicted?"}
    D2A -- "Yes" --> D3["Review<br/>code-review skill / PR"]
    D3 --> D3A{"Approved?"}
    D3A -- "No" --> D1
    D3A -- "Yes" --> Z

    C -- "Complex" --> E1["Plan splits into subtasks<br/>written into the design doc"]

    subgraph LOOP["Per-subtask loop (TDD)"]
        E1 --> E2["Pick next subtask"]
        E2 --> E2T["Write/update this subtask's<br/>test first (red), tdd skill"]
        E2T --> E3["AI implements against<br/>the failing test"]
        E3 --> E4{"Diff matches this<br/>subtask's scope in the plan?"}
        E4 -- "No, drifted" --> E3
        E4 -- "Yes" --> E5["Fast unit/integration test<br/>for this subtask (green?)"]
        E5 --> E5A{"Pass?"}
        E5A -- "No" --> E3
        E5A -- "Yes" --> E6{"More subtasks<br/>left in the plan?"}
        E6 -- "Yes" --> E2
    end

    E6 -- "No" --> E7["Full-flow Playwright test<br/>across all integrated subtasks"]
    E7 --> E7A{"Pass?"}
    E7A -- "No" --> F
    E7A -- "Yes" --> E8["Review<br/>code-review skill / PR"]
    E8 --> E8A{"Approved?"}
    E8A -- "No, plan itself is wrong" --> B
    E8A -- "No, execution only" --> E2
    E8A -- "Yes" --> Z

    F -- "No, simple" --> D1
    F -- "No, complex" --> E2
    F -- "Yes" --> H["Reset diagnosis<br/>facts, rejected hypotheses,<br/>next discriminating experiment"]
    H --> R

    Z["Final acceptance<br/>on PR head + required review"] --> ZG{"Required evidence complete?"}
    ZG -- "No" --> Q
    ZG -- "Yes" --> M["Merge<br/>git-commit skill"]
    M --> ZZ["Deploy"]
    ZZ --> ZZZ["Monitor / verify in prod"]
    ZZZ -.->|"next ticket"| A

    classDef intake fill:#e8f0fe,stroke:#4285f4
    classDef simple fill:#fff8e1,stroke:#f9a825
    classDef complex fill:#f3e5f5,stroke:#8e24aa
    classDef gate fill:#fce4ec,stroke:#d81b60
    classDef ship fill:#e0f2f1,stroke:#00897b

    class A,B,R,Q,H intake
    class D1,D2,D3 simple
    class E1,E2,E2T,E3,E7 complex
    class K,RG,F,ZG,D2A,D3A,E4,E5,E5A,E6,E7A,E8,E8A gate
    class Z,M,ZZ,ZZZ ship
```

## Reading it

- **Complexity is decided once, right after Design** — not per-subtask. If the
  plan turns out to need splitting mid-flight, that's a sign Design
  under-scoped it; treat it as a plan revision (`E8A` "plan itself is wrong"
  loops back to **B**, not around the loop).
- **Simple path**: one implementation pass, one test gate, one review gate.
  This is the default — don't route a change through the subtask loop unless
  it actually needs it. For bugs, both paths first establish original-failure
  evidence. A claimed known cause does not waive that step.
- **Complex path — the per-subtask loop is TDD, not implement-then-check**:
  write/update that subtask's test first (`E2T`, `tdd` skill) so the AI
  iterates against a concrete red→green signal, not just "looks right."
  Check the diff against the plan (`E4`) before running the test, and only
  pull the next subtask once the current one is green. This catches scope
  drift per-subtask instead of discovering it after everything's implemented.
- **Two test gates, different speeds**: `E5` is a fast unit/integration test
  run per subtask — deliberately not Playwright, since E2E is too slow to run
  inside a tight per-subtask loop. `E7` is the one full Playwright E2E pass,
  run once after all subtasks are integrated — a subtask can pass alone and
  still break when combined with the others, so this gate exists even though
  each subtask already passed `E5`.
- **Review failure branches by cause** (`E8A`): "execution didn't match an
  otherwise-correct plan" loops back into the subtask loop; "the plan itself
  was wrong" goes all the way back to Design. Don't reflexively send every
  review rejection back to Design.

## Agent session discipline

How one agent session runs inside the loop above. Source: the
[AI coding workflow 2026](../reports/AI%20coding%20workflow%202026.md) research
report; each rule names its evidence level there.

- **Every task starts with a "Done when" line.** If you cannot write it, run a
  spec interview first ("interview me until you could write the spec") and save
  the result through the `design-doc` skill. The plan lives in a file, not in chat.
- **One task per session.** `/clear` between unrelated tasks. After two failed
  corrections on the same point, `/clear` and rewrite the prompt instead of
  correcting a third time.
- **Slice small.** Aim for diffs of tens of lines per commit: agent PRs of 1–10
  lines succeed far more often than 100+ line ones, and merge conflicts climb
  past ~25 changed lines. Keep refactors and behavior changes in separate commits.
- **"Done" is evidence, not a claim.** Report the command that ran and its
  output; for UI, the `verify-web` evidence folder. The Stop hook
  `scripts/verify_hook.py` enforces this for code: it runs the Python suite
  and/or web typecheck + Vitest for files changed this session, and blocks newly
  added `skip` / `only` / `xfail` markers. `PERSONAL_OS_VERIFY_HOOK=0` disables it
  for a session that must stop on a known-red tree; say so in the report.
- **Review against the spec, not for style.** Ask the reviewer (`code-review`
  skill or a fresh-context subagent) for gaps that affect correctness against
  the design doc; then read the full diff yourself before committing.
- **Parallel lane, not a fleet.** One writer per module. At most two or three
  background agents, each in its own git worktree with its own dev-server port
  (`TEST_PORT` for Playwright), only on work that is cheap to review: tests for
  existing code, dependency bumps, lint cleanup, research spikes. No autonomous
  loops on existing product code. Start worktrees with `claude -w` (or run
  `git worktree add` yourself): the Bash sandbox keeps `.git/worktrees` read-only.
- **Sandbox, not prompts.** Bash runs in the Claude Code sandbox (owner-local
  `.claude/settings.local.json`): network limited to an allowlist, writes limited
  to the workspace, secrets paths unreadable. When a command hits a sandbox
  restriction, report which one; widening the allowlist is the owner's decision.
  Run `make test` as a standalone command (no pipe, no `cd`): only then does its
  sandbox exclusion apply, which two Vitest office tests need for `/bin/ps`.
- **Learning mode for unfamiliar SDKs.** Ask the agent to explain before
  delegating code; delegation without understanding measurably lowers
  comprehension and debugging skill.
- **Harness, not reminders.** A mistake corrected twice becomes a check, hook or
  skill per [Learn from Corrected Outputs](agent-protocol.md#learn-from-corrected-outputs),
  not a louder instruction.

## UI reuse and acceptance

For UI work, compose from [Astryx](https://github.com/meta/astryx) components (`@astryxdesign/core/<Name>`) and its
theme tokens (`var(--color-*)`, `var(--radius-*)`); the docs live at https://astryx.atmeta.com
and `npx @astryxdesign/cli docs <component>`. An explicit brief and the host product's
language still take precedence.

Standalone HTML (a page outside the Next app) links the pinned Astryx stylesheets from
jsDelivr (`@astryxdesign/core@<ver>/dist/astryx.css` and
`@astryxdesign/theme-neutral@<ver>/dist/theme.css`) and sets
`<html data-astryx-theme="neutral">`; pages that must work offline inline those files.

Record three short lines in the task or PR: **page pattern**, **reused components/assets**,
and **new design decisions**. Reuse the existing implementation when it meets the
need; explain a material departure. This does not add an approval gate for ordinary
layout choices.

List relevant states before wiring data: complete, loading, empty, error, partial,
and disabled where applicable. For independently reviewable scenarios follow
[UI-first development](knowledge/ui-first-development.md). Missing data must not
silently become zero or a successful state.

At acceptance, check the real output. Record viewport/zoom, theme, keyboard results where
relevant, screenshot locations, and unverified gaps. For layout changes inspect
320px, 390px and desktop; use the production build for material-effect claims.
Keep visual acceptance separate from component reuse and data/behavior acceptance.
The reference page is a reproducible review surface, not automatic visual approval.

## UI routing: Figma-first or code-first

Route UI work by size, once, at Design:

| Change | Route |
| --- | --- |
| New page, new flow, or a redesign of a whole block | **Figma-first**: build the screen in Figma from the existing component library and tokens, get owner review, then implement |
| Small tweak (copy, spacing, one control, one state) | **Code-first**: implement directly under "UI reuse and acceptance" |

Figma-first rules:

- Compose screens only from components, icons and variables already in the Figma file.
  Do not hand-draw a control that the library or the code already has. A missing
  component is a new design decision to record, not a one-off drawing.
- Review happens on the Figma screen. Implementation starts only after the owner
  approves it; later changes go back to Figma first when they alter layout or components.
- Implement against the approved frame and, where mapped, its Code Connect component,
  not against a description of it. Treat a pixel diff against the frame as acceptance
  evidence, separate from the reuse and behavior checks above.
- Record the Figma frame link in the task or PR next to the three reuse lines.

Measure it: every commit that changes `web/app` or `web/components`, Figma-first or
code-first, ends with two trailers:

```text
UI-Rework: 2
UI-Route: figma
```

`UI-Rework` is how many times the owner's review sent the UI back for changes before
approval (`0` only if approved first time; never a default). `UI-Route` is `figma` or
`code`. Write them in the final commit, after review. A commit without a valid pair is
reported as missing, never counted as zero.

`make ui-rework [SINCE="30 days ago"]` prints mean rework per route and lists UI commits
without a record. It only warns; it does not gate commits or `make doctor`.

This route is a hypothesis that it reduces rework, not a measured result. After a month,
compare mean rework between the two routes; the `make eval-rollup` baseline is only a
secondary signal. If Figma-first does not show fewer rounds, narrow or drop it.

## Bug acceptance contract

Before editing, record the trigger, actual result, expected result, environment,
and acceptance source (issue, requirement, API contract, or confirmed existing
behavior). Resolve conflicting sources explicitly. Preserve UI and business
behavior outside the intended fix; list unrelated improvements separately.

For runtime bugs, use a failing test, original-flow recording, request/response
replay, or targeted execution trace. Static evidence alone can establish a
static defect; it cannot establish that a runtime symptom is resolved. Reuse
valid evidence when its inputs, versions, and environment have not changed.

Choose a regression test that reaches the original failure mechanism. When
automatable, run the same acceptance test before and after the fix: it must fail
because of the original defect and pass after the fix. Assert observable
behavior, including the relevant error, retry, cancellation, or race. A test
that only mirrors a helper's implementation does not establish acceptance.
Rerun the original full scenario after the focused test passes.

Mocks must derive expectations from an independent contract or confirmed
behavior, with provenance. Do not infer backend acceptance from frontend output.
If old and new clients share a helper, equality between them alone cannot prove
parity; retain an independent expected payload or behavior. Changing a test
expectation requires a stated contract correction, not merely matching the fix.
Never weaken assertions, skip required checks, or suppress failures to obtain green.

## When the original failure cannot be reproduced

Record attempted reproduction, observed results, and the missing input, access,
version, device, or timing evidence. Continue safe evidence collection: capture
a narrow trace, replay a sanitized real response, compare versions, or improve
the reproduction rate of an intermittent failure. Avoid collecting credentials
or unrelated personal data.

If evidence still cannot distinguish the cause, report the precise missing
artifact or access needed. Do not keep adding speculative patches. An existing
candidate may be submitted as a Draft PR with the original acceptance marked
unverified; it is not ready to merge. Resume diagnosis when new evidence arrives.

## When candidate fixes repeatedly fail

After two candidate fixes fail the original acceptance, or decisive evidence
contradicts the proposed cause earlier, pause further patching and return to
diagnosis (`F` → `H` → `R`). This is a workflow checkpoint, not a claim that two
attempts have statistical significance. Ordinary red/green implementation
iterations and setup failures are not separate failed candidate fixes.

Record known facts, rejected hypotheses and their evidence, remaining hypotheses,
and the next experiment that distinguishes them. Vary one relevant factor at a
time. Preserve user work and useful evidence; do not reset or discard changes.
Resume implementation once the experiment supports a cause and the acceptance
test reaches it. An incorrect acceptance contract returns to Design as well.

## Final evidence and PR readiness

On the final PR head, rerun the original scenario and affected regression checks.
Record the full SHA, commands or manual steps, results, and evidence locations.
For cross-repository integration record both versions; for native behavior record
the device/OS and build. Any subsequent relevant code, configuration, input, or
environment change invalidates affected results and requires a rerun. If using a
CI merge-result commit, record that SHA and its relation to the PR head/base.

Report mock, real-response replay, backend integration, and device verification
separately. Existing unrelated baseline failures remain visible with evidence;
subset success does not mean the whole application passed. Each unverified item
must state its effect on acceptance. Missing or failed required acceptance keeps
the PR Draft and blocks merge; unrelated checks follow the repository's existing
policy. Do not claim release or production recovery from local verification.

Money, permissions, duplicate transactions, and session-isolation changes require
an independent acceptance review against the source requirement. Another AI can
assist that review, but its agreement does not replace execution evidence.

Use this handoff shape:

| Item | Required evidence |
| --- | --- |
| Original problem | Trigger, actual/expected behavior, acceptance source |
| Cause | Supporting observation and discriminating experiment |
| Before / after | Same regression check plus original full scenario |
| Verification version | Final SHA, environment/build, counterpart versions |
| Remaining gaps | Unverified items, acceptance impact, Draft/ready status |
| Delivery | PR link and independently reviewed acceptance where required |

These are agent workflow instructions and review criteria. They do not install
CI checks or branch protection; repository automation must enforce any required
merge checks separately.

## Test conventions

Tests are written in TypeScript.

| Kind | File | Runs with | Notes |
|---|---|---|---|
| Python unit | `tests/*.py` | `make test` | |
| Web unit and contract | `web/tests/*.test.ts` | `make test` (`npm test` in `web/`) | Vitest. `@/` aliases and `.mjs` shared modules import normally; mock modules with `vi.mock` or `vi.doMock` plus a dynamic import; no browser or server |
| Web real-browser | `web/tests/browser/*.spec.ts` | `make test-browser` | `@playwright/test` with system Chrome. `web/playwright.config.ts` starts an isolated Next dev server (port `TEST_PORT`, default 3027); takes minutes, so it is separate from `make test` |

Waiting in browser tests: poll for the state you expect (`expect.poll`, `waitForFunction`, web-first assertions) rather than sleeping a fixed time. Software-rendered WebGL frames are slow and a fixed sleep makes movement assertions flaky. Run the relevant specs before and after changing 3D movement, cameras or characters (see [3D scene standard](design/3d-scene-standard.md) §5).
