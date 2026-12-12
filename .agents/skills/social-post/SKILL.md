---
name: social-post
description: >
  Plans, produces and reviews social posts under data/posts/ for XHS, Instagram,
  Threads and TikTok: picks the topic through an evidence-and-story gate, has
  Codex draw every carousel page in the house cinematic style (the owner's
  portfolio look), plans a short video and a native Threads version, runs visual
  QA and prepares publication copy with the AI-content label. Use whenever the user wants a new post, a post idea, a topic
  shortlist, new or revised post images, a review of how a post looks, or
  publication copy for any of these platforms — even if they only say "make a
  post about X" or "what should I post next".
---

# Social Post

[Status: Warning] — rules revised on 2026-12-11 from [the platform research](../../../reports/Social%20post%20skill%20effectiveness.md), replacing the 2026-11-08 rules built from three fintech-explainer posts. Owner decision the same day, after rejecting an HTML-typeset set and a plain cartoon set on the first kelvinyou.dev post: **Codex draws every page, in the house cinematic style** (the portfolio's look; spec in the visual guide). Every rule is a hypothesis until the accounts' own numbers confirm it; see step 7.

The three failures this skill exists to stop:

1. **Ugly or unreadable pages.** Plain typeset pages were rejected as ugly; a fancy page whose meaning is unclear also fails (blog heroes v1, 2026-12-11: "很fancy，但看不懂要表达什么"). Every page must be both cinematic and obvious at a glance.
2. **Fabrication and sameness.** XHS's 2026 rules treat fabricated screenshots as fakery even when labelled, and name "mass-producing same-looking content from a template" as low-quality AI content. The house style stays fixed; the story must be real and the scenes and compositions must change from post to post.
3. **Measuring the wrong thing.** Saves are not a top signal for reaching new people. Instagram ranks reach to non-followers mainly on sends (DM shares) and watch time; Threads on replies (about half its views); XHS notes with zero comments stalled at 400–500 exposures.

## Read first

1. `docs/social-post-visual-guide.md` — **house style** (portfolio cinematic), page types, restraint rules, platform canvases. This skill does not restate them.
2. Style references: the portfolio hero backdrop `data/reference/photo-editing/2026-12-11-blog-heroes/originals/style-reference-hero-backdrop.jpg`, the approved blog hero `…/02-coach-mark-continuity-v2.png`, and the approved first post `data/posts/ai-bot-28-pitfalls-2026-12-11/images/01-cover.png`.
3. The account's private brand file under `data/posts/` (`brand.md` for the GR XHS account, `brand-kelvinyou-dev.md`; one file per account) — display name, language voice, recurring characters, AI disclosure. If the target account has no brand file, ask the owner for display name, platforms and language before drafting.
4. Private `data/posts/README.md` — folder layout and version lifecycle.

## 1. Topic gate (before anything is drawn)

Score each candidate. Question 1 is a hard gate: a "no" ends the candidate, however polished the idea.

| # | Question | Pass looks like |
|---|---|---|
| 1 | Is the story grounded in something real that can be checked? | a build that ran, a dated log such as `PITFALLS.md`, a measurement, a primary-source document; filed under the post's `sources/` |
| 2 | Is there a friction moment: a failure, surprise or doubt? | the AI wrote a bug that cost an hour, payment stuck, the obvious fix made it worse |
| 3 | Would a reader send it to a specific friend, or have an answer to give in the comments? | "my teammate needs this", a question everyone has an opinion on |
| 4 | Is there a time hook? | a tool release this week, 11.11, tax season, a rule taking effect |
| 5 | Can an engineer explain something a generalist cannot? | the mechanism behind the failure, a measured comparison |

- Build at least 3 candidates; recommend the highest-scoring one and say why the others lost.
- Local relevance (a Malaysian setting, RM, local services) is a tie-breaker, not a gate. Record it in question 3's note when it applies.
- Pick the failure or doubt moment, not the happy path. "I built X" is supply; "AI built X and here is where it broke" is a story a reader can learn from.
- Demand evidence: ask the owner to type the seed word into XHS / Instagram / Threads search and paste the suggestions, or search the web for the phrasing people actually use. Record observations, source references, timestamps and qualifications in the selected post's `lab.yaml` under `experiment.demand_evidence`. Never claim search volume you did not observe.
- Record the selected candidate's five gate results in `lab.yaml` under `experiment.gate` (`question: 1..5`, `result: pass|fail|unknown`, `note`), alongside `hypothesis` and `changed_variable`. `lab.yaml` is the sole structured owner; `post.md` keeps candidate reasoning, copy and prose, and existing historical gate tables stay untouched. Use the Pydantic owner in `scripts/lib/content_lab.py` and run `make posts-check` after every record write. Failed/unknown question 1 cannot be treated as passing the topic gate.
- Material from the owner's employer or private repositories needs explicit owner confirmation that it may be published. Default: generalise the mechanism and drop internal names, paths and known limitations.
- Automation of third-party services (game bots, scrapers, account automation): publishers ban it and enforce with mass bans. Remove the service's name, recognisable UI, gameplay and the owner's account from every frame, and tell it as engineering lessons — or pick another build. Confirm with the owner before drafting.

## 2. Formats and sequence

Each post is one story told natively per platform, not one export copied everywhere:

| Format | Platform | Shape |
|---|---|---|
| Carousel | XHS, Instagram | 5–9 pages, every page drawn by Codex in the house style |
| Short video | Instagram Reels (post as a Trial Reel first), TikTok, XHS video | 15–45 s; the result on screen in the first 2 s, then how and where it broke |
| Text thread | Threads | 3–6 text posts written for Threads, one topic tag; at most one image per post |

The owner records the screen and voice. The agent writes the shot list, the on-screen text and the script in `post.md`, and stores the edit under `video/`. A carousel posted on Instagram without a video gets music added so it can appear in the Reels viewer.

Plan the carousel as a table in `post.md`: page, reader question, page type, hero scene. Rules:

- Choose page types from the visual guide's library. No two consecutive pages share a type; at most two pages use stacked rows.
- Each page is one scene that shows its claim as a physical metaphor (the bot's reticle locked on a cat, a flag planted where the GPS arrows fade). A reader must get the point from the picture and headline alone.
- Keep on-image text short: kicker, headline (one hot-pink phrase), at most three labels, one aside, one takeaway line. Long evidence (log lines, code) goes in the caption or Threads text, not the image.
- One page worth sending: the failure and its fix, a before/after, or a one-picture summary.
- The closing page asks one concrete question the reader can answer from their own experience. A next-topic A/B choice is allowed only when it is that question.
- Each page ends with one plain takeaway line.

**Cover text and video opening.** Once the topic is picked, run the `dbs-title-cover-intro` skill with the selected direction, and state that the direction is fixed so it skips its topic menu. Use its cover text (at most 6 characters a line) as the cover page's headline in `prompts.md`. Use its first-10-seconds opening as the start of the video script. Keep its three XHS titles for step 6. The brand file's language voice overrides its wording, and every claim it adds still goes through step 3.

## 3. Verify before producing

Write `verification.md` first: each on-image claim, its primary source and its qualification. Snapshot the sources into `sources/` with their hashes. If the owner adds a real screenshot, it lists where it came from and is composited after generation, never redrawn. Hedge mechanisms that vary by bank, wallet or tool version ("有机会", "一般"). An unverified claim does not go on an image.

## 4. Production

Every page is drawn by Codex's built-in `image_gen`; this is the default, not an option.

1. **`prompts.md`.** A shared block copied from the visual guide's house-style spec, plus the account's recurring characters from its brand file, then one section per page with its kicker, headline (marking the hot-pink phrase), scene, labels, aside and takeaway, each text string written exactly.
2. **Cover first.** Generate the cover alone, attaching the style references from "Read first" (palette and finish only). Run step 5 on it before anything else.
3. **The rest in parallel**, four at a time, each attaching the approved cover as the set reference so the characters, lighting, type and footer match. From Claude Code, pipe the instruction through stdin — `--image` is variadic and swallows a positional prompt:

```bash
cd data/posts/<id> && mkdir -p .gen
R=../../reference/photo-editing/2026-12-11-blog-heroes
gen() { printf '%s' "Use your built-in image generation tool. Read prompts.md: apply the Shared block and draw section '$2' with every text string exactly as written. Image 1 is this set's approved cover: match its characters, lighting, palette, typography and footer. Images 2 and 3 are palette references only. Portrait 3:4, 1080x1440. Save as .gen/$1.png. Do not modify any other file." \
  | codex exec -s workspace-write -C "$PWD" --image .gen/01-cover.png $R/originals/style-reference-hero-backdrop.jpg $R/02-coach-mark-continuity-v2.png > .gen/$1.log 2>&1; }
gen 02-<name> "02 — <section title>" & gen 03-<name> "03 — <section title>" & wait
```

4. **Install.** Copy passing pages to `images/NN-name.png`. Archive every generation, rejected ones included, under `data/reference/photo-editing/<YYYY-MM-DD>-<subject>/` with a README (method, references, status), then delete `.gen/`.

A failing page is regenerated alone with the specific fix named in the instruction ("the label reads 记下来, not 记录"), not by rewriting the whole set. Never draw a UI or terminal that could pass for a real screenshot; screens show abstract shapes or clearly illustrated content.

**Vary the scenes between posts.** The house style stays; read the cover and sequence table of the three most recent posts for the same account and change at least two of: cover composition, page-type order, setting, hero metaphor.

### Research posts: rendered chart pages

When the post folder has `sources/research-data.json` (filed from the Finance Research desk), its numbers are owned by the Python model, not by you or the image generator.

- Plan 2–4 **data chart** pages: `networth`, `monthly`, `breakeven`, `grid`.
- Write one spec per chart page in `charts/<NN>-<name>.json`. Fields are in `scripts/lib/post_chart.py::PageSpec`; set `"data": "../sources/research-data.json"`.
- Put every number in a spec through a `{{fact}}` placeholder. A typed digit fails the spec on purpose. Write years and ratios as `{{horizon}}` or in Chinese words.
- Mark the page's single hotspot with `[[...]]`. Use `\n` for a headline line break.
- Render each page with `make post-chart SPEC=data/posts/<id>/charts/<NN>-<name>.json OUT=data/posts/<id>/images/<NN>-<name>.png`. Never regenerate a chart page with `image_gen`, and never edit its numbers by hand.
- In `verification.md`, cite `sources/research-data.json` plus the sources listed inside it for every figure. Use the public scenario only; `post.md` → Must avoid lists the owner's limits.

### Process and flow pages: rendered diagram pages

A process page is normally drawn by Codex like any other page (07 in the first post: a four-stop loop); its stages, order and labels must match the real process exactly, and a simplified subset is labelled as such. Use the rendered diagram kit only when the owner asks for a precise architecture diagram: copy `scripts/diagram/examples/post-portrait.spec.json` to `data/posts/<id>/diagrams/<NN>-<name>.spec.json`, fill the content, and run `node scripts/diagram/render.mjs <spec> data/posts/<id>/images`. The kit's default classic look applies ([diagram guide](../../../docs/diagram-visual-guide.md)); style changes go in `scripts/diagram/tokens.json`, never in the spec. Use the PNG as the page and the GIF/MP4 as the live version. Post copy and in-image text stay in the post's language split; the footer carries the check date.

## 5. Visual QA (every page, before showing the owner)

Downscale to 800 px and inspect each page, then the set side by side:

- [ ] Exact canvas ratio for the platform (`sips -g pixelWidth -g pixelHeight`); generator output can drift (1058 × 1487 on 2026-11-08). Crop, do not stretch.
- [ ] House style holds: near-black cinematic scene, cyan/violet glow, white headline with exactly one hot-pink phrase, the problem element glowing pink, the account's characters identical to the approved cover.
- [ ] Every text string matches `prompts.md` character by character (generators swap similar Chinese characters); no extra text, logos or watermarks.
- [ ] The point is clear from the picture and headline alone, without the caption.
- [ ] No illustrated screen could pass for a real screenshot; no private data, employer or automated-service name anywhere.
- [ ] Cover readable at 25% size, focus inside the centre 3:4 area (Instagram's profile grid crops to it); the topic is clear from the hero alone.
- [ ] Every arrow and label explains something; particles and glow stay behind the subject, never over text.
- [ ] At least ~30% calm space; one hero, not a grid of equal elements.
- [ ] Disclaimers: one footer line on the image; the rest in the caption.
- [ ] Image text uses the same register as the caption (the brand file's language voice), not textbook Mandarin.
- [ ] Set rhythm: no two consecutive pages with the same layout; the set differs from the account's last three posts as step 4 requires.
- [ ] Every claim on the image appears in `verification.md`.
- [ ] Generator defaults match the locale: no "$" on coins or price props in an RM post (v2 cover, 2026-11-08). Fix with a single-change image edit, not a full regeneration.

For the video, check that the result shows in the first 2 seconds, captions are burned in, and nothing essential sits under platform controls. Record pass/fail per page and for the video in `verification.md`. Fix failing pages; do not ship "close enough".

## 6. Publication copy

Write `publish.txt` with one section per platform:

- **XHS:** title with the primary keyword in the first 10–12 characters; caption of 200–500 characters with the keyword in the first 100; 6–9 hashtags mixing broad and niche.
- **Instagram:** a first line that states the result or the failure (it is all most people read); caption keyword in the first sentence; 3–5 specific hashtags; a send prompt naming who would need it ("send to the friend who…"), not a save prompt.
- **Threads:** the thread text itself, one topic tag, no hashtag list; links only in a reply.
- **Pinned comment (every platform):** the closing page's concrete question, or a follow-up that invites the reader's own experience.

### Copy pass (before the owner sees `publish.txt`)

1. **Edit.** Run the `copy-editing` skill on every caption and on the Threads text, to remove AI tells and tighten the wording. Keep the brand file's language voice and slang level; do not normalise it to textbook Mandarin.
2. **XHS title.** Pick one of the three titles `dbs-title-cover-intro` gave in step 2. The keyword rule above still applies.
3. **Grade.** Run the `post-grader` skill on each platform's section, passing the brand file as the brief. Its `contentskills_*` tools do not exist here, so skip them. Where its rules disagree with this skill, this skill wins: XHS keeps 6–9 hashtags and Threads keeps one topic tag, and its contraction and em-dash rules apply to English copy only. Below 8/10, apply its top fix and grade again, at most twice.
4. **Record.** Under "Copy grades" in `post.md`, record each platform's final score and the fixes applied. The score is a pre-publication check, not a reach prediction; step 7's numbers decide whether it predicts anything.

Publication checklist for the owner (the agent never posts):

- [ ] AI-content label on wherever generated images or video appear (XHS label; Instagram "AI info" for realistic AI imagery).
- [ ] Source qualifications present in the caption.
- [ ] Employer, third-party and automation material cleared (step 1).
- [ ] Instagram video posted as a Trial Reel first.
- [ ] First hour after posting kept free to reply to every comment; then 10–15 minutes a day replying under larger accounts' posts in the same topic.

## Autonomous mode (Content Lab pipeline)

Applies when the instruction starts with `AUTONOMOUS` (sent by `scripts/content_pipeline.py`). Nobody is there to answer, so every "ask the owner" above changes into a rule you follow without asking. Steps 1–6 still apply. Write only inside the named post folder.

- **Topic:** the idea brief in `post.md` names the topic. Still score the five gate questions. If question 1 fails, record the gate and stop. The final message says why it failed; do not swap in a different topic.
- **Sources:** question 1 needs something real in the post folder's `sources/` (a log, a measurement, a primary document). If nothing is there, question 1 is `unknown`: record the gate and stop with a list of what the owner should provide.
- **Demand evidence:** use WebSearch for the phrasing people actually use (forums, XHS/Lowyat/Reddit pages that are publicly indexed). In each `qualification`, write that this is web evidence and not a platform search-volume figure.
- **Employer, private-repository or automation material:** never use it. There is nobody to clear it, so generalise the mechanism.
- **Owner feedback:** the run instruction lists change notes, oldest first. Address every note, and say in `post.md` which change answers which note.
- **Images:** follow step 4 (cover first, then the rest with the cover attached) with `-C data/posts/<id>`, which keeps Codex writes inside the post folder.
- **Critic (step 5):** you are the critic and Codex is the generator; that different-family split is intentional. Downscale copies one command per page with literal paths. The allowlist denies loops and `$VAR` expansion; this was observed in the first run on 2026-11-09. Use `sips -Z 800 data/posts/<id>/images/01-cover.png --out data/posts/<id>/.qa/01-cover.png`, then Read each page and the whole set. Regenerate a failing page at most twice. After that, record the failure in `verification.md` and set `readiness.visual: failed`; do not keep looping.
- **Copy skills:** run `dbs-title-cover-intro` on its fast path (the direction is fixed, so no topic menu and no questions) and the step 6 copy pass without asking.
- **Sameness:** apply step 4's variation rule against the three most recent posts for the same account.
- **Readiness:** set `factual: passed` only when every on-image claim has a primary source in `verification.md`. Set `visual: passed` only when every step-5 box passes on every page. Never edit `stage`, `pipeline` or `owner_review`; the runner decides whether the package reaches review.
- **Final message (three lines):** what was made; the weakest claim or page; what the owner should look at first.

## 7. Review: 24 hours and 7 days

Primary signal per platform; everything else is secondary:

| Platform | Primary | Check at |
|---|---|---|
| Instagram | sends (shares) per reach, and reach to non-followers | 168–192 h |
| Threads | replies | 24 h and 168–192 h |
| XHS | comments | 24 h (a note with no comments by then rarely gets a second push) and 168–192 h |

Record each platform's publication evidence in `lab.yaml` `publications` (one per platform) and each observation in `measurements` with its `platform`: views, likes, saves, comments, shares (Instagram sends), post-attributed follows and `non_follower_reach`, alongside the structured gate results from step 1. Each observation requires its timestamp, source reference and organic/paid/mixed/unknown coverage. Missing metrics are null, observed zero is 0; account-level follower growth is not post-attributed follows. Keep observations before publication invalid. Compare the same coverage against the account's own median, not viral examples. Keep older prose results untouched and do not backfill inferred numbers. Run `make posts-check` after every record write.

Change one variable per post (hook wording, format, hero metaphor, posting time) and name it in `experiment.changed_variable`. Six posts will not prove anything statistically; they can show a gap large enough to act on. When three comparable posts have results, check whether gate questions 2–4 predicted the primary signals, and propose any skill revision from that evidence, following the owner's correction/change workflow.
