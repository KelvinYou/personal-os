---
name: xhs-curate-post
description: >
  Research Xiaohongshu (XHS) on the owner's Android phone, pick the best posts on a topic,
  and turn them into an original curated Instagram carousel + Reel for a curation account
  (first: @gr.nutritionnotes, formerly @gr.antiinflammatory), then publish it to Instagram, Threads and X from the phone.
  Use when the owner says 刷xhs找, 帮我research后做搬运, 做下一篇, 整理成帖子, or asks to
  post / make a reel for that account — even without naming the skill.
---

# XHS Curate Post

"搬运" here always means curate: reuse facts, redraw every image, credit the creator.
Never upload another creator's images or video (owner decision 2026-12-14; IG
down-ranks reposts). Account identity lives in `data/posts/brand-<account>.md`;
read it first. Post copy and assets stay in a private post folder
`data/posts/<account-slug>-<nn>-<topic>-<date>/` (`post.md`, `prompts/`, `images/`, `reel/`).

Drive the phone with `scripts/phone.py` (`ui`, `tap-text`, `shot`, `tap`, `type`,
`type-file`, `clear`, `xhs-search`, `push`). Check `adb devices` first; if empty, ask the
owner to replug and allow USB debugging. Prefer `ui` + `tap-text` (screen text, a few
hundred tokens) over `shot` (an image per step); screenshot only to judge visuals or when
`ui` shows no labels. Start each post in a fresh session: a long one re-reads its whole
context on every phone step (2026-12-14: 78 M cached tokens for two posts).
Known traps are in [references/pitfalls.md](references/pitfalls.md).

## Steps

1. **Research.** `xhs-search` 2–3 specific keywords (add 教程 / 营养师 / 误区; a bare
   topic word returns kindergarten lessons). Open candidates, read every slide, the
   full description and comments. Pick by: practical (can act today), saves ≈ likes,
   a qualified author, no miracle claims. Note any correction a comment raises and
   verify it. Report the 2–3 picks with one-line reasons and wait for the owner's go.
2. **Curate.** Write `post.md`: sources (author, title, likes/saves, date seen), what
   we reuse, what we change. Localise for Malaysia (local foods, prices, places) and add
   the verified correction. Caption in the owner's voice with moderate Malaysian
   Chinese wording, credit line "Inspired by 小红书 @<author>", "Not medical advice",
   and **at most 5 hashtags**.
3. **Draw.** One prompt file per page in `prompts/`; a shared style block keeps pages
   identical (the account's visual style is in its brand file). Use the mascot only on
   cover and closing page, attached as the reference image. Run all pages in parallel:
   `codex exec -s workspace-write -C <post> --image <ref> - < prompts/<page>.txt`
   (prompt on stdin, `--image` as two separate words). About 10 minutes per batch.
   Then read every page and check each Chinese character; regenerate any garbled page.
4. **Reel.** `python3 scripts/make_reel.py <post> --hook "<part 1>|<part 2>" [--layout "c s … e"] [--cta "<save text>"]`.
   Swap pages (`s`) put ✗ on the left and ✓ on the right: the reel zooms left, drops a ✗
   stamp with a shake, then pans right and pops a ✓. Pages without that split are `l`
   (top→bottom pan). English posts need an English `--cta`. Read `reel/preview.png`.
   Sound effects (whoosh / buzz / ding) are baked in; in IG add a trending track on top
   and keep original audio at about 30-50 %.
5. **Publish the carousel.** Write `caption-ig.txt` (≤5 hashtags), `caption-threads.txt`
   (≤500 chars), `x-1.txt` / `x-2.txt` (X thread, 4 pages each). Then
   `python3 scripts/phone_post.py all <post> --topic Health --publish` (owner authorised
   Claude to press Share/Post, 2026-12-14). It lints the captions, stages an album with
   only the pages, and runs IG → Threads → X; each flow checks page count, caption and AI
   label and saves `<post>/publish/<platform>.png` just before the final tap. Read the
   three screenshots afterwards. A flow that raises names the step: finish that platform by
   hand with `ui` + `tap-text`. Leave out `--publish` for a dry run.
6. **Reel (manual).** `push` the Reel. Instagram: Create new reel → video → Audio →
   Trending → pick a track → Next → `type-file` caption → AI label on → Audience →
   Profile display "Reels grid only" → More options → highest quality → Share.
   Decline "Share to Facebook too?" (links the admin's personal profile).

## Done

Report: what is staged and where, anything that differed from plan (no Trial option,
regenerated pages, changed hashtags), and the one action left for the owner. Update
`post.md` status. Leave changes uncommitted unless the owner asks.
