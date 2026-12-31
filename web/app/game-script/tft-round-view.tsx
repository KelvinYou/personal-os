import { Coins, Gem, Heart, ImageOff, Layers3, Star } from "lucide-react";
import { useEffect, useState } from "react";
import { tftBoardPoint, type MonitorEvent, type TftPosition, type TftRound } from "@/lib/game-script-monitor";
import { formatClock, formatTime } from "./format";
import styles from "./tft-round-view.module.css";

const value = (number: number | null) => number ?? "—";

function TftPositions({ shot, recorded }: { shot: string | null; recorded: TftPosition[] | undefined }) {
  const [points, setPoints] = useState<TftPosition[] | null>(null);
  const [active, setActive] = useState<number | null>(null);
  useEffect(() => {
    if (recorded?.length || !shot) return;
    const request = new AbortController();
    fetch(`/api/game-script?${new URLSearchParams({ game: "teamfight-tactics", positions: shot })}`, { signal: request.signal })
      .then(response => response.ok ? response.json() : [])
      .then(data => setPoints(data as TftPosition[]))
      .catch(() => { if (!request.signal.aborted) setPoints([]); });
    return () => request.abort();
  }, [recorded, shot]);
  const positions = recorded?.length ? recorded : points;
  return <div className={styles.zone}>
    <h5>棋子站位</h5>
    {positions?.length ? <>
      <div className={styles.formation} role="group" aria-label="棋盘站位">
        <span className={styles.front}>前排</span><span className={styles.back}>后排</span>
        {positions.map((point, index) => {
          const { left, top } = tftBoardPoint(point);
          return <button key={index} type="button" aria-pressed={active === index}
            aria-label={`站位 ${index + 1} ${point.name ?? "棋子未关联"}`}
            onClick={() => setActive(index)} style={{ left: `${left}%`, top: `${top}%` }}>{index + 1}</button>;
        })}
      </div>
      {recorded?.length ? <ol className={styles.positionNames} aria-label="站位对应棋子">
        {positions.map(({ name }, index) => <li key={index}>
          <button type="button" aria-pressed={active === index} onClick={() => setActive(index)}>
            {index + 1} {name ?? "未识别"}
          </button>
        </li>)}
      </ol> : <p className={styles.muted}>从回合截图检测到 {positions.length} 个血条位置，旧日志没有对应棋子名。</p>}
    </> : <p className={styles.muted}>{points === null && shot ? "正在读取回合截图的站位…" : "该回合没有可用站位。"}</p>}
  </div>;
}

export function TftRoundView({ round, actions, shot }: {
  round: TftRound; actions: MonitorEvent["actions"]; shot: string | null;
}) {
  const { hp, level, gold, remainingGold, units, bench, benchUsed } = round;
  const moves = actions.filter(({ label, value }) => label !== "剩余金币" &&
    !((label === "刷新" || label === "购买经验") && value === "0"));
  return <div className={styles.readout}>
    <dl className={styles.metrics}>
      <div className={styles.health}>
        <dt><Heart aria-hidden="true" />生命值</dt>
        <dd>{value(hp)}</dd>
        {hp !== null && <meter aria-label="生命值" min={0} max={Math.max(100, hp)} value={hp} />}
      </div>
      <div className={styles.gold}>
        <dt><Coins aria-hidden="true" />{remainingGold !== null ? "剩余金币" : "操作前金币"}</dt>
        <dd>{value(remainingGold ?? gold)}</dd>
        {gold !== null && remainingGold !== null && gold !== remainingGold &&
          <span className={styles.beforeGold}>操作前 {gold}</span>}
      </div>
      <div>
        <dt><Layers3 aria-hidden="true" />等级</dt>
        <dd>{value(level)}</dd>
      </div>
    </dl>
    <div className={styles.zone}>
      <h5>上场阵容 <span>{units.length > 0 ? `识别到 ${units.length} 名` : "暂无识别"}</span></h5>
      {units.length > 0 && <ul aria-label="上场阵容" className={styles.units}>
        {units.map(({ name, stars, items }, index) => <li key={index}>
          <strong>{name ?? "未识别"}</strong>
          {(stars !== null || items !== null) && <span className={styles.unitDetails}>
            {stars !== null && <span className={styles.stars} aria-label={`${stars} 星`} role="img">
              {Array.from({ length: stars }, (_, star) => <Star key={star} aria-hidden="true" />)}
            </span>}
            {items !== null && items > 0 && <span aria-label={`${items} 件装备`}><Gem aria-hidden="true" />{items}</span>}
          </span>}
        </li>)}
      </ul>}
    </div>
    <TftPositions key={shot} shot={shot} recorded={round.positions} />
    <div className={styles.zone}>
      <h5>备战席 <span>{benchUsed !== null ? `占用 ${benchUsed} 格` : bench.length > 0 ? `识别到 ${bench.length} 名` : "暂无识别"}</span></h5>
      {bench.length > 0 && <ul aria-label="备战席" className={styles.bench}>
        {bench.map((name, index) => <li key={index}>{name ?? "未识别"}</li>)}
      </ul>}
    </div>
    <div className={styles.zone}>
      <h5>脚本动作</h5>
      {moves.length > 0 ? <dl className={styles.moves}>
        {moves.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl> : <p className={styles.muted}>本回合没有其他操作记录。</p>}
    </div>
  </div>;
}

export function TftRoundTimeline({ rounds, selected, onSelect, imageUrl }: {
  rounds: MonitorEvent[]; selected: MonitorEvent; onSelect: (event: MonitorEvent) => void; imageUrl: (shot: string) => string;
}) {
  if (rounds.length === 0) return null;
  return <section className={styles.timeline} aria-labelledby="tft-round-timeline">
    <header><h4 id="tft-round-timeline">回合时间线</h4><span>最新在左</span></header>
    <ol>
      {rounds.map(event => <li key={event.id}>
        <button type="button" aria-pressed={selected.id === event.id}
          aria-label={`回放 ${event.phase}，${formatTime(event.at)}`} onClick={() => onSelect(event)}>
          <span className={styles.thumbnail}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {event.shot ? <img src={imageUrl(event.shot)} alt="" loading="lazy" /> : <ImageOff aria-hidden="true" />}
          </span>
          <strong>{event.phase}</strong>
          <span className={styles.roundMeta}>
            <time title={formatTime(event.at)} dateTime={event.at}>{formatClock(event.at)}</time>
            {event.tftRound?.hp != null && <span aria-label={`生命值 ${event.tftRound.hp}`}><Heart aria-hidden="true" />{event.tftRound.hp}</span>}
          </span>
        </button>
      </li>)}
    </ol>
  </section>;
}
