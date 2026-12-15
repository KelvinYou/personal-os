# Explainer Diagram and Live Diagram Guide

Use this guide when choosing the bundled explainer kit. Other diagram formats and visual styles may suit other tasks.

- [Status: OK]
- Updated: 2026-12-06
- Scope: every process, architecture or flow diagram, still or animated (GIF/MP4), in posts, slides, docs and READMEs.
- Single source of truth: **style values live in [`scripts/diagram/tokens.json`](../scripts/diagram/tokens.json)** (colours, sizes, fonts, timing); **drawing code lives in [`scripts/diagram/kit.js`](../scripts/diagram/kit.js)** (icons, panels, arrows, badges, animation). To change the look, edit those two files and re-render; do not restyle individual diagrams by hand. This guide holds the rules and the workflow only, so it does not duplicate any number.
- Shares the [artifact design guide](artifact-design-guide.md). For diagrams this guide overrides the matte-3D artwork rule in the private artifact style (owner decision 2026-12-03: flat 2D diagrams). The default look is the colourful flat "classic" look (owner decision 2026-12-04: the minimalist `paper`/`ink` themes were tried and rejected as ugly; they stay in `tokens.json` as opt-in only, never the default). Do not imitate third-party diagram brands.

## Bundled kit workflow

0. Pick a component from [diagram components](diagram-components.md) by content shape (flow, snake, funnel, loop, swimlane, rail, compare, hub, grid), copy it, and edit. Otherwise pick a starting spec: landscape → `examples/dtcpay-wallet-delivery.spec.json` (animated) or the `-overview` spec; **portrait post (1200×1600) → [`examples/post-portrait.spec.json`](../scripts/diagram/examples/post-portrait.spec.json)**, a generic three-stage template. Worked examples of the meaning rules: `examples/state-machine.spec.json` (no badges, entry/end markers, three edge kinds), `examples/cache-eviction.spec.json` (swimlane with async and failure edges, gutter routing) and `examples/layered-request.spec.json` (badges on the request only, `depends` edges for a shared contract).
1. Write a spec: copy [`scripts/diagram/examples/dtcpay-wallet-delivery.spec.json`](../scripts/diagram/examples/dtcpay-wallet-delivery.spec.json) next to the artifact (post folder, asset folder) and edit the content.
2. Render: `node scripts/diagram/render.mjs <spec.json> [outDir]` (add `--still` to skip video). Needs system Chrome and ffmpeg.
3. Read the lint lines the render prints (`[Status: Critical]` = must fix, `[Status: Warning]` = advisory), or run `make diagram-lint SPEC=<spec.json>`. Then inspect the PNG at full size and the GIF/MP4; fix the spec, re-render. Never edit the generated `.html/.png/.gif/.mp4` by hand.
4. Keep the spec + outputs together. The generated `<name>.html` is a standalone editable SVG page; `#play` in its URL previews the loop.

Outputs: `<name>.png` (2×), `<name>.html`, and when the spec has numbered steps `<name>.mp4` (H.264) + `<name>.gif`.

Animated SVG for the blog: `node scripts/diagram/bake-svg.mjs <name>.html <out>.svg --id=<unique>` samples the timeline into CSS keyframes (no JS). Its light/dark rules are scoped to that figure's own class, and coloured edge kinds carry an inline `!important` stroke, so two figures inlined on one page cannot repaint each other (figures baked before 2026-12-06 still ship unscoped rules; re-bake them when you touch them). Text stays selectable and the file carries light/dark rules keyed to a `.dark` ancestor, so it must be **inlined** (an `<img>` animates but cannot select text or follow the theme toggle). The blog inlines any `![alt](/x.svg "caption")` automatically.

Lost spec: `python3 scripts/diagram/extract-svg.py <baked.svg> <out.spec.json> [--alt=… --desc=…]` recovers a free-form spec (panels, nodes, explicit edge paths, labels, badges) from a baked SVG that re-renders the same picture. It cannot recover edge kinds, lanes/grid shorthand or stickies, so review kinds and icons before re-baking. The blog's recovered specs live in the portfolio repo under `artwork/<slug>/`.

## Spec reference

| Key | Purpose |
|---|---|
| `title {text, pill}` | Heavy one-line title; `pill` is the highlighted keyword in the rotated pill |
| `subtitle`, `brand`, `footer` | Takeaway sentence, small top-right tag, verification line (`footer` is upper-cased) |
| `panels[]` | `{title, hue, x, y, w, h}`; `style:"heading"` for a plain heading instead of a ribbon; optional `chain {items:[{text,w}], links:[], gap}` (chips joined by dashed arrows) and `note` |
| `nodes[]` | `{id, icon, x, y, label, sub, step, phase, labelDy}`; `side:"right"` (+ `textDx`, `labelSize`, `subSize`) makes a checklist row with the text beside the icon; `sub` is a string or an array of lines and accepts `` `code` `` and `**bold**`; `step` draws a red badge on the icon |
| `edges[]` | `{id, from, to, kind, step, phase, label, labelAt, hue, token}`; routing is automatic (straight, vertical or curved); `path` overrides it, `labelAt: [x, y, anchor]` places the label. A node with several outgoing edges gets a fork dot |
| `edges[].kind` | What the line means: `main` (solid, default), `async` (dashed: event, queue, waiting on someone), `return` (dotted: response, sent back), `failure` (red dashed: error path), `depends` (grey dotted: uses or is configured by, not a step). Styles live in `tokens.json` `edge.kinds`. Lanes `flows[]` and grid `edges[]` take `kind` too |
| `legend` | Drawn automatically under the content whenever line style carries meaning (more than one kind, or any non-`main` kind); it grows the canvas instead of overlapping. `legend: {labels: {async: "Waits on someone"}}` renames entries in the reader's words, `{x, y}` places it, `false` hides it |
| `badges`, `nodes[].start`, `nodes[].terminal` | `"badges": false` drops every step badge (state machines, maps: no reading order). `start: true` (or `"top"`) draws an entry dot with a solid arrow into the node; `terminal: true` draws an end bullseye |
| `alt`, `desc` | Accessible name and description, written as `<title>`/`<desc>` with `role="img"`. Default: the title and subtitle; a `bare` spec has no visible title, so it needs `alt` (lint fails without one). Without `desc` the kit lists the nodes in step order |
| `lint` | `{allowIconReuse: ["database"]}` when several nodes really are the same kind of thing (four identical services, one ledger at two times); `{ignore: [rule], reason: "…"}` silences a rule, and is ignored without a `reason` |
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

- Flat only: thick near-black outlines, pastel panels with dashed borders, header ribbons, red numbered step badges, yellow stickies. No 3D, gradients, photos or glow.
- **Line style is meaning, not decoration.** Every edge is `main` (solid) unless it is something else: `async`, `return`, `failure` or `depends`. Never use dashes for looks; the legend explains whatever kinds appear.
- **One glyph, one meaning.** Within a diagram an icon names one kind of thing: two different steps never share an icon, and an icon must answer "what is this?" (see the table below). If no icon fits, add one to `kit.js` rather than borrowing a near miss.
- **Badges mean reading order.** Number only steps that happen in sequence. Parallel steps share a number and phase and render as `2a`, `2b` automatically; a dependency or reference node (a shared contract, a config) gets no badge. State machines and maps use `"badges": false` plus `start`/`terminal` markers.
- **Lines stay out of the way.** A line never crosses a panel it does not start or end in, never crosses another node or a label, and two arrowheads never land side by side (fan-in should merge into one arrowhead, a bus). Swimlane hops that skip a lane ride the outer gutter automatically.
- One dominant path, ≤5 panels, ≤12 words per sentence inside a panel; long detail goes in a sticky or the caption.
- Badge numbers follow reading order and equal the animation order. Parallel steps share a `phase`.
- Every box, arrow, name and version must come from a checked source; put the check date in `footer`. A simplified subset must say so.
- Third-party product names are plain text or generic icons, never copied logos.
- Text stays live SVG text in the HTML; PNG/GIF/MP4 are flattened exports. Say so when delivering.

## Icon meanings

Choose by what the node *is*. Aliases draw the same glyph and count as the same icon for the reuse check.

| Icon | Means |
|---|---|
| `user` | A person or role acting |
| `app` (`browser`) | A screen, page or UI |
| `phone` | A mobile client or device |
| `code` | Code: a hook, function, module or script |
| `api` | An HTTP endpoint or route |
| `server` | A deployed service or replica set (`rollout`) |
| `gear` | Processing or business logic: a use case, worker, engine |
| `database` | Persistent storage or a ledger |
| `registry` | An artifact store or repository layer |
| `package` | A package, bundle or facade (`nexus`) |
| `cache` | A cache read or fast path |
| `queue` | A queue, topic or buffer |
| `cloud` | A hosted platform or third-party cloud |
| `globe` | The internet, a network client, macro or global data |
| `doc` | A document, report, spec or contract |
| `table` | Tabular data, a sheet or report grid |
| `chart` | Metrics, analytics, a review of numbers |
| `mail` | A message, request or email waiting for a reply |
| `chat` | A conversation, debate or chat channel |
| `bell` | A notification or signal someone receives |
| `alert` | A warning, alert or incident |
| `decision` | A branch or judgement call |
| `check` | Approval, verification or success |
| `lock` | Security, permission, a closed or locked state |
| `wallet` | Money, balance or payment |
| `refresh` | Recompute, retry or rebuild |
| `trash` | Delete, evict or discard |
| `git` | Source control |
| `terminal` | CI, a shell or build runner (`jenkins`) |
| `rollout` | A rollout or set of instances |
| `nexus` | A package registry |
| `jenkins` | A CI server |

## Lint

`make diagram-lint` (every kit example and component) or `make diagram-lint SPEC=x.spec.json` runs `Diagram.lint` on the rendered geometry; every render also prints its findings. Errors fail the target; warnings are advisory. Thresholds live in `tokens.json` `lint`.

| Rule | Catches |
|---|---|
| `icon-reuse` | One glyph drawing two different nodes (`decision` is exempt: a diamond is the branch shape, not a thing; see `tokens.json` `lint.reusableIcons`) |
| `badge-duplicate` | The same step number in different phases |
| `edge-kind` | An unknown `kind` |
| `a11y-title` | No accessible name (bare specs need `alt`) |
| `edge-through-panel` | A line running through a panel neither end belongs to |
| `edge-through-node` | A line crossing another node's icon or text |
| `arrowheads-collide` | Two separate arrowheads landing side by side (a merge into one arrowhead is fine) |
| `edges-overlap` | Two lines sharing a stretch, so a reader cannot tell them apart |
| `label-far`, `label-ambiguous` | An edge label away from its line, or nearer another line |
| `label-collision`, `line-through-label` | A label overlapping text, an icon, another label, or crossed by a line |
| `node-overlaps-header`, `node-overlap` | Nodes covering the title/subtitle or each other |
| `off-canvas` | Anything drawn outside the canvas (usually a long title pill) |
| `empty-panel` (warning) | A panel whose content covers under 30% of its area |

Lint checks geometry and declared meaning; it cannot tell whether an icon fits its node or a label tells the truth. Look at the render.

## Live diagrams

- Swimlane routing is automatic: an elbow leaves toward its destination and arrives from the side it came from (ports 16 px off the node centre), so a node's in and out lines never share a vertical; same-column hops stay straight. Lane-title ribbons draw above connectors, so a line passes under a title instead of through its text.

- One `setT(t)` drives dashes, tokens, badges and icon pulses, so frames are deterministic and the loop is seamless (duration rounds to 0.5 s and the dash speed divides the dash period).
- Order of motion = phase order: token travels along its edge, the receiver pulses, the active badge scales up. Timing lives in `tokens.json` `anim`.
- For posts, deliver the PNG as the cover and the GIF/MP4 as the live version.

## Acceptance

- Thumbnail test: title, panels and direction of flow are clear at about 400 px wide.
- Full-size test: no label overflows its box, no icon overlaps text, no arrow ends inside an icon.
- `make diagram-lint SPEC=…` reports no errors; any remaining warning is a choice you can explain.
- Inspect the 2× PNG and at least one mid-animation frame; the first and last frames must loop without a jump.
- Run `python3 -m pytest tests/test_diagram_kit.py` after changing `tokens.json` or `kit.js`.
