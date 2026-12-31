"use client";

import { Button } from "@/components/ui/action";
import { DashboardHeader } from "@/components/shared/dashboard-page";
import { HStack } from "@/components/ui/surface";
import { Spinner } from "@/components/ui/surface";
import { Text } from "@/components/ui/surface";
import { useEffect, useRef, useState } from "react";
import { Expand, ExternalLink } from "lucide-react";
import { DataState } from "@/components/shared/data-state";

export function HomePreview() {
  const frame = useRef<HTMLIFrameElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const [fullscreenError, setFullscreenError] = useState(false);

  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return;
      if (event.data?.type === "home-preview-ready") setState("ready");
      if (event.data?.type === "home-preview-error") setState("error");
    };
    window.addEventListener("message", receive);
    // A cached iframe may finish before React attaches the message listener.
    const checkReady = () => {
      const document = frame.current?.contentDocument;
      if (document?.getElementById("wyn-home-preview")?.dataset.ready === "true") setState("ready");
      else if (document?.querySelector('[role="alert"]')) setState("error");
    };
    const element = frame.current;
    element?.addEventListener("load", checkReady);
    checkReady();
    const timer = window.setTimeout(() => setState(current => current === "loading" ? "error" : current), 30000);
    return () => { window.removeEventListener("message", receive); element?.removeEventListener("load", checkReady); window.clearTimeout(timer); };
  }, [attempt]);

  async function fullscreen() {
    try { await frame.current?.requestFullscreen(); }
    catch { setFullscreenError(true); }
  }

  return <>
    <DashboardHeader className="home-design-bar" title="Home design"
      description={fullscreenError ? <span role="status">Full screen is unavailable here. Use Open viewer.</span> : "Apartment model. Verify dimensions on site before buying furniture."}
      actions={<HStack gap={2} wrap="wrap">
        <Button label="Full screen" variant="secondary" icon={<Expand size={16} aria-hidden="true" />} onClick={() => void fullscreen()} isDisabled={state !== "ready"} />
        <Button href="/home-design/viewer" target="_blank" rel="noopener noreferrer" label="Open viewer" variant="ghost" icon={<ExternalLink size={16} aria-hidden="true" />} />
      </HStack>} />
    <section aria-label="Interactive apartment preview" className="home-design-stage">
      {state === "error"
        ? <DataState state="error" title="Preview unavailable" className="home-design-error" description="The apartment model could not load, or this browser could not start WebGL. Try again, or open the viewer directly." action={<Button label="Try again" variant="primary" onClick={() => { setState("loading"); setAttempt(value => value + 1); }} />} />
        : <iframe ref={frame} key={attempt} title="Full apartment 3D preview" src="/home-design/viewer" allow="fullscreen" allowFullScreen onError={() => setState("error")} />}
      {state === "loading" && <HStack gap={2} align="center" className="home-design-loading" role="status"><Spinner size="sm" /><Text type="supporting">Loading your apartment…</Text></HStack>}
    </section>
  </>;
}
