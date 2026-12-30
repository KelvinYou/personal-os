# Diagram Components

Pick the component by the **shape of the content**, copy its spec from [`scripts/diagram/components/`](../scripts/diagram/components/) next to your artifact, edit text/icons, render (`make diagram SPEC=...` or `node scripts/diagram/render.mjs`). Style comes from the theme ([rules](diagram-visual-guide.md)); never restyle per diagram. Two posts in a row should not use the same component.

| Content shape | Component spec | Notes |
|---|---|---|
| Stages with a parallel first stage, then a sequence | `snake.spec.json` | Two rows; second row reads left to right under the first; article canvas 1000 px |
| Many inputs merge into one decision | `funnel.spec.json` | Fan-in bus; one output node |
| Retry, audit or feedback cycle | `loop.spec.json` | Explicit `path` for the return edge |
| Who does what over time, races, hand-offs | `swimlane.spec.json` | Use `lanes[]/events[]/flows[]`; layout is automatic |
| Strict top-to-bottom stages with labels | `rail.spec.json` | Label column left, one node per row |
| Before/after, wrong/right, two verdicts | `compare.spec.json` | Two panels, `side:"right"` rows |
| One shared thing used by many | `hub.spec.json` | Centre node, spokes with fork dot |
| Several small systems at once (dark sheet) | `ink-grid.spec.json` | 2×2 panels (dark sheet, opt-in `"theme":"ink"`); speech-bubble icons lose detail on dark, prefer other icons |
| Checklist, icon grid, side note | `masonry.spec.json` | Ribbon panels, stickies for notes |

For a page the reader clicks through, use an [interactive diagram](diagram-interactive.md) instead.

Rules of thumb: one accent colour carries the single point of the diagram; steps/phases on nodes turn it into a GIF (keep ≲400 KB for the blog); a one-line caption and alt text go in the post, not the image. `make diagram-check` renders every component; `make diagram-lint` checks their meaning and geometry.
