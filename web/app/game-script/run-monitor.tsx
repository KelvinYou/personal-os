"use client";

import { ChevronLeft, ChevronRight, Download, Maximize2, Pause, Play, Radio, ScreenShare, ScreenShareOff } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Select } from "@/components/shared/select";
import { SectionCard } from "@/components/shared/section-card";
import { Button, IconButton, ToggleButton } from "@/components/ui/action";
import { Lightbox } from "@/components/ui/lightbox";
import { tftReadLabels, tftRoundReference, type MonitorEvent, type MonitorGame, type MonitorSnapshot } from "@/lib/game-script-monitor";
import { formatTime } from "./format";
import { isShopFrame, ShopOverlay, ShopReadout } from "./tft-shop-observation";
import { hasTftEvidence, TftRecognition } from "./tft-recognition";
import { TftRoundTimeline, TftRoundView } from "./tft-round-view";
import styles from "./run-monitor.module.css";

const shortcuts = {
  "teamfight-tactics": [{ type: "shop", label: "最近商店" }, { type: "round", label: "最近回合" }],
  "tower-of-saviors": [{ type: "board", label: "最近棋盘" }],
} as const;

const orbs: Record<string, string> = { W: "水", F: "火", E: "木", L: "光", D: "暗", H: "心", "?": "未知" };

function Fields({ fields, fallback }: { fields: MonitorEvent["reads"]; fallback: string }) {
  if (!fields.length) return fallback ? <p className={styles.muted}>{fallback}</p> : null;
  return <dl className={styles.fields}>
    {fields.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
  </dl>;
}

function Board({ board }: { board: string }) {
  return <ol aria-label="识别到的五行六列符石" className={styles.board}>
    {[...board].map((orb, index) => <li key={index} data-orb={orb}>{orb === "?" ? "?" : orbs[orb]}</li>)}
  </ol>;
}

function DragPath({ route }: { route: NonNullable<MonitorEvent["route"]> }) {
  // Tower of Saviors Lab calibrates the full frame at 1080×2340 and the board at (0, 1240).
  const points = route.map(([row, column]) => [90 + column * 180, 1330 + row * 180]);
  const [firstX, firstY] = points[0];
  const [lastX, lastY] = points[points.length - 1];
  return <svg className={styles.pathOverlay} viewBox="0 0 1080 2340" aria-hidden="true">
    <polyline points={points.map(point => point.join(",")).join(" ")} />
    <circle cx={firstX} cy={firstY} r={24} className={styles.pathStart} />
    <circle cx={lastX} cy={lastY} r={24} className={styles.pathEnd} />
  </svg>;
}

function screenshotUrl(game: MonitorGame, shot: string) {
  return `/api/game-script?${new URLSearchParams({ game, shot })}`;
}

function Frame({ game, event, showRoute, showRoundReference, onInspect, shop }: {
  game: MonitorGame; event: MonitorEvent; showRoute: boolean; onInspect: () => void;
  showRoundReference: boolean;
  shop?: { showBoxes: boolean; current: number; onSelect: (index: number) => void; onImageReady: (eventId: string, src: string) => void };
}) {
  const [failed, setFailed] = useState(false);
  const [calibrated, setCalibrated] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [shopCalibrated, setShopCalibrated] = useState(false);
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null);
  const image = useRef<HTMLImageElement>(null);
  const src = event.shot ? screenshotUrl(game, event.shot) : null;
  const onShopReady = shop?.onImageReady;
  const updateImage = useCallback((element: HTMLImageElement) => {
    const { naturalHeight, naturalWidth } = element;
    if (naturalWidth === 0) { setFailed(true); return; }
    if (showRoundReference) setDimensions({ width: naturalWidth, height: naturalHeight });
    if (game === "tower-of-saviors") setCalibrated(naturalWidth * 2340 === naturalHeight * 1080);
    if (src && onShopReady && isShopFrame(naturalWidth, naturalHeight)) {
      setShopCalibrated(true);
      onShopReady(event.id, src);
    }
  }, [event.id, game, onShopReady, showRoundReference, src]);

  useEffect(() => {
    // A server-rendered screenshot can finish loading before React attaches onLoad.
    if (image.current?.complete) updateImage(image.current);
  }, [updateImage]);

  if (!src || failed) return <p className={styles.frameEmpty}>
    {failed ? "这张截图暂时不可用。" : "这笔事件没有保存截图。"}
  </p>;

  const alt = `${event.phase} ${event.frameLabel ?? "游戏截图"}`;
  const reference = showRoundReference && dimensions ? tftRoundReference(event, dimensions.width, dimensions.height) : [];
  return <div className={styles.still}>
    {/* Local runtime captures have no fixed output size across games/devices. */}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img ref={image} src={src} alt={alt} onError={() => setFailed(true)} onLoad={e => updateImage(e.currentTarget)} />
    {showRoute && calibrated && event.route && event.route.length > 0 && <DragPath route={event.route} />}
    {shop?.showBoxes && shopCalibrated && event.shopSlots &&
      <ShopOverlay slots={event.shopSlots} current={shop.current} onSelect={shop.onSelect} />}
    {reference.length > 0 && dimensions && <div className={styles.roundReference} role="group" aria-label="回合截图位置参考">
      {reference.map(({ key, rect: [x, y, width, height], value }) => <div key={key} data-area={key}
        data-missed={value === null} style={{ left: `${x / dimensions.width * 100}%`, top: `${y / dimensions.height * 100}%`,
          width: `${width / dimensions.width * 100}%`, height: `${height / dimensions.height * 100}%` }}>
        <span>{key === "gold" && event.tftRound?.remainingGold === null ? "操作前金币" : tftReadLabels[key]} {value ?? "无读数"}</span>
      </div>)}
    </div>}
    <IconButton label="放大原图" className={styles.expand} size="sm"
      icon={<Maximize2 size={16} aria-hidden="true" />} onClick={() => { onInspect(); setExpanded(true); }} />
    {expanded && <Lightbox isOpen onOpenChange={setExpanded} media={[{ src, alt, type: "image" }]}
      index={0} onIndexChange={() => {}} hasZoom />}
  </div>;
}

export function RunMonitor({ game, initial, openShop }: {
  game: MonitorGame; initial: MonitorSnapshot | null; openShop: boolean;
}) {
  const [snapshot, setSnapshot] = useState(initial);
  const [connection, setConnection] = useState<"waiting" | "watching" | "retrying">("waiting");
  const [pinned, setPinned] = useState<MonitorEvent | null>(() => openShop
    ? initial?.events.find(item => item.comparison === "shop" && item.shot) ?? null : null);
  const [shopFocus, setShopFocus] = useState<{ eventId: string; slot: number } | null>(null);
  const [readyShopImage, setReadyShopImage] = useState<{ eventId: string; src: string } | null>(null);
  const onShopImageReady = useCallback((eventId: string, src: string) => {
    setReadyShopImage(current => current?.eventId === eventId && current.src === src ? current : { eventId, src });
  }, []);
  const [showShopBoxes, setShowShopBoxes] = useState(true);
  const [showRoute, setShowRoute] = useState(false);
  const [media, setMedia] = useState<MediaStream | null>(null);
  const [mediaStatus, setMediaStatus] = useState("");
  const [sharing, setSharing] = useState(false);
  const currentMedia = useRef<MediaStream | null>(null);
  const mounted = useRef(false);
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const source = new EventSource(`/api/game-script?game=${game}&watch=1`);
    source.onmessage = message => {
      setSnapshot(JSON.parse(message.data) as MonitorSnapshot);
      setConnection("watching");
    };
    source.onerror = () => setConnection("retrying");
    return () => source.close();
  }, [game]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      currentMedia.current?.getTracks().forEach(track => track.stop());
      currentMedia.current = null;
    };
  }, []);

  useEffect(() => {
    if (video.current) video.current.srcObject = media;
  }, [media, pinned, snapshot?.events.length]);

  async function startSharing() {
    if (!navigator.mediaDevices?.getDisplayMedia) {
      setMediaStatus("请用支持共享应用窗口的桌面浏览器打开此页。");
      return;
    }
    setSharing(true);
    setMediaStatus("");
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      if (!mounted.current) { stream.getTracks().forEach(track => track.stop()); return; }
      currentMedia.current = stream;
      stream.getVideoTracks()[0]?.addEventListener("ended", stopSharing, { once: true });
      setMedia(stream);
      setPinned(null);
    } catch (error) {
      if (mounted.current) setMediaStatus(error instanceof DOMException && error.name === "NotAllowedError"
        ? "窗口共享未开启。请重新选择手机镜像窗口。"
        : "无法共享窗口。确认浏览器已获系统的屏幕录制权限。");
    } finally {
      if (mounted.current) setSharing(false);
    }
  }

  function stopSharing() {
    currentMedia.current?.getTracks().forEach(track => track.stop());
    currentMedia.current = null;
    if (mounted.current) setMedia(null);
  }

  const events = snapshot?.events ?? [];
  const event = pinned ? events.find(item => item.id === pinned.id) ?? pinned : events[0];
  const index = event ? events.findIndex(item => item.id === event.id) : -1;
  const live = Boolean(media && !pinned);
  const slots = event?.shopSlots?.length ? event.shopSlots : null;
  const currentSlot = event && shopFocus?.eventId === event.id ? shopFocus.slot : 0;
  const cropSource = !live && event?.shot && readyShopImage?.eventId === event.id &&
    readyShopImage.src === screenshotUrl(game, event.shot) ? readyShopImage.src : undefined;
  const selectSlot = (slot: number) => { if (event) setShopFocus({ eventId: event.id, slot }); };
  const replay = pinned && index < 0 ? [pinned, ...events] : events;
  const rounds = game === "teamfight-tactics" ? replay.filter(item => item.tftRound) : [];
  const recognition = game === "teamfight-tactics" ? (pinned
    ? replay.filter(item => item.id === event?.id || (item.match && item.match === event?.match &&
      item.phase === event.phase && Date.parse(item.at) <= Date.parse(event.at)))
    : snapshot?.lastTftEvidence ? [...events, snapshot.lastTftEvidence] : events).filter(hasTftEvidence) : [];
  const showRecognition = !pinned || !slots;
  const showGamePanel = live || (!event?.tftEvidence && (!slots || pinned));
  const roundReference = Boolean(pinned && event?.tftRound && event.shot && !recognition.some(item => item.shot));
  const replayUrl = game === "teamfight-tactics" && event?.match
    ? `/api/game-script?${new URLSearchParams({ game, replay: event.match, focus: event.id })}` : null;
  const lastRoundFrame = !pinned && !slots && !event?.shot && event?.match
    ? rounds.find(item => item.match === event.match && item.shot) : undefined;
  const frameEvent = lastRoundFrame ?? event;
  const comparisons = shortcuts[game].flatMap(({ type, label }) => {
    const target = events.find(item => item.comparison === type && item.shot);
    return target ? [{ label, target }] : [];
  });
  const status = connection === "retrying" ? "正在重连记录" : connection === "waiting" ? "正在连接记录"
    : !pinned ? "跟随最新记录" : index > 0 ? `回放中 · 后续 ${index} 笔` : "回放中";

  return <SectionCard title="运行监看" headingLevel={3} icon={Radio} className={styles.monitor} flush
    action={<span role="status" className={styles.connection}>{status}</span>}>
    <div className={styles.toolbar}>
      <div className={styles.toolbarGroup} aria-label="回放控制">
        <IconButton size="sm" label="上一笔" icon={<ChevronLeft size={16} aria-hidden="true" />}
          isDisabled={index < 0 || index + 1 >= events.length} onClick={() => setPinned(events[index + 1])} />
        <IconButton size="sm" label="下一笔" icon={<ChevronRight size={16} aria-hidden="true" />}
          isDisabled={!pinned || index <= 0} onClick={() => setPinned(events[index - 1])} />
        <Button size="sm" label={pinned ? "跟随最新" : "暂停跟随"} isDisabled={!event}
          icon={pinned ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
          onClick={() => setPinned(pinned ? null : event ?? null)} />
      </div>
      <div className={styles.toolbarGroup}>
        {replayUrl && <a className="ui-button" data-variant="secondary" data-size="sm" href={replayUrl} download>
          <Download size={14} aria-hidden="true" />下载证据复盘
        </a>}
        <Button size="sm" label={media ? "结束窗口共享" : "共享手机镜像窗口"} isDisabled={sharing}
          icon={media ? <ScreenShareOff size={16} aria-hidden="true" /> : <ScreenShare size={16} aria-hidden="true" />}
          onClick={media ? stopSharing : startSharing} />
      </div>
    </div>
    {mediaStatus && <p role="status" className={styles.message}>{mediaStatus}</p>}
    {event && <div className={styles.eventHeader}>
      <div className={styles.recordTitle}>
        <strong>{event.phase} <span>{event.label}</span></strong>
        <time dateTime={event.at}>{formatTime(event.at)} MYT</time>
      </div>
      <div className={styles.replayTools}>
        {comparisons.map(({ label, target }) => <Button key={label} size="sm" variant="ghost"
          aria-pressed={pinned?.id === target.id} onClick={() => setPinned(target)}>{label}</Button>)}
        <Select aria-label="选择回放记录" className={styles.replaySelect} value={event.id}
          options={replay.map(item => ({
            value: item.id, label: `${item.phase} · ${item.label}`,
            description: item.shot ? `${formatTime(item.at)} · 有截图` : formatTime(item.at),
          }))}
          onValueChange={id => setPinned(replay.find(item => item.id === id) ?? null)} />
      </div>
    </div>}
    {game === "teamfight-tactics" && showRecognition && !roundReference &&
      <TftRecognition records={recognition} latest={event} imageUrl={shot => screenshotUrl(game, shot)} />}
    {showGamePanel ? <div className={styles.compare} data-game={game} data-shop={Boolean(slots)} data-round={Boolean(event?.tftRound)}>
      <section className={styles.panel} aria-label="手机画面">
        <div className={styles.frameHeader}>
          <h4>{live ? "手机实况（共享窗口）" : lastRoundFrame
            ? `最近回合截图 · ${lastRoundFrame.phase}` : event?.frameLabel ?? "游戏原画"}</h4>
          {slots && event?.shot && !live &&
            <ToggleButton size="sm" label="显示识别框" isPressed={showShopBoxes} onPressedChange={setShowShopBoxes} />}
          {game === "tower-of-saviors" && Boolean(event?.route?.length) && event?.shot && !live &&
            <ToggleButton size="sm" label="显示拖珠路线" isPressed={showRoute} onPressedChange={setShowRoute} />}
        </div>
        <div className={styles.frame} data-portrait={game === "tower-of-saviors"}>
          {live ? <video ref={video} autoPlay playsInline muted aria-label="共享的手机镜像窗口" />
            : frameEvent ? <Frame key={`${frameEvent.id}/${frameEvent.shot}`} game={game} event={frameEvent} showRoute={showRoute}
                showRoundReference={roundReference}
                onInspect={() => setPinned(frameEvent)}
                shop={slots ? { showBoxes: showShopBoxes, current: currentSlot, onSelect: selectSlot,
                  onImageReady: onShopImageReady } : undefined} />
              : <p className={styles.frameEmpty}>等待脚本保存第一笔截图。</p>}
        </div>
        {roundReference && <p className={styles.muted}>位置参考 · 标签来自回合日志，画面拍于回合末。</p>}
        {live && <p className={styles.muted}>战况随脚本记录更新。暂停或回看时显示对应截图。</p>}
        {!live && lastRoundFrame && <p className={styles.muted}>当前事件没有保存截图。</p>}
        {!media && !event && <p className={styles.muted}>可共享电脑上已打开的手机镜像窗口。</p>}
        {event && <TftRoundTimeline rounds={rounds} selected={event} onSelect={setPinned}
          imageUrl={shot => screenshotUrl(game, shot)} />}
      </section>
      <section className={styles.panel} aria-label="脚本记录">
        <h4>{slots ? "脚本识别结果" : event?.tftRound ? "回合战况" : "脚本读到的内容"}</h4>
        {event?.board && <Board board={event.board} />}
        {event?.tftRound ? <TftRoundView key={event.id} round={event.tftRound} actions={event.actions} shot={event.shot} /> : event ? <>
          {slots ? <ShopReadout slots={slots} current={currentSlot} onSelect={selectSlot} src={cropSource} />
            : <Fields fields={event.reads} fallback={event.board ? "" : "这笔事件没有记录额外识别数据。"} />}
          {event.actions.length > 0 && <>
            <h4>脚本动作与结果</h4>
            <Fields fields={event.actions} fallback="" />
          </>}
        </> : <p className={styles.muted}>运行对应的 Game Script Lab 脚本后，识别和动作会显示在这里。</p>}
      </section>
    </div> : event && <div className={styles.panel}><TftRoundTimeline rounds={rounds} selected={event} onSelect={setPinned}
      imageUrl={shot => screenshotUrl(game, shot)} /></div>}
  </SectionCard>;
}
