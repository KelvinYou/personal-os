"use client";

import { useEffect, useState } from "react";
import type { BotStop } from "@/lib/bot-stop";

const PREFIX = "⚠️ Bot stopped · ";

/** Banner and tab-title mark while a bot is stopped; polls in hidden tabs too, so the title can change there. */
export function BotAlert() {
  const [stops, setStops] = useState<BotStop[]>([]);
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
      <span className="num">{new Date(stop.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
    </div>
  ));
}
