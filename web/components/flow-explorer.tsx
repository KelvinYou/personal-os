"use client";

// /flows as one explorer: the workflow map is the overview; clicking a row or a
// command/data chip opens that node's traced upstream/downstream subgraph right
// under its area. Nodes no workflow reaches get their own group, and the full
// graph is behind a toggle for debugging. All views read the same flows.json.
import { useEffect, useRef, useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { FlowGraphView } from "@/components/flow-graph";
import { FlowMapView } from "@/components/flow-map";
import type { FlowMap } from "@/lib/flow-map";
import type { FlowGraph } from "@/lib/flows";

/** Where the traced subgraph opens: an area name, the unreached group, or the full graph. */
type Anchor = string;
const UNREACHED = "__unreached";
const FULL = "__full";

export function FlowExplorer({ graph, map }: { graph: FlowGraph; map: FlowMap }) {
  const [focus, setFocus] = useState<{ id: string; anchor: Anchor } | null>(null);
  const [showFull, setShowFull] = useState(false);
  const slot = useRef<HTMLDivElement>(null);
  const label = focus ? graph.nodes.find((n) => n.id === focus.id)?.label ?? focus.id : "";
  const unreachedCount = map.unreached.reduce((n, g) => n + g.nodes.length, 0);

  useEffect(() => {
    if (focus && focus.anchor !== FULL) slot.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [focus]);

  // Same id again closes it; clicks inside an open subgraph keep its anchor.
  const toggle = (anchor: Anchor) => (id: string) =>
    setFocus((f) => (f?.id === id && f.anchor === anchor ? null : { id, anchor }));
  const refocus = (id: string | null) => setFocus((f) => (id && f ? { id, anchor: f.anchor } : null));

  const trace = (anchor: Anchor) =>
    focus?.anchor === anchor ? (
      <div ref={slot} className="fm-trace" data-testid="flow-trace">
        <div className="fm-trace-head">
          <span>
            <b>{label}</b> 的上下游 · 点子图里的节点继续追，点空白处收起
          </span>
          <Button variant="ghost" size="sm" label="收起" onClick={() => setFocus(null)} />
        </div>
        <FlowGraphView graph={graph} focusId={focus.id} onFocus={refocus} height="h-[60vh]" />
      </div>
    ) : null;

  return (
    <div className="space-y-6">
      <FlowMapView
        map={map}
        focusId={focus?.id ?? null}
        onFocus={(id, area) => toggle(area)(id)}
        afterArea={(area) => trace(area)}
        footer={
          map.unreached.length > 0 && (
            <section className="fm-loose" aria-labelledby="fm-loose-t">
              <div id="fm-loose-t" className="fm-loose-title">
                没有 workflow 触发（{unreachedCount}）
              </div>
              <p className="fm-loose-hint">
                从任何 workflow 顺着边都走不到。被 import 的 lib 也在这里（graph 只看 Makefile 调用）；
                剩下的可能是没登记的 workflow，或已经不用的脚本。点一个看它连着什么。
              </p>
              {map.unreached.map((g) => (
                <div key={g.name} className="fm-loose-group">
                  <span className="fm-loose-name">
                    {g.name} · {g.nodes.length}
                  </span>
                  {g.nodes.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      className="fm-loose-node"
                      data-node-id={n.id}
                      aria-pressed={focus?.id === n.id}
                      onClick={() => toggle(UNREACHED)(n.id)}
                    >
                      {n.label}
                    </button>
                  ))}
                </div>
              ))}
              {trace(UNREACHED)}
            </section>
          )
        }
      />

      <div>
        <Button
          variant="secondary"
          size="sm"
          label={showFull ? "收起全图" : `显示全图（${graph.nodes.length} 节点，排查用）`}
          aria-expanded={showFull}
          onClick={() => setShowFull((v) => !v)}
        />
        {showFull && (
          <div className="mt-4">
            <FlowGraphView
              graph={graph}
              focusId={focus?.anchor === FULL ? focus.id : null}
              onFocus={(id) => setFocus(id ? { id, anchor: FULL } : null)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
