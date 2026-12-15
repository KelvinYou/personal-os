// Workflow map: animated SVG in the diagram-kit "classic" look, laid out from
// flows.json (lib/flow-map → lib/flow-map-layout). Tokens ride each row with
// SMIL, dashes march with CSS, hover dims the other rows. Clicking a row or a
// command/data chip reports its flows.json node id through `onFocus`; the
// caller (flow-explorer) shows the traced subgraph.
// Colours live in globals.css (`.flow-map`), mirroring scripts/diagram/tokens.json.
import type { KeyboardEvent, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import {
  Activity, Apple, Box, Brain, Building2, CalendarRange, Clapperboard, Clock, Code, Database,
  FileBarChart, FileCheck, FileText, FlaskConical, Folder, Gauge, GitCommit, GitMerge, Globe,
  GraduationCap, Hand, IdCard, Images, LayoutTemplate, Library, Lightbulb, MonitorCheck,
  Network, NotebookPen, Palette, Plane, Radio, Scale, Settings, ShieldCheck, Smartphone,
  SpellCheck, Star, Timer, TrendingUp, Type, User, Wallet, Watch, Workflow, Zap,
} from "lucide-react";
import type { FlowMap, Trigger, WorkflowRow } from "@/lib/flow-map";
import { COL, MAP_W, layoutRows, type Chip, type RowLayout } from "@/lib/flow-map-layout";

const AREA: Record<string, { title: string; hue: string; hint: string }> = {
  life: { title: "生活 · Life", hue: "orange", hint: "日记、计划、理财、内容" },
  dev: { title: "开发 · Dev", hue: "blue", hint: "agent、web、repo 维护" },
};

const TRIGGER: Record<Trigger, { text: string; Icon: LucideIcon }> = {
  manual: { text: "你说一句", Icon: Hand },
  schedule: { text: "定时跑", Icon: Clock },
  hook: { text: "自动钩子", Icon: Zap },
};

// Presentation only: one glyph per workflow so rows are recognisable at a glance.
const WORKFLOW_ICON: Record<string, LucideIcon> = {
  "daily-log": NotebookPen, "logic-engine": Brain, "weekly-review": FileBarChart,
  "coach-planner": CalendarRange, decisions: Scale, wealth: Wallet, "momentum-shadow": TrendingUp,
  "backtest-review": FlaskConical, travel: Plane, learning: GraduationCap, profile: IdCard,
  "knowledge-base": Library, "startup-ideas": Lightbulb, "content-lab": Clapperboard,
  "social-post": Images, "xhs-curate-post": Smartphone, "post-titles": Type,
  "post-copy-edit": SpellCheck, "post-grade": Star, "frontend-design": Palette,
  "agent-audit": Gauge, "delivery-ledger": Timer, "stop-gate": ShieldCheck, "office-signal": Radio,
  office: Building2, "verify-web": MonitorCheck, "world-builder": Box, "web-ui": LayoutTemplate,
  "repo-integration": GitMerge, "git-commit": GitCommit, "schema-contract": FileCheck,
  "design-doc": FileText, diagrams: Workflow, flows: Network, "coros-csv": Watch,
};

const DATA_ICON: [RegExp, LucideIcon][] = [
  [/fitness/, Activity], [/finance/, Wallet], [/travel/, Plane], [/notes/, NotebookPen],
  [/reports|evals/, FileBarChart], [/config/, Settings], [/web/, Globe], [/templates/, FileText],
  [/user_profile/, User], [/nutrition/, Apple], [/scripts|tests/, Code], [/repos|market/, Folder],
  [/data/, Database],
];
const dataIcon = (p: string) => DATA_ICON.find(([re]) => re.test(p))?.[1] ?? Folder;

function Arrowhead({ x, y }: { x: number; y: number }) {
  return <path d={`M${x - 11},${y - 7} L${x},${y} L${x - 11},${y + 7} Z`} className="fm-ink-fill" />;
}

type Focus = (id: string) => void;

function activate(fn: () => void) {
  return {
    onClick: (e: { stopPropagation: () => void }) => { e.stopPropagation(); fn(); },
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      e.stopPropagation();
      fn();
    },
  };
}

function ChipG({ chip, focusId, onFocus }: { chip: Chip; focusId?: string | null; onFocus?: Focus }) {
  const Icon = chip.tone === "read" || chip.tone === "write" ? dataIcon(chip.text) : null;
  const id = chip.nodeId;
  const live = id && onFocus ? { role: "button", tabIndex: 0, "aria-label": `追踪 ${chip.text} 的上下游`, ...activate(() => onFocus(id)) } : {};
  return (
    <g className={`fm-chip fm-chip-${chip.tone}${id && onFocus ? " fm-chip-live" : ""}${id && id === focusId ? " fm-on" : ""}`} {...live}>
      {chip.full && <title>{chip.full}</title>}
      <rect x={chip.x} y={chip.y} width={chip.w} height={24} rx={7} />
      {Icon && <Icon x={chip.x + 7} y={chip.y + 5} size={14} strokeWidth={2.4} className="fm-chip-icon" />}
      <text x={chip.x + (Icon ? 26 : 9)} y={chip.y + 16}>{chip.text}</text>
    </g>
  );
}

function RowG({ l, index, focusId, onFocus }: { l: RowLayout; index: number; focusId?: string | null; onFocus?: Focus }) {
  const { row, cy } = l;
  const { Icon: TIcon, text: ttext } = TRIGGER[row.trigger];
  const WIcon = WORKFLOW_ICON[row.label] ?? Workflow;
  const nodeTop = cy - l.node.h / 2;
  const flowPath = `M${COL.trigger.cx + COL.trigger.r},${cy} H${COL.data.x - 6}`;
  const begin = `${(index * 0.35) % 2.8}s`;
  const hasData = l.dataChips.length > 0;

  return (
    <g
      className={`fm-row fm-trigger-${row.trigger}${focusId === row.id ? " fm-on" : ""}`}
      data-node-id={row.id}
      tabIndex={0}
      {...(onFocus ? { role: "button", "aria-pressed": focusId === row.id, ...activate(() => onFocus(row.id)) } : {})}
    >
      <title>{`${row.label} — ${row.summary || "workflow"}`}</title>
      <rect x={8} y={l.y - 9} width={MAP_W - 16} height={l.h + 18} rx={14} className="fm-row-hit" />

      {/* rails: marching dashes under the boxes, solid stubs with heads between them */}
      <path d={flowPath} className="fm-rail" />
      <Arrowhead x={COL.node.x - 4} y={cy} />
      <Arrowhead x={COL.cmd.x - 6} y={cy} />
      <Arrowhead x={COL.data.x - 8} y={cy} />
      <circle r={6} className="fm-token">
        <animateMotion dur="2.8s" begin={begin} repeatCount="indefinite" path={flowPath} keyPoints="0;1;1" keyTimes="0;0.8;1" calcMode="linear" />
      </circle>

      {/* 1 trigger */}
      <circle cx={COL.trigger.cx} cy={cy} r={COL.trigger.r} className="fm-trigger-disc" />
      <TIcon x={COL.trigger.cx - 11} y={cy - 11} size={22} strokeWidth={2.4} className="fm-ink" />
      <text x={COL.trigger.cx} y={cy + COL.trigger.r + 15} textAnchor="middle" className="fm-caption">{ttext}</text>

      {/* 2 workflow node */}
      <rect x={COL.node.x + 5} y={nodeTop + 5} width={COL.node.w} height={l.node.h} rx={14} className="fm-ink-fill" />
      <rect x={COL.node.x} y={nodeTop} width={COL.node.w} height={l.node.h} rx={14} className="fm-node" />
      <circle cx={COL.node.x + 30} cy={nodeTop + 30} r={19} className="fm-node-badge" />
      <WIcon x={COL.node.x + 19} y={nodeTop + 19} size={22} strokeWidth={2.3} className="fm-node-icon" />
      <text x={COL.node.x + 58} y={nodeTop + 30} className="fm-node-title">{row.label}</text>
      {l.node.sub.map((s, i) => (
        <text key={i} x={COL.node.x + 58} y={nodeTop + 48 + i * 16} className="fm-node-sub">{s}</text>
      ))}
      {row.skill && (
        <text x={COL.node.x + 58} y={nodeTop + 48 + l.node.sub.length * 16 + 4} className="fm-node-skill">skill · {row.skill}</text>
      )}

      {/* 3 commands */}
      <text x={COL.cmd.x} y={(l.cmdChips[0]?.y ?? cy - 12) - 7} className="fm-col-label">跑什么</text>
      {l.cmdChips.length ? l.cmdChips.map((c) => <ChipG key={c.text} chip={c} focusId={focusId} onFocus={onFocus} />) : (
        <ChipG chip={{ text: "hook 直接调脚本", x: COL.cmd.x, y: cy - 12, w: 120, tone: "more" }} />
      )}
      {l.scriptsY !== null && (
        <text x={COL.cmd.x} y={l.scriptsY} className="fm-muted">
          <title>{row.scripts.join("\n")}</title>
          ⚙ {row.scripts.length} 个脚本（悬停看）
        </text>
      )}

      {/* 4 data */}
      <text x={COL.data.x} y={(l.dataChips[0]?.y ?? cy - 3) - 7} className="fm-col-label">碰哪些数据</text>
      {hasData ? l.dataChips.map((c) => <ChipG key={c.tone + c.text} chip={c} focusId={focusId} onFocus={onFocus} />) : (
        <text x={COL.data.x} y={cy + 4} className="fm-muted">不碰登记的数据目录</text>
      )}
    </g>
  );
}

function AreaPanel({ area, rows, focusId, onFocus }: { area: string; rows: WorkflowRow[]; focusId?: string | null; onFocus?: Focus }) {
  const meta = AREA[area] ?? { title: area, hue: "purple", hint: "" };
  const { rows: laid, height } = layoutRows(rows);
  const ribbonW = 300;
  return (
    <svg
      viewBox={`0 0 ${MAP_W} ${height}`}
      className={`fm-svg fm-hue-${meta.hue}`}
      role="img"
      aria-labelledby={`fm-${area}-t fm-${area}-d`}
    >
      <title id={`fm-${area}-t`}>{`${meta.title} workflow map`}</title>
      <desc id={`fm-${area}-d`}>
        {rows.map((r) => `${r.label}: ${TRIGGER[r.trigger].text} → make ${r.commands.join(", ") || "scripts"} → ${[...r.writes, ...r.reads].join(", ") || "no data"}`).join("; ")}
      </desc>
      <rect x={4} y={22} width={MAP_W - 8} height={height - 26} rx={20} className="fm-panel" />
      <path d={`M0,4 H${ribbonW} L${ribbonW + 20},26 L${ribbonW},48 H0 Z`} className="fm-ribbon" />
      <text x={18} y={33} className="fm-ribbon-title">{meta.title}</text>
      <text x={150} y={32} className="fm-ribbon-hint">{meta.hint} · {rows.length}</text>
      {laid.map((l, i) => <RowG key={l.row.id} l={l} index={i} focusId={focusId} onFocus={onFocus} />)}
    </svg>
  );
}

function Legend() {
  const steps = ["谁触发", "哪个 workflow", "跑哪些 make 命令", "读 / 写哪些数据"];
  return (
    <div className="fm-legend" aria-label="怎么读">
      {steps.map((s, i) => (
        <span key={s} className="fm-legend-step"><b>{i + 1}</b>{s}{i < steps.length - 1 && <span className="fm-arrow" aria-hidden="true" />}</span>
      ))}
      <span className="fm-legend-key">
        <span className="fm-key fm-key-manual"><Hand size={12} />手动</span>
        <span className="fm-key fm-key-schedule"><Clock size={12} />定时</span>
        <span className="fm-key fm-key-hook"><Zap size={12} />钩子</span>
        <span className="fm-key fm-key-read">读</span>
        <span className="fm-key fm-key-write">写</span>
      </span>
    </div>
  );
}

export function FlowMapView({
  map,
  focusId,
  onFocus,
  afterArea,
  footer,
}: {
  map: FlowMap;
  focusId?: string | null;
  /** Called with the node id and the area whose panel was clicked. */
  onFocus?: (id: string, area: string) => void;
  /** Rendered right under an area's panel — where the traced subgraph opens. */
  afterArea?: (area: string) => ReactNode;
  /** Rendered last, inside the themed wrapper. */
  footer?: ReactNode;
}) {
  return (
    <div className="flow-map">
      <Legend />
      {map.areas.map(({ area, pipelines, skillOnly }) => (
        <section key={area} className="fm-area">
          <div className="fm-scroll">
            <AreaPanel area={area} rows={pipelines} focusId={focusId} onFocus={onFocus && ((id) => onFocus(id, area))} />
          </div>
          {afterArea?.(area)}
          {skillOnly.length > 0 && (
            <div className="fm-sticky">
              <div className="fm-sticky-title">只靠 skill，没有脚本（{skillOnly.length}）</div>
              <ul>
                {skillOnly.map((row) => {
                  const Icon = WORKFLOW_ICON[row.label] ?? Workflow;
                  return (
                    <li key={row.id} data-node-id={row.id}>
                      <Icon size={14} strokeWidth={2.4} aria-hidden="true" />
                      <b>{row.label}</b>
                      {row.trigger !== "manual" && <> · {TRIGGER[row.trigger].text}</>}
                      {row.summary && <span className="fm-sticky-sub"> — {row.summary}</span>}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </section>
      ))}
      {footer}
    </div>
  );
}
