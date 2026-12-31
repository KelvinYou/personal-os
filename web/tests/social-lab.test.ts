import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { test, vi } from "vitest";
import { followerComparison, type SocialAccount, type SocialPost } from "@/lib/social-lab";
import { socialTimeline } from "@/lib/social-timeline";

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

test("social timelines use calendar periods, the latest monthly snapshot and measured posts only", () => {
  const published = (published_at: string | null, views: number | null): SocialPost => ({
    ...item, id: String(published_at), title: "帖子", state: "published", published_at,
    day: { at: "2027-01-03", views, impressions: null, likes: null, saves: null, comments: null, save_rate: null, ctr: null, ctr_peers: null },
  });
  const timeline = socialTimeline([{
    ...account, id: "one", nickname: "账号一",
    followers: [{ date: "2026-12-29", count: 8 }, { date: "2026-12-31", count: 10 }, { date: "2027-01-02", count: 12 }],
    posts: [published("2026-12-31 23:00", 300), published("2027-01-01 01:00", 0), published("2027-01-01 05:00", null), published(null, 900)],
  }], "2027-01-02 12:00");
  assert.deepEqual(timeline.day.keys, ["2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02"]);
  assert.deepEqual(timeline.day.followers[0].readings.map(row => row?.count ?? null), [8, null, 10, null, 12]);
  assert.deepEqual(timeline.day.followers[0].changes, [null, null, null, null, null]);
  assert.deepEqual(timeline.day.posts[3], { published: 2, measured: 1, averageViews: 0 });
  assert.deepEqual(timeline.day.posts[4], { published: 0, measured: 0, averageViews: null });
  assert.deepEqual(timeline.month.keys, ["2026-12", "2027-01"]);
  assert.deepEqual(timeline.month.followers[0].readings, [{ date: "2026-12-31", count: 10 }, { date: "2027-01-02", count: 12 }]);
  assert.deepEqual(timeline.month.followers[0].changes, [
    { from: "2026-12-29", to: "2026-12-31", delta: 2 },
    { from: "2026-12-31", to: "2027-01-02", delta: 2 },
  ]);
  assert.equal(timeline.month.posts[0].averageViews, 300);
  assert.equal(timeline.undated, 1);
});

test("daily follower changes include zero and losses, and use an observed baseline outside the chart window", () => {
  const timeline = socialTimeline([{
    ...account, id: "one", nickname: "账号一", followers: [
      { date: "2026-12-01", count: 10 }, { date: "2026-12-02", count: 10 }, { date: "2026-12-03", count: 7 },
    ],
  }], "2026-12-31 12:00");
  assert.equal(timeline.day.keys[0], "2026-12-02");
  assert.deepEqual(timeline.day.followers[0].changes.slice(0, 3), [
    { from: "2026-12-01", to: "2026-12-02", delta: 0 },
    { from: "2026-12-02", to: "2026-12-03", delta: -3 },
    null,
  ]);
});

test("follower growth uses the same observed dates and distinguishes missing readings from zero change", () => {
  const history = (id: string, readings: [string, number][]): SocialAccount => ({
    ...account, id, nickname: id, followers: readings.map(([date, count]) => ({ date, count })),
  });
  const older = "2026-12-20", baseline = "2026-12-27", end = "2026-12-31";
  assert.deepEqual(followerComparison([
    history("growing", [[older, 5], [baseline, 50], [end, 100]]),
    history("unchanged", [[baseline, 10], [end, 10]]),
    history("declining", [[baseline, 10], [end, 7]]),
    history("stale", [[older, 5], [baseline, 9]]),
    history("missing baseline", [[older, 5], [end, 8]]),
  ]), { baseline, end, changes: [50, 0, -3, null, null] });
  assert.equal(followerComparison([history("one reading", [[end, 100]])]), null);
});

test("page shows the chosen account, its waiting post and an account without statistics", async () => {
  state.report = { report_schema_version: 1, generated_at: "2026-12-27 12:00", review_kinds: ["cover"], accounts: [
    { ...account, id: "one", nickname: "账号一", posts: [{ ...item, id: "one-a-2026-12-26", title: "等审的帖子", state: "review" }], followers: [{ date: "2026-12-26", count: 1000 }, { date: "2026-12-27", count: 990 }] },
    { ...account, id: "two", nickname: "账号二", stats: false, configured: false }] };
  const first = await html("one");
  assert.match(first, /990/); assert.match(first, /-10/); assert.match(first, /待审（1）/); assert.match(first, /通过/);
  assert.doesNotMatch(first, /还没有自动读数据/);
  const second = await html("two");
  assert.match(second, /账号二 还没有自动读数据/);
  assert.match(second, /目前没有待处理事项/);
  assert.doesNotMatch(second, /等审的帖子/);

  const all = await html();
  assert.equal(all, await html("all"));
  assert.match(all, /各账号待处理分布/);
  assert.match(all, /href="#queue-review"/);
  assert.match(all, /等审的帖子/);
  assert.doesNotMatch(all, /还没有自动读数据/);
});

test("a missing social-lab is explained instead of shown as empty accounts", async () => {
  state.report = null;
  const out = await html();
  assert.match(out, /读不到 social-lab/);
  assert.doesNotMatch(out, /粉丝/);
});
