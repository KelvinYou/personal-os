# Explainer Diagram and Live Diagram Guide

- [Status: OK]
- Updated: 2026-12-03
- Scope: every process, architecture or flow diagram, still or animated (GIF/MP4), in posts, slides, docs and READMEs.
- Single source of truth: **style values live in [`scripts/diagram/tokens.json`](../scripts/diagram/tokens.json)** (colours, sizes, fonts, timing); **drawing code lives in [`scripts/diagram/kit.js`](../scripts/diagram/kit.js)** (icons, panels, arrows, badges, animation). To change the look, edit those two files and re-render; do not restyle individual diagrams by hand. This guide holds the rules and the workflow only, so it does not duplicate any number.
- Shares the [artifact design guide](artifact-design-guide.md). For diagrams this guide overrides the matte-3D artwork rule in the private artifact style (owner decision 2026-12-03: flat 2D diagrams). The default look is the colourful flat "classic" look (owner decision 2026-12-04: the minimalist `paper`/`ink` themes were tried and rejected as ugly; they stay in `tokens.json` as opt-in only, never the default). Do not imitate third-party diagram brands.

## Workflow (always use this for diagrams)

0. Pick a component from [diagram components](diagram-components.md) by content shape (flow, snake, funnel, loop, swimlane, rail, compare, hub, grid), copy it, and edit. Otherwise pick a starting spec: landscape → `examples/dtcpay-wallet-delivery.spec.json` (animated) or the `-overview` spec; **portrait post (1200×1600) → [`examples/post-portrait.spec.json`](../scripts/diagram/examples/post-portrait.spec.json)**, a generic three-stage template.
1. Write a spec: copy [`scripts/diagram/examples/dtcpay-wallet-delivery.spec.json`](../scripts/diagram/examples/dtcpay-wallet-delivery.spec.json) next to the artifact (post folder, asset folder) and edit the content.
2. Render: `node scripts/diagram/render.mjs <spec.json> [outDir]` (add `--still` to skip video). Needs system Chrome and ffmpeg.
3. Inspect the PNG at full size and the GIF/MP4; fix the spec, re-render. Never edit the generated `.html/.png/.gif/.mp4` by hand.
4. Keep the spec + outputs together. The generated `<name>.html` is a standalone editable SVG page; `#play` in its URL previews the loop.

Outputs: `<name>.png` (2×), `<name>.html`, and when the spec has numbered steps `<name>.mp4` (H.264) + `<name>.gif`.

Animated SVG for the blog: `node scripts/diagram/bake-svg.mjs <name>.html <out>.svg --id=<unique>` samples the timeline into CSS keyframes (no JS). Text stays selectable and the file carries light/dark rules keyed to a `.dark` ancestor, so it must be **inlined** (an `<img>` animates but cannot select text or follow the theme toggle). The blog inlines any `![alt](/x.svg "caption")` automatically.

## Spec reference

| Key | Purpose |
|---|---|
| `title {text, pill}` | Heavy one-line title; `pill` is the highlighted keyword in the rotated pill |
| `subtitle`, `brand`, `footer` | Takeaway sentence, small top-right tag, verification line (`footer` is upper-cased) |
| `panels[]` | `{title, hue, x, y, w, h}`; `style:"heading"` for a plain heading instead of a ribbon; optional `chain {items:[{text,w}], links:[], gap}` (chips joined by dashed arrows) and `note` |
| `nodes[]` | `{id, icon, x, y, label, sub, step, phase, labelDy}`; `side:"right"` (+ `textDx`, `labelSize`, `subSize`) makes a checklist row with the text beside the icon; `sub` is a string or an array of lines and accepts `` `code` `` and `**bold**`; `step` draws a red badge on the icon |
| `edges[]` | `{id, from, to, step, phase, label, hue, token}`; routing is automatic (straight, vertical or curved); `path` overrides it. A node with several outgoing edges gets a fork dot |
| `stickies[]` | Yellow note: `{x, y, w, h, title, lines[]}`; with `titleSize: 26` and `rows:[[key, value]]` it becomes a table-style note |
| `lanes[]` + `events[]` + `flows[]` | Swimlane timeline for races and request sequences, replaces `panels`/`nodes`/`edges`. `lanes: [{id, title, hue}]` top to bottom; `events: [{id, lane, t, icon, label, sub}]` where `t` is the time column (0 to 3, same `t` animates together); `flows: [{from, to}]` between events (cross-lane arrows are routed through the gap). Stickies need no `y`. Example: `examples/lanes-race.spec.json` |
| `theme` | Named theme from `tokens.json` `themes`: `"dark"` (dark version of the default look); `"paper"` and `"ink"` are the owner's own minimal editorial look (serif title with accent half, hairline panel rules, bar notes, outline badges, one accent colour; light and dark). A theme can change colours, fonts, strokes, badge and icon palette, and the `look` switches (`title`, `panel`, `sticky`, `badge`) |
| `panels[].style` | `"pill"` puts the title in a pill centred on the top border (grid layouts); `"rail"` draws a left stage-label box with an optional `icon` and a dashed separator, for tall stage-by-stage flows. Default is the pentagon ribbon |
| `title.size`, `subtitleSize` | Optional smaller header for narrow canvases such as blog articles (1000 px wide: `title.size: 52`, `subtitleSize: 22`) |
| `nodes[].col/row`, `groups[]` | **Grid flow** for flowcharts with branches, merges and loops: place nodes by `{col,row}` (fractional rows allowed), `edges: [{from,to,label?,route?}]`, and `groups: [{title,hue,col0,col1,row0,row1}]` draws a lane panel around a block. Connectors are routed orthogonally, spread apart where they share a node side, and never overlap. `icon:"decision"` draws a diamond; `route` is one of `over`, `under`, `hv`, `vh`, `vhv`, `hvh`. Phase = longest-path layer, so parallel branches animate together and a back edge plays last. Set `grid.dy` to 350 when groups stack. Examples: `data/reference/assets/blog-flows-grid/` |
| `bare`, `depth`, `headroom` | Swimlane flags for figures embedded in an article. `bare`: no title, subtitle, footer, stickies or background (transparent, so it sits on the page in light and dark); `depth`: offset shadow under each lane; `headroom`: 24 px more room under the lane title so an arrowhead clears the ribbon |
| `crop` | Trim the SVG to the content bounds (used with `bare` on free-form and grid layouts; swimlane specs size themselves) |
| `canvas {w,h}` | Defaults to tokens (1600×1200); use 1200×1600 for a portrait post |

Hues: `green blue pink teal purple orange yellow` (meaning stays stable across diagrams: green = source/build, blue = backend/service, pink = frontend/package, teal = runtime, yellow = notes). Icons: see the [icon library](../scripts/diagram/examples/icons.spec.json) (render it to see them all); add a new icon by adding an entry to `ICONS` in `kit.js`, then to that spec.

## Rules

- Flat only: thick near-black outlines, pastel panels with dashed borders, header ribbons, dashed arrows, red numbered step badges, yellow stickies. No 3D, gradients, photos or glow.
- One dominant path, ≤5 panels, ≤12 words per sentence inside a panel; long detail goes in a sticky or the caption.
- Badge numbers follow reading order and equal the animation order. Parallel steps share a `phase`.
- Every box, arrow, name and version must come from a checked source; put the check date in `footer`. A simplified subset must say so.
- Third-party product names are plain text or generic icons, never copied logos.
- Text stays live SVG text in the HTML; PNG/GIF/MP4 are flattened exports. Say so when delivering.

## Live diagrams

- Swimlane routing is automatic: an elbow leaves toward its destination and arrives from the side it came from (ports 16 px off the node centre), so a node's in and out lines never share a vertical; same-column hops stay straight. Lane-title ribbons draw above connectors, so a line passes under a title instead of through its text.

- One `setT(t)` drives dashes, tokens, badges and icon pulses, so frames are deterministic and the loop is seamless (duration rounds to 0.5 s and the dash speed divides the dash period).
- Order of motion = phase order: token travels along its edge, the receiver pulses, the active badge scales up. Timing lives in `tokens.json` `anim`.
- For posts, deliver the PNG as the cover and the GIF/MP4 as the live version.

## Acceptance

- Thumbnail test: title, panels and direction of flow are clear at about 400 px wide.
- Full-size test: no label overflows its box, no icon overlaps text, no arrow ends inside an icon.
- Inspect the 2× PNG and at least one mid-animation frame; the first and last frames must loop without a jump.
- Run `python3 -m pytest tests/test_diagram_kit.py` after changing `tokens.json` or `kit.js`.
