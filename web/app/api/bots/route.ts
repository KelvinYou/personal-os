import { NextRequest, NextResponse } from "next/server";
import { loadBotStops } from "@/lib/bot-stop";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store, max-age=0", "Vary": "Origin", "X-Content-Type-Options": "nosniff" };

export async function GET(request: NextRequest) {
  const host = request.headers.get("host") ?? "";
  const origin = request.headers.get("origin");
  if (!/^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host) || (origin && origin !== `http://${host}` && origin !== `https://${host}`)) {
    return NextResponse.json({ error: { code: "local_only", message: "Bot status is available only from the local dashboard." } }, { status: 403, headers });
  }
  return NextResponse.json({ stops: await loadBotStops() }, { headers });
}
