import { FlowExplorer } from "@/components/flow-explorer";
import { buildFlowMap } from "@/lib/flow-map";
import { SectionCard } from "@/components/shared/section-card";
import { Banner } from "@astryxdesign/core/Banner";
import { loadFlowGraph } from "@/lib/flows";

// Always re-read: flows.json is a `make flows` artifact, regenerated outside
// this app's knowledge.
export const dynamic = "force-dynamic";

export default async function Page() {
  const graph = await loadFlowGraph();

  if (!graph) {
    return (
      <main id="main-content" className="container max-w-2xl py-16">
        <Banner
          status="error"
          title="flows.json 缺失"
          collapsible={false}
          description={<>
            这个页面渲染 <code>scripts/flow_graph.py</code> 的输出，不自己抽取。
            在仓库根目录跑 <code>make flows</code> 生成 web/public/flows.json。
          </>}
        />
      </main>
    );
  }

  const map = buildFlowMap(graph);
  return (
    <main id="main-content" className="container max-w-6xl space-y-8 py-10 md:py-14">
      <header>
        <h1 className="text-xl font-semibold tracking-tight md:text-2xl">
          Flows
        </h1>
        <p className="mt-2 text-xs text-muted-foreground">
          generated {new Date(graph.generated_at).toLocaleString("en-MY")} ·{" "}
          {graph.nodes.length} nodes / {graph.edges.length} edges · 结构部分（Makefile 依赖 /
          脚本读写）全自动派生，分组来自脚本里的 <code>{"# flow: <group>"}</code> 标注 ·
          过期检测见 <code>make doctor</code>
        </p>
      </header>

      <SectionCard
        title="Workflow map"
        description={`每行一个 workflow，从左读到右：谁触发 → 哪个 workflow → 跑哪些 make 命令 → 读写哪些数据。点一行、一个 make 命令或一个数据格子，下面展开它的上下游（蓝框=上游，青框=下游，橙框=两者）；子图里可以继续点。最下面是没有 workflow 触发的节点，全图在最后的开关里。`}
      >
        <FlowExplorer graph={graph} map={map} />
      </SectionCard>

      <footer className="border-t pt-6 text-[11px] leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">
        本页只渲染 <code>web/public/flows.json</code>；改了 Makefile / 脚本读写路径 /
        提交(<code>{"# flow:"}</code>)标注后跑 <code>make flows</code> 重新生成。
        最左一列的 workflow 节点来自 <code>config/workflows.toml</code>（手工登记，
        <code>make workflows</code> 校验漂移）。
        submodule 之间的关系（repos/ai-stock-analysis 提供的数据）是
        <code>scripts/lib/flows/submodules.py</code> 里手工维护的小清单，不是自动推断的。
      </footer>
    </main>
  );
}
