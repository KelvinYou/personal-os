# Interactive Diagrams

For a page someone reads and clicks: a study page, a design walkthrough, a team explainer. Use a still from [diagram components](diagram-components.md) when the reader only needs to look, and Mermaid when the diagram lives in Markdown.

`scripts/diagram` is the diagram kit folder. Code: [`interactive/`](../scripts/diagram/interactive/).

## Pick the type

| What the reader must understand | Type | Start from |
|---|---|---|
| Who does what, in which stage, and where it fails | `lane-flow` | `interactive/examples/lane-flow.json` |
| Why the obvious answer is wrong | `choice` | `interactive/examples/choice.json` |
| How long something stays valid, open or exposed | `timebar` | `interactive/examples/timebar.json` |

A page usually needs one of each at most. Two `choice` parts on one page means one of them is a table.

## Build and check

```bash
node scripts/diagram/interactive/build.mjs <spec.json> <out.html>              # standalone page
node scripts/diagram/interactive/build.mjs <spec.json> <out.html> --fragment   # paste into an existing page
node scripts/diagram/interactive/check-page.mjs <page.html>... --langs=zh,en --shots=<dir>
```

1. Copy the example, change the content, build. The build stops with the reason when the spec is wrong.
2. Run `check-page.mjs`. It opens the page at 1360, 760 and 390 px, opens every closed block, and exits 1 on a Critical finding. It works on any HTML page, not only pages from this kit.
3. Open the screenshots and look at them. The check finds overflow and overlap; it cannot tell that a page is dull, crowded or wrong.
4. Click every option and every filter once.

Edit the spec and build again. Never edit the generated HTML. With several fragments on one page, keep one copy of the `<style>` and `<script>`, placed after the last fragment.

## Spec fields

Every text value is a string, or `["中文", "English"]`. A page with its own language button must set `<html lang>` and dispatch `langchange` on `document`.

| Type | Fields |
|---|---|
| `lane-flow` | `alt`; `lanes[] {id, title}`; `stages[] {title, rows}`; `kinds[] {id, label, why}` (filter buttons); `nodes[] {id, lane, row, label, detail[], tone, kinds[]}`; `edges[] {from, to, fail?, label?, kinds?}`; `legend {tone: text}` |
| `choice` | `title`, `question`; `cases[] {name, scene, me, foe, target, ok, options[]}`; `me`, `foe` and `target` are `{title, sub}`; `ok` is the index of the right option; `options[] {name, hint, steps[3], why}` |
| `timebar` | `alt`; `from`, `to`; `ticks[] {at, label}`; `mark {at, label}`; `rows[] {label, sub, bars[] {from, to, tone?, label?}}` |

Tones: `person`, `system`, `service`, `fail`, and `plain` (outline only). `row` counts from 0 across all stages. Positions and arrow paths are computed; there is no x or y to set. "No clear route" means moving one of the two nodes to another row.

## Rules

**True before pretty**

- Draw an arrow only when the second step waits for the first. Independent work goes on parallel tracks.
- Show where a failure returns to, not only the successful path.
- A method or process is role lanes with stage bands. A single row of boxes hides who acts and what comes back.

**One hard decision**

- Put one strong graphic where the reader has to decide. Everything else stays quieter.
- Each wrong option must be one a sensible person would pick, and must show what happens next, not just "wrong".
- Show a bug as the screen before and after, not as a table of bugs.

**Behaviour**

- Filters and details change on click, tap or keyboard only, never on hover.
- Put detail in a popover or a closed block, so the first screen stays short.

**Pictures**

- A generated picture explains a mechanism and contains no text; labels are HTML beside it.
- Its details must match the page: the same count, order and colours.
