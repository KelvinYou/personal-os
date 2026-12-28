import { open } from "node:fs/promises";
import { localWorkRequest, workHeaders } from "@/lib/office-work-http";
import { mediaFile } from "@/lib/social-lab-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Post pages at full size are ~2 MB; the lists ask for a small WebP. */
async function shrink(image: Buffer, width: number): Promise<Buffer | null> {
  try {
    const { default: sharp } = await import("sharp");
    return await sharp(image).resize({ width, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
  } catch { return null; }   // sharp is optional in Next: fall back to the original
}

export async function GET(request: Request) {
  if (!localWorkRequest(request)) return new Response(null, { status: 403, headers: workHeaders });
  const query = new URL(request.url).searchParams;
  const file = await mediaFile(query.get("file") ?? "");
  if (!file) return new Response(null, { status: 404, headers: workHeaders });
  const handle = await open(file);
  try {
    const { size } = await handle.stat();
    if (file.endsWith(".mp4")) {   // browsers seek in a film with Range requests
      const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.get("range") ?? "");
      const start = range ? Number(range[1]) : 0, end = range?.[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
      if (start > end) return new Response(null, { status: 416, headers: { ...workHeaders, "Content-Range": `bytes */${size}` } });
      const body = Buffer.alloc(end - start + 1);
      await handle.read(body, 0, body.length, start);
      return new Response(new Uint8Array(body), { status: range ? 206 : 200, headers: { ...workHeaders, "Content-Type": "video/mp4", "Accept-Ranges": "bytes",
        ...(range && { "Content-Range": `bytes ${start}-${end}/${size}` }) } });
    }
    const image = await handle.readFile(), width = Number(query.get("w"));
    const small = Number.isInteger(width) && width >= 64 && width <= 1080 ? await shrink(image, width) : null;
    return new Response(new Uint8Array(small ?? image), { headers: { ...workHeaders, "Content-Type": small ? "image/webp" : "image/png" } });
  } finally { await handle.close(); }
}
