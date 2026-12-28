import { localWorkRequest, workHeaders as headers } from "@/lib/office-work-http";
import { SocialLabError, submitReview } from "@/lib/social-lab-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const error = (code: string, status: number) => Response.json({ error: { code } }, { status, headers });
const STATUS: Record<string, number> = { invalid_payload: 400, unknown_post: 404, pages_changed: 409, already_published: 409, no_contact_sheet: 409 };

/** The owner's verdict on the pages they looked at. It is recorded in social-lab; nothing is published from here. */
export async function POST(request: Request) {
  if (!localWorkRequest(request, true)) return error("same_origin_required", 403);
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type") ?? "")) return error("json_required", 415);
  const text = await request.text();
  if (text.length > 16_384) return error("payload_too_large", 413);
  let payload: unknown;
  try { payload = JSON.parse(text); } catch { return error("invalid_payload", 400); }
  try { return Response.json(await submitReview(payload), { headers }); }
  catch (cause) {
    const code = cause instanceof SocialLabError ? cause.code : "social_lab_unavailable";
    return error(code, STATUS[code] ?? 503);
  }
}
