export const monitorGames = ["teamfight-tactics", "tower-of-saviors"] as const;
export type MonitorGame = typeof monitorGames[number];

export function isMonitorGame(value: unknown): value is MonitorGame {
  return monitorGames.some(game => game === value);
}

export interface TftRound {
  hp: number | null;
  level: number | null;
  gold: number | null;
  remainingGold: number | null;
  units: { name: string | null; stars: number | null; items: number | null }[];
  bench: (string | null)[];
  benchUsed: number | null;
  positions?: TftPosition[];
}

export interface TftPosition {
  name: string | null;
  x: number;
  y: number;
}

export function tftBoardPoint({ x, y }: TftPosition) {
  // Plot in the Lab's normalized board viewport; the highest row faces the opponent.
  return { left: (x - 540) / 1310 * 100, top: (y - 330) / 565 * 100 };
}

export const tftReadLabels = {
  stage: "阶段", timer: "倒计时", gold: "金币", level: "等级", hp: "生命值",
  unit: "棋子名称", item1: "装备位 1", item2: "装备位 2", item3: "装备位 3",
  shop1: "卡位 1", shop2: "卡位 2", shop3: "卡位 3", shop4: "卡位 4", shop5: "卡位 5",
} as const;

export const tftSourceLabels = {
  stage: "阶段", hud: "倒计时与金币", health: "生命值", level: "等级", shop: "商店", unit: "棋子详情",
} as const;

export interface TftEvidence {
  source: keyof typeof tftSourceLabels;
  observedAt: string;
  width: number;
  height: number;
  regions: {
    key: keyof typeof tftReadLabels;
    rect: [x: number, y: number, width: number, height: number];
    value: number | string | null;
    detail?: "estimate";
  }[];
}

export interface MonitorEvent {
  id: string;
  at: string;
  label: string;
  phase: string;
  kind: "step" | "stop" | "result";
  shot: string | null;
  frameLabel?: string;
  comparison?: "shop" | "round" | "board";
  shopSlots?: (string | null)[];
  match?: string;
  tftRound?: TftRound;
  tftEvidence?: TftEvidence;
  board?: string;
  route?: [row: number, column: number][];
  reads: { label: string; value: string }[];
  actions: { label: string; value: string }[];
}

export interface MonitorSnapshot {
  events: MonitorEvent[];
  lastTftEvidence?: MonitorEvent;
}

export const tftShopFrame = { width: 2340, height: 1080 };

export function tftShopRect(index: number) {
  return { x: 800 + index * 308, y: 346, width: 215, height: 46 };
}

export function tftShopEvidence(slots: (string | null)[], observedAt: string): TftEvidence {
  const keys = ["shop1", "shop2", "shop3", "shop4", "shop5"] as const;
  return { source: "shop", observedAt, ...tftShopFrame, regions: slots.slice(0, keys.length).map((value, index) => {
    const { x, y, width, height } = tftShopRect(index);
    return { key: keys[index], rect: [x, y, width, height], value };
  }) };
}

export function tftEvidenceFor(event: MonitorEvent) {
  return event.tftEvidence ?? (event.shopSlots?.length ? tftShopEvidence(event.shopSlots, event.at) : undefined);
}

export function tftReading(region: TftEvidence["regions"][number]) {
  if (region.value === null) return "未识别";
  if (region.detail === "estimate") return `${region.value}（血环估算）`;
  return region.key === "timer" ? `${region.value} 秒` : String(region.value);
}

export function tftRoundReference(event: MonitorEvent, width: number, height: number): TftEvidence["regions"] {
  const round = event.tftRound;
  if (!round) return [];
  // Reference HUD areas on Lab's supported devices. HP uses the whole player list
  // because older round records do not preserve the row selected by the reader.
  const phone = width === 2340 && height === 1080;
  const tablet = width === 1920 && height === 1200;
  if (!phone && !tablet) return [];
  return [
    { key: "stage", rect: phone ? [850, 0, 175, 54] : [645, 0, 155, 48], value: event.phase.replace(/^阶段 /, "") },
    { key: "hp", rect: phone ? [2200, 120, 139, 655] : [1797, 106, 122, 649], value: round.hp },
    { key: "level", rect: phone ? [250, 992, 48, 44] : [155, 1122, 43, 39], value: round.level },
    { key: "gold", rect: phone ? [2204, 936, 98, 66] : [1801, 1072, 87, 58], value: round.remainingGold ?? round.gold },
  ];
}
