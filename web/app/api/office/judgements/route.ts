import { NextRequest, NextResponse } from "next/server";
import { loadJudgements } from "@/lib/office-judge-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;
const headers = { "Cache-Control": "private, no-store, max-age=0", "Vary": "Origin", "X-Content-Type-Options": "nosniff" };

export async function GET(request: NextRequest) {
  const host = request.headers.get("host") ?? "";
  const origin = request.headers.get("origin");
  // Local-only: scores quote session content.
  if (!/^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host) || (origin && origin !== `http://${host}` && origin !== `https://${host}`)) {
    return NextResponse.json({ error: { code: "local_only" } }, { status: 403, headers });
  }
  try { return NextResponse.json({ schema_version: 1, ...(await loadJudgements()) }, { headers }); }
  catch { return NextResponse.json({ error: { code: "judgements_unavailable" } }, { status: 503, headers }); }
}
