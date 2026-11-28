"use client";

import { useEffect, useRef, useState } from "react";
import { Music2, Pause, Play } from "lucide-react";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import { Slider } from "@astryxdesign/core/Slider";

const VOLUME_KEY = "office-music-volume";

/** One local loop, opt-in on every visit. Stays mounted through fullscreen/department changes. */
export function OfficeMusic() {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [pending, setPending] = useState(false);
  const [volume, setVolume] = useState(25);
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(VOLUME_KEY);
      const value = saved === null ? 25 : Number(saved);
      if (Number.isFinite(value) && value >= 0 && value <= 100) setVolume(value);
    } catch { /* Storage may be unavailable; music still works. */ }
    const element = audio.current;
    return () => { element?.pause(); };
  }, []);

  useEffect(() => { if (audio.current) audio.current.volume = volume / 100; }, [volume]);

  async function toggle() {
    const element = audio.current;
    if (!element || pending) return;
    setError("");
    if (!element.paused) { element.pause(); return; }
    setPending(true);
    try { await element.play(); }
    catch { setError("Music could not play. Try again."); }
    finally { setPending(false); }
  }

  return <div className="office-music" role="group" aria-label="Office background music">
    <audio ref={audio} src="/office-audio/carefree.mp3" loop preload="none"
      onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)}
      onError={() => { setPlaying(false); setPending(false); setError("Music unavailable. Retry or reload the page."); }} />
    <ToggleButton size="sm" label={playing ? "Pause music" : "Play music"}
      isPressed={playing} isDisabled={pending} onPressedChange={() => void toggle()}
      tooltip="Carefree · Kevin MacLeod · 96 BPM"
      icon={playing ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}>
      {pending ? "Loading music…" : "BGM"}
    </ToggleButton>
    <div className="office-music-volume"><Music2 size={14} aria-hidden="true" />
      <Slider label="Music volume" isLabelHidden min={0} max={100} step={1} value={volume} width={64} valueDisplay="none"
        onChange={(value: number) => {
          setVolume(value);
          try { localStorage.setItem(VOLUME_KEY, String(value)); } catch { /* Optional preference. */ }
        }} />
    </div>
    <small className="office-music-credit">
      <a href="https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1400037" target="_blank" rel="noreferrer">Carefree · Kevin MacLeod</a>
      {" · "}<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>
    </small>
    {error && <span className="office-music-error" role="status">{error}</span>}
  </div>;
}
