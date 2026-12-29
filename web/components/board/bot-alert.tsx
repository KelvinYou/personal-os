"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import type { BotStop } from "@/lib/bot-stop";

const PREFIX = "⚠️ Bot stopped · ";
const DISMISSED = "bot-alert-dismissed";

/** One id per stop, so the next stop of the same bot shows again. */
const stopId = (stop: BotStop) => `${stop.name}@${stop.at}`;

function readDismissed(): string[] {
  try { return JSON.parse(localStorage.getItem(DISMISSED) ?? "[]"); } catch { return []; }
}

function when(at: string) {
  const date = new Date(at);
  const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(at).setHours(0, 0, 0, 0)) / 86_400_000);
  const day = days === 0 ? "今天" : days === 1 ? "昨天" : `${date.getMonth() + 1}月${date.getDate()}日（${days} 天前）`;
  return `${day} ${date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
}

/** Banner and tab-title mark while a bot is stopped; polls in hidden tabs too, so the title can change there. */
export function BotAlert() {
  const [all, setStops] = useState<BotStop[]>([]);
  const [dismissed, setDismissed] = useState<string[]>([]);
  const stops = useMemo(() => all.filter(stop => !dismissed.includes(stopId(stop))), [all, dismissed]);
  useEffect(() => setDismissed(readDismissed()), []);
  const dismiss = (stop: BotStop) => {
    const next = [...readDismissed(), stopId(stop)].slice(-20);
    localStorage.setItem(DISMISSED, JSON.stringify(next));
    setDismissed(next);
  };
  useEffect(() => {
    let disposed = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    async function refresh() {
      try {
        const response = await fetch("/api/bots", { cache: "no-store", signal: AbortSignal.timeout(8000) });
        if (response.ok) { const data = await response.json(); if (!disposed) setStops(data.stops); }
      } catch { /* keep the last answer; the next poll retries */ }
      if (!disposed) timer = setTimeout(refresh, 10_000);
    }
    void refresh();
    return () => { disposed = true; clearTimeout(timer); };
  }, []);
  useEffect(() => {
    if (!stops.length) return;
    // Next writes the page title again after hydration, so re-apply the mark whenever <head> changes.
    const mark = () => { if (!document.title.startsWith(PREFIX)) document.title = PREFIX + document.title; };
    const observer = new MutationObserver(mark);
    observer.observe(document.head, { subtree: true, childList: true, characterData: true });
    mark();
    return () => { observer.disconnect(); document.title = document.title.replace(PREFIX, ""); };
  }, [stops]);
  return stops.map(stop => (
    <div className="board-notice" role="alert" key={stop.name}>
      <strong>{stop.name} 停了</strong>
      <span>{stop.reason}</span>
      <span className="num">{when(stop.at)}</span>
      <Button size="sm" onClick={() => dismiss(stop)}>知道了</Button>
    </div>
  ));
}
