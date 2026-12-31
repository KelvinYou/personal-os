# Flows

## Sub-features

- h1 "Flows" with the generation time in the footer.
- `Workflow map` card (`web/components/flow-explorer.tsx` wraps `web/components/flow-map.tsx` from `web/lib/flow-map.ts`):
  one animated SVG per area (`web/lib/flow-map-layout.ts` lays it out) in diagram-kit style — trigger → workflow → make commands → data read/written, red tokens ride each row, hover dims the other rows;
  split into Life / Dev panels; workflows with no scripts sit in a yellow sticky.
- Click-to-trace: clicking a row, a `make` chip or a data chip opens `[data-testid=flow-trace]` under that area — only the node and its upstream/downstream (`web/lib/flow-impact.ts`), re-laid out, with a details panel beside it; clicking a node inside keeps tracing, same chip again or `收起` closes it.
- `没有 workflow 触发（N）` disclosure (closed by default): nodes no workflow reaches, grouped by `# flow:` group, then script directory, then kind; each is a button that opens its trace inside the block.
- `显示全图（N 节点，排查用）` toggle: the full `Pipeline graph` in rank columns (`web/components/flow-graph.tsx`); clicking a node there switches it to that node's trace.

## How to get to it (user POV)

Sidebar **Diagnostics → Flows** → `/flows`. Reads `web/public/flows.json` on every request.

## Driving it with drive.mjs

```bash
cd web && node ../.agents/skills/verify-web/scripts/drive.mjs --port 3041 \
  --route /flows --heading "Flows" --expect-text "Workflow map" --label flows
```

## Gotchas

- `flows.json` is a generated artifact. If a Makefile/script change should alter the graph, run
  `make flows` first; otherwise the page proves the old graph. `make doctor` warns on drift.
- Missing file renders a `flows.json 缺失` Critical badge instead of the graph; the h1 still
  appears, so also assert `Workflow map`.
- A trace of an imported `lib/` module is often a single node: the graph only sees Makefile calls
  and declared reads/writes, not Python imports.
