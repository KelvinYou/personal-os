import { DashboardHeader, DashboardPage } from "@/components/shared/dashboard-page";
import { FlowExplorer } from "@/components/flow-explorer";
import { buildFlowMap } from "@/lib/flow-map";
import { SectionCard } from "@/components/shared/section-card";
import { Banner } from "@/components/ui/surface";
import { loadFlowGraph } from "@/lib/flows";

// Always re-read: flows.json is a `make flows` artifact, regenerated outside
// this app's knowledge.
export const dynamic = "force-dynamic";

export default async function Page() {
  const graph = await loadFlowGraph();

  if (!graph) {
    return (
      <DashboardPage className="space-y-8">
        <DashboardHeader title="Flows" />
        <Banner
          status="error"
          title="flows.json 缺失"
          collapsible={false}
          description={<>
            这个页面渲染 <code>scripts/flow_graph.py</code> 的输出，不自己抽取。
            在仓库根目录跑 <code>make flows</code> 生成 web/public/flows.json。
          </>}
        />
      </DashboardPage>
    );
  }

  const map = buildFlowMap(graph);
  return (
    <DashboardPage className="max-w-6xl space-y-8">
      <DashboardHeader title="Flows" description="查看工作流由什么触发、执行哪些命令，以及读写哪些数据。" />

      <SectionCard
        title="Workflow map"
        description="选择一条流程或一个节点，查看它的上下游。"
      >
        <FlowExplorer graph={graph} map={map} />
      </SectionCard>

      <footer className="border-t pt-6 text-[11px] leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">
        更新于 {new Date(graph.generated_at).toLocaleString("en-MY")}。本页读取 <code>web/public/flows.json</code>；改了 Makefile / 脚本读写路径 /
        提交(<code>{"# flow:"}</code>)标注后跑 <code>make flows</code> 重新生成。
        最左一列的 workflow 节点来自 <code>config/workflows.toml</code>（手工登记，
        <code>make workflows</code> 校验漂移）。
        submodule 之间的关系（repos/ai-stock-analysis 提供的数据）是
        <code>scripts/lib/flows/submodules.py</code> 里手工维护的小清单，不是自动推断的。
      </footer>
    </DashboardPage>
  );
}
