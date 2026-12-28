import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { test, vi } from "vitest";

const lab = mkdtempSync(path.join(tmpdir(), "social-lab-"));
process.env.SOCIAL_LAB_DIR = lab;
for (const dir of ["xhs", "video", "sources"]) mkdirSync(path.join(lab, "data/posts/gr-a-2026-12-26", dir), { recursive: true });
const file = (name: string, text: string) => writeFileSync(path.join(lab, "data/posts/gr-a-2026-12-26", name), text);
file("xhs/001-cover.png", "png"); file("video/a.mp4", "0123456789"); file("sources/x.png", "private"); writeFileSync(path.join(lab, "secret.png"), "secret");
symlinkSync(path.join(lab, "secret.png"), path.join(lab, "data/posts/gr-a-2026-12-26/xhs/link.png"));

const state = vi.hoisted(() => ({ report: null as unknown, reviews: [] as unknown[], error: "" }));
vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh() {} }) }));
vi.mock("@/lib/social-lab-server", async original => {
  const real = await original<typeof import("@/lib/social-lab-server")>();
  return { ...real,
    loadSocialReport: async () => { if (!state.report) throw new Error("missing"); return state.report; },
    submitReview: async (payload: unknown) => { if (state.error) throw new real.SocialLabError(state.error); state.reviews.push(payload); return { verdict: "approved" }; } };
});
const media = await import("@/app/api/social/media/route");
const review = await import("@/app/api/social/review/route");
const { default: Page } = await import("@/app/social/page");

const base = "http://localhost:3000";
const get = (name: string, headers: Record<string, string> = {}) =>
  media.GET(new Request(`${base}/api/social/media?file=${encodeURIComponent(name)}`, { headers: { host: "localhost:3000", ...headers } }));
const post = (headers: Record<string, string> = {}, body = "{}") => review.POST(new Request(`${base}/api/social/review`, { method: "POST", body,
  headers: { host: "localhost:3000", origin: base, "content-type": "application/json", ...headers } }));

test("only finished pages and films of a post are served, and only to this computer", async () => {
  const page = await get("gr-a-2026-12-26/xhs/001-cover.png");
  assert.equal(page.status, 200);
  assert.match(page.headers.get("cache-control")!, /no-store/);
  for (const name of ["gr-a-2026-12-26/sources/x.png", "gr-a-2026-12-26/xhs/link.png", "../secret.png", "gr-a-2026-12-26/xhs/../../../../secret.png", "gr-replies.csv", ""])
    assert.equal((await get(name)).status, 404, name);
  assert.equal((await get("gr-a-2026-12-26/xhs/001-cover.png", { host: "outside.invalid" })).status, 403);
});

test("a film can be read in parts", async () => {
  const part = await get("gr-a-2026-12-26/video/a.mp4", { range: "bytes=2-4" });
  assert.equal(part.status, 206);
  assert.equal(part.headers.get("content-range"), "bytes 2-4/10");
  assert.equal(await part.text(), "234");
  assert.equal((await get("gr-a-2026-12-26/video/a.mp4", { range: "bytes=50-" })).status, 416);
});

test("a foreign or malformed verdict never reaches social-lab; a stale one is a conflict", async () => {
  assert.equal((await post({ origin: "https://outside.invalid" })).status, 403);
  assert.equal((await post({ "content-type": "text/plain" })).status, 415);
  assert.equal((await post({}, "{")).status, 400);
  assert.equal((await post({}, "x".repeat(20_000))).status, 413);
  assert.equal(state.reviews.length, 0);
  assert.equal((await post({}, '{"post":"a"}')).status, 200);
  assert.deepEqual(state.reviews, [{ post: "a" }]);
  state.error = "pages_changed";
  const stale = await post();
  assert.equal(stale.status, 409);
  assert.deepEqual(await stale.json(), { error: { code: "pages_changed" } });
});

const item = { date: "2026-12-26", status: "", mark: "abc", published_at: null, video: false, cover: null, media: ["gr-a-2026-12-26/xhs/001-cover.png"], last_review: null, day: null, latest: null };
const account = { configured: true, stats: true, posts: [], followers: [], due: [], errata: [], comments: null };
const html = async (wanted?: string) => renderToStaticMarkup(await Page({ searchParams: Promise.resolve({ account: wanted }) }));

test("page shows the chosen account, its waiting post and an account without statistics", async () => {
  state.report = { report_schema_version: 1, generated_at: "2026-12-27 12:00", review_kinds: ["cover"], accounts: [
    { ...account, id: "one", nickname: "账号一", posts: [{ ...item, id: "one-a-2026-12-26", title: "等审的帖子", state: "review" }], followers: [{ date: "2026-12-26", count: 1000 }, { date: "2026-12-27", count: 990 }] },
    { ...account, id: "two", nickname: "账号二", stats: false, configured: false }] };
  const first = await html();
  assert.match(first, /990/); assert.match(first, /-10/); assert.match(first, /1 篇等你审/); assert.match(first, /通过/);
  assert.doesNotMatch(first, /还没有自动读数据/);
  const second = await html("two");
  assert.match(second, /账号二 还没有自动读数据/);
  assert.match(second, /没有要处理的事/);
});

test("a missing social-lab is explained instead of shown as empty accounts", async () => {
  state.report = null;
  const out = await html();
  assert.match(out, /读不到 social-lab/);
  assert.doesNotMatch(out, /粉丝/);
});
