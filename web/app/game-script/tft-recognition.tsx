"use client";

import { Check, ScanLine, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/action";
import { tftEvidenceFor, tftReading as reading, tftReadLabels, tftSourceLabels, type MonitorEvent, type TftEvidence } from "@/lib/game-script-monitor";
import { formatTime } from "./format";
import styles from "./tft-recognition.module.css";

function EvidenceFrame({ evidence, src, event }: { evidence: TftEvidence; src?: string; event: MonitorEvent }) {
  const [active, setActive] = useState(0);
  const [imageState, setImageState] = useState<"loading" | "ready" | "invalid">("loading");
  const image = useRef<HTMLImageElement>(null);
  const { width, height, regions } = evidence;
  const selected = regions[active];
  const [x, y, w, h] = selected.rect;
  const ready = imageState === "ready";
  function checkImage(element: HTMLImageElement) {
    setImageState(element.naturalWidth === width && element.naturalHeight === height ? "ready" : "invalid");
  }
  useEffect(() => {
    if (image.current?.complete) {
      setImageState(image.current.naturalWidth === width && image.current.naturalHeight === height ? "ready" : "invalid");
    }
  }, [width, height]);
  return <div className={styles.layout}>
    <div className={styles.frame}>
      {src && imageState !== "invalid" ? <>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img ref={image} src={src} alt={`${event.phase} ${tftSourceLabels[evidence.source]}识别原帧`} width={width} height={height}
          onLoad={({ currentTarget }) => checkImage(currentTarget)}
          onError={() => setImageState("invalid")} />
        {ready && <div className={styles.overlay} role="group" aria-label="原帧识别区域">
          {regions.map((region, index) => {
            const [left, top, boxWidth, boxHeight] = region.rect;
            return <div key={region.key} className={styles.region} data-missed={region.value === null}
              data-active={index === active} data-top={top < 30}
              style={{ left: `${left / width * 100}%`, top: `${top / height * 100}%`,
                width: `${boxWidth / width * 100}%`, height: `${boxHeight / height * 100}%` }}>
              <button type="button" aria-pressed={index === active} onClick={() => setActive(index)}
                aria-label={`区域 ${index + 1} ${tftReadLabels[region.key]} ${reading(region)}`}>
                {index + 1}
              </button>
            </div>;
          })}
        </div>}
      </> : <p className={styles.frameMessage}>{imageState === "invalid"
        ? "原帧无法载入或尺寸与坐标不符。" : "识别结果已收到，原帧尚未就绪或已清理。"}</p>}
    </div>
    <div className={styles.results}>
      <ol aria-label="逐区域识别结果">
        {regions.map((region, index) => <li key={region.key}>
          <Button size="sm" variant="ghost" aria-pressed={index === active} onClick={() => setActive(index)}
            data-missed={region.value === null}>
            <span className={styles.index} aria-hidden="true">{index + 1}</span>
            <span>{tftReadLabels[region.key]}</span>
            <strong>{reading(region)}</strong>
            {region.value === null ? <X size={14} aria-hidden="true" /> : <Check size={14} aria-hidden="true" />}
          </Button>
        </li>)}
      </ol>
      {ready && src && <figure className={styles.crop}>
        <figcaption>{tftReadLabels[selected.key]} · 原帧局部</figcaption>
        <div role="img" aria-label={`${tftReadLabels[selected.key]}原帧局部`}
          style={{ aspectRatio: w / h, maxWidth: `min(100%, ${Math.max(5, Math.min(16, w / h * 6))}rem)`,
            backgroundImage: `url("${src}")`, backgroundSize: `${width / w * 100}% ${height / h * 100}%`,
            backgroundPosition: `${x === 0 ? 0 : x / (width - w) * 100}% ${y === 0 ? 0 : y / (height - h) * 100}%` }} />
      </figure>}
    </div>
  </div>;
}

export const hasTftEvidence = (event: MonitorEvent) => Boolean(event.tftEvidence || event.shopSlots?.length);

function RoundReadMap({ event }: { event: MonitorEvent }) {
  const round = event.tftRound;
  if (!round) return null;
  const fields = [
    { area: "stage", label: "阶段", value: event.phase.replace(/^阶段 /, "") },
    { area: "hp", label: "生命值", value: round.hp },
    { area: "level", label: "等级", value: round.level },
    { area: "gold", label: "金币", value: round.remainingGold ?? round.gold },
  ];
  return <>
    <p className={styles.unavailable}>本回合缺少识别原帧。示意图标出常见读取位置及回合日志里的值。</p>
    <dl className={styles.map} aria-label="回合读取位置示意">
      {fields.map(({ area, label, value }) => <div key={area} data-area={area} data-missed={value === null}>
        <dt>{label}</dt><dd>{value ?? "无读数"}</dd>
      </div>)}
    </dl>
  </>;
}

export function TftRecognition({ records, latest, imageUrl }: {
  records: MonitorEvent[]; latest: MonitorEvent | undefined; imageUrl: (shot: string) => string;
}) {
  const [source, setSource] = useState<TftEvidence["source"] | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const recordSource = (item: MonitorEvent) => item.tftEvidence?.source ?? "shop";
  const current = records.filter(item => item.id === latest?.id || item.match && item.match === latest?.match &&
    item.phase === latest.phase);
  const samples = current.length ? current : historyOpen || !latest?.tftRound ? records : [];
  const sources = [...new Set(samples.map(recordSource))];
  const selected = samples.find(item => source && recordSource(item) === source) ?? samples[0];
  const evidence = selected ? tftEvidenceFor(selected) : undefined;
  const previous = selected && latest && (selected.match !== latest.match || selected.phase !== latest.phase);
  return <section className={styles.panel} aria-labelledby="tft-recognition-title">
    <header className={styles.header}>
      <h4 id="tft-recognition-title"><ScanLine size={17} aria-hidden="true" />识别证据</h4>
      {selected && evidence && <p>{previous ? "历史采样 · " : ""}{selected.phase} · <time dateTime={evidence.observedAt}>
        {formatTime(evidence.observedAt)} MYT</time></p>}
    </header>
    {selected && evidence ? <>
      {sources.length > 1 && <div className={styles.sources} role="group" aria-label="识别来源">
        <Button size="sm" variant="ghost" aria-pressed={!source || !sources.includes(source)}
          onClick={() => setSource(null)}>最新采样</Button>
        {sources.map(item => <Button key={item} size="sm" variant="ghost" aria-pressed={source === item}
          onClick={() => setSource(item)}>{tftSourceLabels[item]}</Button>)}
      </div>}
      <p className={styles.count}>
        {evidence.regions.filter(region => region.value !== null).length} 项有读数
        <span>{evidence.regions.filter(region => region.value === null).length} 项未识别</span>
      </p>
      <EvidenceFrame key={`${selected.id}/${selected.shot}`} evidence={evidence}
        src={selected.shot ? imageUrl(selected.shot) : undefined} event={selected} />
    </> : latest?.tftRound ? <RoundReadMap event={latest} />
      : <p className={styles.unavailable}>正在等待脚本保存识别原帧。</p>}
    {!current.length && latest?.tftRound && records.length > 0 &&
      <Button className={styles.history} size="sm" variant="ghost" aria-pressed={historyOpen}
        onClick={() => setHistoryOpen(open => !open)}>{historyOpen ? "查看本回合示意" : "查看历史采样"}</Button>}
  </section>;
}
