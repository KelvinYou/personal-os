import { readFile } from "node:fs/promises";
import { isMonitorGame } from "@/lib/game-script-monitor";
import { loadLegacyTftPositions, loadMonitor, loadTftReplay, monitorImage, watchMonitor } from "@/lib/game-script-monitor-server";
import { localWorkRequest, workHeaders } from "@/lib/office-work-http";
import { renderTftReplay } from "@/lib/tft-replay-html";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  if (!localWorkRequest(request)) return new Response(null, { status: 403, headers: workHeaders });
  const query = new URL(request.url).searchParams;
  const game = query.get("game");
  if (!isMonitorGame(game)) return new Response(null, { status: 404, headers: workHeaders });

  const shot = query.get("shot");
  if (shot !== null) {
    const file = await monitorImage(game, shot);
    const body = file ? await readFile(file).catch(() => null) : null;
    if (!body?.length) return new Response(null, { status: 404, headers: workHeaders });
    return new Response(new Uint8Array(body), { headers: { ...workHeaders, "Content-Type": "image/png" } });
  }

  const replay = query.get("replay");
  const positions = query.get("positions");
  if (positions !== null) {
    if (game !== "teamfight-tactics") return new Response(null, { status: 404, headers: workHeaders });
    return Response.json(await loadLegacyTftPositions(positions), { headers: workHeaders });
  }
  if (replay !== null) {
    const focus = query.get("focus");
    const events = game === "teamfight-tactics" ? await loadTftReplay(replay, focus) : null;
    if (!events) return new Response("没有找到这份对局记录。", { status: 404, headers: workHeaders });
    const encoder = new TextEncoder();
    const document = renderTftReplay(events, replay, focus, key => monitorImage(game, key), loadLegacyTftPositions);
    const content = new ReadableStream<Uint8Array>({
      async pull(controller) {
        const chunk = await document.next();
        if (chunk.done) controller.close();
        else controller.enqueue(encoder.encode(chunk.value));
      },
      async cancel() { await document.return(undefined); },
    });
    return new Response(content, { headers: { ...workHeaders, "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": `attachment; filename="tft-replay-${replay}.html"` } });
  }

  if (query.get("watch") !== "1") {
    return Response.json(await loadMonitor(game), { headers: workHeaders });
  }

  const encoder = new TextEncoder();
  let unwatch: (() => void) | undefined;
  let ended = false;
  let lastMessage = "";
  let onAbort: (() => void) | undefined;
  const cleanup = () => {
    ended = true;
    unwatch?.();
    if (onAbort) request.signal.removeEventListener("abort", onAbort);
  };
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const finish = () => {
        if (ended) return;
        cleanup();
        controller.close();
      };
      if (request.signal.aborted) { finish(); return; }
      onAbort = finish;
      request.signal.addEventListener("abort", finish, { once: true });
      try {
        unwatch = watchMonitor(game, snapshot => {
          const message = JSON.stringify(snapshot);
          if (ended || message === lastMessage) return;
          lastMessage = message;
          controller.enqueue(encoder.encode(`data: ${message}\n\n`));
        }, finish);
      } catch {
        finish();
      }
    },
    cancel() { cleanup(); },
  });
  return new Response(stream, { headers: { ...workHeaders, "Content-Type": "text/event-stream", "X-Accel-Buffering": "no" } });
}
