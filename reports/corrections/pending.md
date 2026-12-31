# Correction Queue — pending review

See `docs/agent-protocol.md` § "Correction Queue" for the protocol. Entries here await owner
review; on accept the change lands in its target file (skill, doc, lint or AGENTS.md), and the
entry moves to `archive.md` with its outcome.

The owner approved the previous queue dispositions on 2026-10-07;
historical corrections and implementation caveats remain in `archive.md`.

<!-- Template for a new entry:

## YYYY-MM-DD — <one-line summary>

**Class:** `<slug from enforcement.md, or a new kebab-case slug for a first occurrence>`

**What I did:** <the behavior that needed correcting>

**Your correction:** "<quoted>"

**Proposed AGENTS.md change:** <concrete wording, or "none — one-off, don't generalize">

**Enforcement level:** <architecture | types | lint/hook/CI | test | docs> — <why a higher level
doesn't work; which class in enforcement.md this joins, if any>

**Status:** pending

## 2026-11-18 — Match résumé positioning to the applied role

**Class:** application-resume-role-fit

**What I did:** Downloaded the owner's current full-stack résumé from the local portfolio and used it for both a Mobile Engineer II application and a Product Engineer application, without selecting frontend positioning for the mobile role.

**Your correction:** "apply frontend job时，应该用frontend的resume"

**Proposed AGENTS.md change:** Before uploading a résumé, match its version to the vacancy: frontend/mobile roles use the frontend-focused version; full-stack/product roles use the full-stack version. Verify the actual downloaded headline and content before upload.

**Enforcement level:** docs — The vacancy's actual responsibilities and résumé positioning require contextual judgment. The immediate preference is stored in the private application profile; adding a broad schema or code change is not needed for this correction.

**Status:** pending

-->

## 2026-12-14 — Health Reel visual direction

**Class:** video design

**What I did:** Used a flat illustrated bowl throughout the first Reel.

**Your correction:** The first version looked unattractive. Try a more polished Blender MCP remake.

**Proposed AGENTS.md change:** Keep this direction specific to the health Reel.

**Enforcement level:** project preference

**Status:** pending

## 2026-12-15 — Board may read step details and agent plans

**Class:** `privacy-scope-owner-override`

**Your correction:** "写死的规矩拿掉，我需要 visualize 的功能。能做到的都做" — remove the fixed-labels-only rule on the agent board; show current step, whole flow and completion.

**Proposed AGENTS.md change:** None. Landed in `docs/design/office-attention-radar.md` §3.5 and `docs/DECISIONS.md`; owner prompts and tool outputs stay unread.

**Enforcement level:** project decision

**Status:** pending

## 2026-12-16 — Explainer page: language, art source, overlap check

**Class:** `visual-explainer-quality` (new)

**What I did:** Built the V3 bulk-approve explainer page (`data/career/visuals/bulk-v3-approve.html`) in Chinese, used emoji as icons, drew the section-1 chart with hand-placed SVG text in fixed-width boxes, and handed it over after only a JS syntax check, without rendering it.

**Your correction:** "1. 做成全英文 2. ui部分可以用codex的做图功能（只要available） 3. chart里有些overlay了 — 这些都需要记录起来做eval"

**Proposed AGENTS.md change:** None to AGENTS.md. Add to the diagram-flow skill (or a future visual-explainer skill): (a) interview / technical study visuals are written in English even when the notes and chat are Chinese; (b) when `codex` is on PATH, illustrative UI art (hero, icons) comes from Codex image_gen in the diagram-kit look; diagrams stay HTML/SVG; (c) before handing over a page, run a render check at 1280 / 760 / 390 px for overflowing or intersecting boxes (prototype: `data/career/visuals/overlap_check.mjs`). Eval cases 7–9 were added to `.agents/skills/diagram-flow/evals/evals.json`.

**Enforcement level:** test — the overlap check is mechanical, so it should become a script the skill runs (promote `overlap_check.mjs` into `scripts/diagram/` with a test). Language and art source stay docs-level in the skill.

**Status:** pending

## 2026-12-17 — Tower of Saviors: read rules without moving focus, record them, no idle waits

**Class:** `game-script-process` (new)

**What I did:** Played a Tower of Saviors story fight with raw `adb` taps instead of the existing `game-script-lab` loop. I tapped and long-pressed enemies to read their rules, which put them in the focus queue (priority attack), slept 3–7 s after every move, and judged the stage unwinnable from a hand estimate; the next live turn dealt 66% of a wave, so that claim was wrong.

**Your correction:** "1. 对方有没有技能看看有没有办法做记录，就不需要一直点来看 2. 点完后就是优先攻击的意思，要确认只是长按查看技能但没有点上focus 3. 优化很多停顿的问题，尽量做成完全不用等待 — 加到我的机制中"

**Proposed AGENTS.md change:** None. Rules live in `game-script-lab/games/tower-of-saviors/PITFALLS.md` (P20 focus, P21 stage info, P22 waits) and the memory note `feedback_tos_read_enemy_rules`: (a) drive ToS only through `node run.mjs tower-of-saviors battle|auto`, never raw adb taps; (b) get enemy rules from the pause menu 關卡資訊 (`stage`), not by pressing enemies; any press on an enemy changes focus; (c) never judge a stage winnable or not from a hand estimate, run the solver turn and read `dmgPct`.

**Enforcement level:** code and test — `focus.mjs`, `stageinfo.mjs`, `test/tos-stageinfo.test.mjs` already enforce (b) in the loop. (a) and (c) are docs-level.

**Status:** pending

## 2026-12-17 — Tower of Saviors: friend requests may be accepted
Owner: "no spending diamonds, but can accept friend requests". The post-battle 交友申請 prompt is now answered 確定 (was 取消). Diamonds/魔法石 still never spent without asking.

## 2026-12-18 — GR Threads replies: study real local comments before drafting

**Class:** `social-copy-voice`

**What I did:** Drafted three Threads replies for GR 营养笔记 from the brand content alone. They read like mini posts: a full formula in 「」, parentheses, a tidy closing tip and an emoji at the end.

**Your correction:** "这些语句很ai，多review看看普通malaysia人都是怎样留言的，先做参考再给我最终优化 / 这个优化也需要记录起来"

**Proposed AGENTS.md change:** None. Rule lives in the brand file section "Threads 留言（2026-12-18）" and memory `feedback_reply_voice_from_real_comments`: before drafting any reply or comment, read 10+ real replies under the target post and under one similar Malaysian post, write down their length, opening and wording, and match that. A reply is not a mini post.

**Enforcement level:** docs — voice is judged by reading, not a script. A post-grader check could flag 「」, parentheses and multi-clause tips in replies.

**Status:** pending

## 2026-12-18 — `make` blocked on this Mac: run the venv commands directly

**Class:** `dev-environment`

**What I did:** Ran `make test` as the done check. On this Mac `make` stops at "You have not agreed to the Xcode license agreements", so nothing ran and I reported the check as skipped.

**Your correction:** "这两个在这个电脑拿不到xcode lisence去跑make，看看直接用 venv跑也行 / 记录起来如果make没有permission的时候用venv跑as default"

**Proposed AGENTS.md change:** In "Always": "Done means `make test` passes; if `make` itself cannot run (Xcode license, no permission), run the target's recipe lines directly with `.venv/bin/python3` and say so." The `test` recipe is: `.venv/bin/python3 -m unittest discover -s tests -t . -v`, `python3 scripts/check_mermaid.py`, `.venv/bin/python3 scripts/kb_check.py`, `.venv/bin/python3 scripts/kb_eval.py`, then `cd web && npm run typecheck && npm run test`.

**Enforcement level:** docs — memory note `feedback_make_blocked_use_venv`.

**Status:** pending

## 2026-12-18 — Social Lab commits use the personal Git email

**What I did:** Checked Git identity before committing and found that the new Social Lab data repository inherited the work email.

**Your correction:** "social lab这个project的commit也限制只能用personal email"

**Target:** Social Lab `AGENTS.md`. Verify the author and committer use `ykekelvin0220@gmail.com` for its code and private data commits.

**Enforcement level:** repository-local Git configuration for the email, plus a documented check for identity overrides.

**Status:** applied at owner request.

**Your correction:** "任何一次automation的failure都需要记录起来并更新到script上，并确保不会犯第二次"

**Target:** Social Lab `AGENTS.md` (already requires a PITFALLS entry for a script gap) and any other lab that drives automation.
**Rule:** after any automation failure, before retrying: add a PITFALLS entry (symptom, cause, fix, enforced by), fix the script, add a test. Do not hand-tap around it. Done: Social Lab P66 (2026-12-21).

**Enforcement level:** code + test per failure; the entry is the record.

**Status:** pending review.

## 2026-12-22 — Post research and the nutrition dataset must be identical

**What I did:** Researched 19 breads for a Social Lab post and left the data only in the post folder.

**Your correction:** "凡事做过的research都要同步到datasets里，这两个是高度绑定的不可以有任何偏差。最好做个script确保0偏差"

**Rule:** research done for a post is synced into `datasets/nutrition` in the same session, with no difference between the two.

**Enforcement level:** code: social-lab `scripts/research_sync.py` (`make test` in both repos, and `xhs.py publish`).

**Status:** applied in Social Lab `AGENTS.md` and the dataset README; no personal-os `AGENTS.md` change made.

## 2026-12-23 — Every correction is checked for a pitfall entry

**What I did:** Fixed each owner correction in the post (some saved to memory) without recording it in the pitfalls list or noticing repeats.

**Your correction:** "我所有对你的纠正都需要看是否需要记录到pitfall，有些是已经重复犯第二次了的"

**Rule:** on every correction, in the same turn: decide whether it belongs in the repo's pitfalls file, search for an earlier entry, mark a repeat, and enforce it in code where possible.

**Enforcement level:** text: social-lab `AGENTS.md` and `PITFALLS.md` P85–P90.

**Status:** applied in Social Lab; no personal-os `AGENTS.md` change made.

## 2026-12-23 — XHS reply drafts: agree first, thank information, polite with emoji

**What I did:** Drafted replies that corrected the reader, answered a tip with 「对哦」, had no emoji, and listed one commenter for a like only.

**Your correction:** 「认同他less sugar糖依然很多」「8的别人是给我info」「附上一些xhs emoji，语气都礼貌客气点」「漏掉ARI回复的chek hup盒装的了」

**Rule:** reply drafts agree first, thank readers who give information, carry one sticker, and every comment on the like list is also checked for a reply.

**Enforcement level:** text: social-lab `PITFALLS.md` P94 and the brand file § 小红书回复语气.

**Status:** applied in Social Lab; no personal-os `AGENTS.md` change made.

## 2026-12-23 — 神魔之塔：打 1 血还继续打，没查原因

**What I did:** Left the battle loop running while a shielded boss took 1 damage per hit, and called a stalled grey board an animation without checking.

**Your correction:** 「我不要再看到打出1了还一直继续转track不到问题」

**Rule:** after 2 turns without damage the run stops; read the enemy skill text and the team's active skills before playing on. Never call a wait "animation" without comparing two frames and the step log.

**Enforcement level:** code and test: game-script-lab `battle.mjs`, `test/tos-fullauto.test.mjs`; PITFALLS P41.

**Status:** applied in game-script-lab; no personal-os `AGENTS.md` change made.

## 2026-12-23 — Explainer page: too much text, no product reason, stale code claim

**Class:** `visual-explainer-quality` (repeat; first entry 2026-12-16, same page)

**What I did:** `data/career/visuals/bulk-v3-approve.html` opened with the engineering problem, never said why the feature exists, and put long text on screen. While redoing it I also found that its main claim (row locks drop at once) was already out of date in the commit it cited.

**Your correction:** 「目前太多字，看看能否做多点 vitualize + explain得更详细一些。按prd说明为什么要做这个bulk payment的东西」

**Proposed AGENTS.md change:** None to AGENTS.md. Add to the diagram-flow skill (or a future visual-explainer skill): (a) section 1 of a feature explainer is the product reason, taken from the PRD with section numbers; (b) each section shows a picture or something to click first, and longer explanation sits in a closed "more" block; (c) before saying "current behaviour", read the code at the cited commit and look for later decision records, not only the first one found.

**Enforcement level:** docs — (a) to (c) are judgment calls. The overlap check proposed on 2026-12-16 is still the only mechanical part.

**Status:** pending

## 2026-12-23 — Explainer pages: copied the old page format instead of designing the explanation

**Class:** `visual-explainer-quality` (repeat; earlier entries 2026-12-16 and 2026-12-23)

**What I did:** Started three new interview explainers by reusing the layout of an existing page in `data/career/visuals/`, and planned to describe only what the code does today.

**Your correction:** 「不需要按照目前格式。你可以做成更优秀的解释，比如用BLUF格式，更多vitualize，从头到尾解释，并且提供最佳规范不一定要参考目前实现的。主要分享自己对architecture design的想法」

**Proposed AGENTS.md change:** None to AGENTS.md. Add to the same future visual-explainer skill: (a) start with the conclusion, the reason and the cost; (b) explain the flow end to end, with something to click in each section; (c) give the best design, not only the current one, and label "already built" apart from "how I would design it"; (d) an existing page is not a template unless the owner says so.

**Enforcement level:** docs — judgment calls. Layout overflow stays covered by `overlap_check.mjs`.

**Status:** pending

## 2026-12-23 — Architecture page written as an evidence report

**Class:** `visual-explainer-quality` (repeat; earlier entries 2026-12-16 and 2026-12-23, bulk payment page)

**What I did:** `data/career/visuals/cross-currency-withdrawal.html` was built around what shipped, commit evidence and what must not be claimed, then asked the owner who had cut the design down.

**Your correction:** 「这个tasks主要用来表达架构理解，不需要太真实。有没有implement可以写。主要做最best practice的architecture design，主要表达我对architecture design的理解」

**Proposed change:** None to AGENTS.md. Add to the same future visual-explainer skill: when a page is for showing architecture understanding, design the best-practice version first (rules that must hold, module ownership, failure recovery, trade-offs, rollout), and mark each part shipped, partly shipped or design only.

**Enforcement level:** docs — the purpose of a page is a judgment call. Saved in the `interview-page-depth` memory for now.

**Status:** pending

- 2026-12-24 owner: 查公开资料太慢。先用搜索引擎一次并行查多项，几分钟内先给初步清单，再补细节。

## 2026-12-24 — Interview script given in chat instead of in the page

**Class:** `visual-explainer-quality` (repeat; earlier entries 2026-12-16 and 2026-12-23)

**What I did:** While building `data/career/visuals/e2e-testing.html`, I kept writing the spoken script and follow-up answers in the chat reply.

**Your correction:** 「别给我面试讲法，直接改到html中」

**Proposed change:** None to AGENTS.md. Add to the same future visual-explainer skill: the spoken script and follow-up answers go in the page behind a notes toggle that is off by default; the chat reply only says what changed.

**Enforcement level:** docs — a judgment call. Saved in the `interview-page-depth` memory for now.

**Status:** pending

## 2026-12-24 — Borrowed content when only the layout logic was asked for

**Class:** `visual-explainer-quality` (repeat; earlier entries 2026-12-16, 2026-12-23 and 2026-12-24)

**What I did:** Asked to learn from another project's pages, I proposed putting that project's numbers into the work page `data/career/visuals/e2e-testing.html` as evidence.

**Your correction:** 「我是让你参考social lab的排版逻辑如何让别人容易理解而已，不需要把social lab内容写进来。这里的内容只和工作上的有关就好」

**Proposed change:** None to AGENTS.md. Add to the same future visual-explainer skill: a reference page lends its form (one claim, one visual, one takeaway per section), never its content, unless the owner asks for it.

**Enforcement level:** docs — a judgment call. Saved in the `interview-page-depth` memory for now.

**Status:** pending

## 2026-12-24 — Current progress presented as the standard

**Class:** `visual-explainer-quality` (repeat; earlier entries 2026-12-16, 2026-12-23 and 2026-12-24)

**What I did:** `data/career/visuals/e2e-testing.html` described the few automated modules as the chosen test scope, and showed phone tests as unnecessary for a payment change.

**Your correction:** 「感觉你对目前的e2e的理解是目前的做法是我们的规范，其实只是还没完善……我们一般regression会跑完所有的功能包括正向和反向。web只是还没做，不是没有」

**Proposed change:** None to AGENTS.md. Add to the same future visual-explainer skill: state the target, the current progress and the next step separately; never infer the standard from what the repo happens to contain.

**Enforcement level:** docs — a judgment call. Saved in the `interview-page-depth` memory for now.

**Status:** pending

## 2026-12-24 — research too slow and incomplete (repeat)

**Class:** `research-method`

**What I did:** built the peanut butter brand list by hand from two shops' search boxes, widened it twice (13 → 20 → 30 brands), and sent agents after labels before the list was final. Yesterday's and today's coffee research had the same shape.

**Your correction:** 「看看你找资料的方式需要做优化，昨天和今天找资料的时间都太长 + 无法找全，这是个大问题」

**Proposed change:** None to AGENTS.md. social-lab now has `scripts/product_census.py` (whole shop shelves in one run) and PITFALLS P112.

**Enforcement level:** code in social-lab. Label completeness is still not enforced.

**Status:** pending

## 2026-12-24 — Independent test runs drawn as one chain

**Class:** `visual-explainer-quality` (repeat; earlier entries 2026-12-16, 2026-12-23 and 2026-12-24)

**What I did:** `data/career/visuals/e2e-testing.html` drew web and phone tests as one 1 → 6 chain that stops at the first fail, with a leftover "payment logic change" option. I reviewed and polished that section twice without questioning the flow itself.

**Your correction:** 「flow重新设计，web和手机是分开跑的，不是一个flow，所有事情可以并行做……不需要 改付款逻辑 这一块……重新思考该怎么设计，什么该vitualize，然后refactor」

**Proposed change:** None to AGENTS.md. Add to the same future visual-explainer skill: before drawing an arrow between two steps, confirm that the second really waits for the first; independent work is drawn as parallel tracks. A review checks whether the diagram is true before its wording and layout.

**Enforcement level:** docs — whether two steps depend on each other is a judgment call. Saved in the `interview-page-depth` memory for now.

**Status:** pending

## 2026-12-24 — Mined session logs when the page was about how AI should be used

**Class:** `visual-explainer-quality` (repeat; earlier entries 2026-12-16, 2026-12-23 and 2026-12-24)

**What I did:** For the refactor of `data/career/visuals/ai-dev-efficiency.html`, I started a scan of every session log so that each section could rest on past work.

**Your correction:** 「也不用按照我目前的来讲，主要用来表达我多会用ai，可以是我的想法但还没做过的」「之后会这样做也行」

**Proposed change:** None to AGENTS.md. Add to the same future visual-explainer skill: pages about skill or judgement may lead with the owner's ideas and planned methods. Tag them 会这样做, separate from 已做, and never attach made-up numbers.

**Enforcement level:** docs — a judgment call. Saved in the `interview-page-depth` memory for now.

**Status:** pending

## 2026-12-24 — Shared agent docs kept inside `.claude/`

**Class:** `agent-docs-location`

**What I did:** Treated `.claude/docs/` in the work workspace as the home for on-demand agent guides, and offered to add only two lines to its `AGENTS.md`.

**Your correction:** 「别写 .claude/docs/ ，应该做在 root 里的 docs/ 让codex / 其他ai也能读取」

**Proposed change:** None to this repo's AGENTS.md; its guides already live in root `docs/`. Applied in the work workspace on your direct request: guides moved to `docs/agent-guides/`, and its `AGENTS.md` now states the location rule.

**Enforcement level:** docs — first occurrence. If it repeats, a check that fails when `.claude/docs/` exists.

**Status:** pending

## 2026-12-24 — Five explainers far below the accepted page

**Class:** `visual-explainer-quality` (repeat; earlier entries 2026-12-16, 2026-12-23 and 2026-12-24)

**What I did:** Built five interview explainers through parallel agents. The brief told them not to copy an existing layout and only asked for an overflow check. The pages had no real diagrams or art, read as buttons and text boxes, led with code gaps, and I delivered them without looking at any of them.

**Your correction:** 「这几个都做的很差，参考e2e testing的」

**Proposed change:** None to AGENTS.md. For interview explainers, `data/career/visuals/e2e-testing.html` is the reference for structure and visual density. Screenshot every page and compare it with the reference before delivery; an overflow check is not a quality check.

**Enforcement level:** memory — repeat. Next step is a visual-explainer skill that carries the reference and the screenshot gate.

**Status:** pending

## 2026-12-24 — Interview drafts credited bug discovery to the owner

**Class:** `unconfirmed-claim`

**What I did:** Interview answers said the owner found the fee-split bug ("I caught it myself"), marked only with a confirm note.

**Your correction:** 「一般上bug都是qa发现的」

**Proposed change:** None to AGENTS.md. In interview answers, do not say the owner found a bug unless the work ledger or the owner confirms that case.

**Enforcement level:** memory — first occurrence.

**Status:** pending

## 2026-12-24 — Asked for interview examples the owner had already given

**Class:** `search-before-asking` (repeat of an existing memory rule)

**What I did:** Said the deadline and disagreement questions had no real example and asked the owner, without reading the story bank, which records the owner's 2026-11-25 answer (use the bulk-payment scope story). Also left the biggest-achievement result as unknown without checking the work repo docs.

**Your correction:** 「我之前不是回答过类似的吗？」

**Proposed change:** None to AGENTS.md. Search `data/career/` and the work repo docs before marking a career fact as missing.

**Enforcement level:** memory — repeat.

**Status:** pending

## 2026-12-25 — XHS search went to the phone instead of the web (repeat)

**Class:** `tool-route` (repeat of memory rule "XHS research: web first", social-lab P111)

**What I did:** After the `xhs` CLI had no cookie, drove the owner's phone for a read-only search without trying a web route, then waited on other phone jobs.

**Your correction:** 「用web看啊」

**Proposed change:** None to AGENTS.md. The working route is the logged-in Chrome profile `~/.xhs-web-profile` on rednote.com (the one `social-lab/scripts/xhs_web.mjs` uses). The plain Playwright browser is blocked with "IP at risk".

**Enforcement level:** memory — repeat.

**Status:** pending

## 2026-12-25 — "Sync" must cover every project in config/projects.yaml

**Class:** `scope-gap`

**What I did:** Asked to "git pull + push", I synced only personal-os and its submodules, skipping the sibling projects registered in `config/projects.yaml`.

**Your correction:** 「include all projects」「每次说同步时也要看这个 projects.yaml 里的」「有新的 repo 也是要 pull 下来的」

**Proposed change:** In the sync flow (repo-orchestrator skill / docs/commands.md), whenever the owner says sync / pull / push, read `config/projects.yaml` and, for every `kind: own` project: clone it if its `path` is missing locally (remote: `github.com/KelvinYou/<name>`), otherwise `pull --rebase --autostash` and `push`. Then commit the parent's submodule pointer bumps as separate atomic commits.

**Enforcement level:** skill/doc.

**Status:** pending

---

### 2026-12-25: log every correction, silent edits included

**Class:** `process` (extends "log corrections as pitfalls", 2026-12-23)

**What I did:** Logged stated complaints on the noodle post, but had no rule for edits the owner makes directly to a draft.

**Your correction:** 「我每次修正都记录，确保越来越了解我的preference」

**Proposed change:** None to AGENTS.md. When the owner returns an edited draft, compare it with mine and record the preference in the same turn: wording in social-lab `data/posts/gr-goals.md` 语句记录, layout in `docs/gr-page-spec.md`, mistakes in `PITFALLS.md`.

**Enforcement level:** memory + text.

**Status:** pending

## 2026-12-25 — Opened a private repository URL in the work Chrome profile

**Class:** `browser-profile-selection`

**What I did:** Opened the private Social Lab GitHub branches URL in the active work-managed Chrome profile before checking which profile was in use. Then switched to the personal Kelvin profile and completed the branch rename there.

**Your correction:** 「记录起来以后要操作我personal的chrome来做private事情，保证下次不会再犯」

**Proposed change:** Recorded the owner's preference in `data/reference/preferences.md` under Browser profiles. For private browser tasks, verify the active profile is personal Kelvin before opening the URL, signing in, or entering private information. Switch profiles first when the current profile is managed by work.

**Enforcement level:** Browser preflight in the recorded owner preferences. The active Chrome profile is a runtime UI state, so a repository test cannot verify it.

**Status:** pending

## 2026-12-25 — The cooking-oil comparison omitted the Tier List

**Class:** `missing-deliverable`

**What I did:** The comparison draft showed prices and a saturated-fat chart but omitted the Tier List before review.

**Your correction:** 「tier list不见了，记录pitfall」「是什么类型的油也改记录，tier list要用标准来计算」「区分saturated fat，unsaturated，tran fat」

**Target:** Social Lab `PITFALLS.md` P136. Before showing a comparison draft, check that its Tier List follows the cover and uses the named category-specific standard when requested. For oil comparisons, identify each oil type or blend and distinguish saturated, cis-unsaturated and trans fat.

**Enforcement level:** Recorded under P136 as requested. Confirm the Tier List on the rendered draft, in addition to the existing publish-time filename check.

**Status:** pending

## 2026-12-25 — Sugar shown as one total, and explainer pages without pictures

**Class:** `missing-deliverable`

**What I did:** The chocolate malt draft ranked total sugar only, had text-row explainer pages, and no page for a reader's own situation.

**Your correction:** 「适量做点virtualize」「糖需要分蔗糖代糖乳糖等」「看看怎么优化才能帮到需要的人」

**Target:** Social Lab `PITFALLS.md` P140 (repeat of P89 and P118).

**Enforcement level:** `maltose` added to `research_sync.py` and the nutrition schema; the rest is a reading check.

**Status:** pending

## 2026-12-25 — Answered a topic comparison with opinion instead of searching XHS

**Class:** `unverified-claim`

**What I did:** Asked whether a tech account would go viral more easily than the nutrition one, I gave a judgement and topic suggestions without an XHS search.

**Your correction:** 「不用觉得，直接用xhs web去搜索对比看看就懂」

**Target:** Social Lab `PITFALLS.md` P149 (repeat of P111).

**Enforcement level:** text rule only.

**Status:** pending

## 2026-12-25 — Profile images for the career account looked like AI art

**Class:** `design-mismatch`

**What I did:** Reused the nutrition account's cinematic mascot style (visor, glow, coin stacks) for the GR 打工笔记 avatar and background.

**Your correction:** 「再换个看起来比较专业的头像，背景也太ai感觉了，带入一些真的 理财，职场 打工 上班 的样式」

**Target:** Social Lab `PITFALLS.md` P150.

**Enforcement level:** text rule only.

**Status:** pending

## 2026-12-25 — Collage cover followed the style but had no strong design

**Class:** `design-mismatch`

**What I did:** Put the approved cat and colours into the old cover layout with plain blocks and system type.

**Your correction:** 「不够fancy，设计感不够强，需要设计感很强的」

**Target:** Social Lab `PITFALLS.md` P151.

**Enforcement level:** text rule only.

**Status:** pending

## 2026-12-26: XHS runs on web only

**Your correction:** 「之后所有都跑web，不再跑mobile」

**Target:** Social Lab `AGENTS.md` (phone publish / collect / reply flows) and the XHS skills that call them.

**Enforcement level:** text rule only; no test blocks the phone commands.

**Status:** applied to Social Lab `AGENTS.md`; skills not yet updated

## 2026-12-26: AGENTS.md stays short

**Your correction:** 「之后我的agents.md 都不要有一大堆东西，我只要干净的，把资料都放到docs folder当中，有需要时才去读」

**Target:** every repo's `AGENTS.md`.

**Enforcement level:** text rule only.

**Status:** applied to Social Lab and Game Script Lab; other repos not yet checked.

## 2026-12-26 — Commit and push scope omitted registered projects

**Class:** `repository-scope`

**What I did:** Committed and pushed the Personal-OS checkout in GitHub Desktop without checking the registered projects or independent private data repositories.

**Your correction:** 「all repo & projects, record pitfall」

**Target:** `.agents/skills/git-commit/SKILL.md`. Proposed wording: “For an all-repositories or all-projects commit and push, inventory Personal-OS, its initialized submodules, its independent private data repo, and the owner’s repositories in `config/projects.yaml`, including separately registered data repos. Verify the result for each checkout and report unavailable paths.”

**Enforcement level:** Skill instruction for interpreting the requested scope. A registry-driven inventory can verify coverage once the scope is selected.

**Status:** pending

## 2026-12-26 — TFT Ranked should review before each requeue

**What I did:** Ended the previous task after the first Ranked queue started.

**Your correction:** 「你每次玩完后，都看这把有什么问题，修复完就开下一把rank」

**Target:** `../game-script-lab/games/teamfight-tactics/README.md`. Proposed wording: “For an ongoing Ranked run, review the completed match, fix reproducible defects, and pass the tests before requeueing.”

**Enforcement level:** Code and regression tests gate requeueing on a completed match, a ready review, and a passing test run.

**Status:** pending

## 2026-12-26 — Restart TFT when the Ranked lobby reports Player already in game

**What I did:** Identified the disabled Start button after a recorded result. The owner restarted the TFT client.

**Your correction:** 「我重开了游戏，不确定是不是什么原因卡住了，记录起来之后遇到这个情况这样做」

**Target:** `../game-script-lab/games/teamfight-tactics/PITFALLS.md` P105, linked from the TFT README. Verify the previous result and the lobby error, restart the client once, then handle any reconnect screen and confirm queue or match progress.

**Enforcement level:** Manual recovery documented with its observed result. The root cause remains unconfirmed, and restarting during an active match can interrupt play.

**Status:** applied to the TFT troubleshooting notes as requested.

## 2026-12-27 — Route TFT Ranked requests to Game Script Lab

**What I did:** Looked for a native Mac TFT client and asked which device the owner was playing on. The project registry and prior Ranked notes already pointed to Game Script Lab's Android runner.

**Your correction:** 「看game script，下次别再犯」

**Target:** `config/projects.yaml`, in the existing `game-script-lab` entry. Proposed wording: “TFT and Ranked follow-ups use the Android runner under `games/teamfight-tactics/`. Read its README and check the current supervisor and last match report before deciding how to resume.”

**Enforcement level:** Project registry routing. A local check can confirm runner availability after the checkout is selected, while routing a chat request to that checkout depends on interpreting the game and prior session context.

**Status:** pending

## 2026-12-27 — Interview pages read as fake and blog-like

**What I did:** Proposed story-style headlines and kept AI cartoon illustrations for the interview explainer pages.

**Your correction:** 「目前这些html我看着觉得很假，而且标题都不是直奔主题，像blog的感觉」「这里的每一个我都要让interviewer直接觉得我很强的感觉」

**Target:** interview pages under `data/career/visuals/`. Headings name the topic, each section opens with the strongest verifiable result, then ownership and facts; gaps go last. No cartoon illustrations or slogan lines.

**Enforcement level:** Agent memory (`feedback_interview_page_depth.md`). Tone and strength are judgment calls, so no automatic check.

**Follow-up the same day:** plain tables were 太难看; then 「很多页面都有各种卡通图，我觉得没必要的，我需要更能一眼看懂的visualize，而不是摆设」「重新全部梳理一遍」. A visual must carry the explanation by itself (flow, lanes, comparison, chart, real screenshot).

**Status:** applied to all 23 pages.

## 2026-12-28 — XHS reply drafts sounded odd or sarcastic

**What I did:** Closed replies with an either/or question, 「喜欢就继续吃」, and a question back about a brand I had not looked up.

**Your correction:** 「这些反问太奇怪了」「这句听着也很嘲讽」「这个留言的correction也是需要记录下来方便知道问题，让留言越来越专业越来越好」

**Target:** social-lab `docs/rules.md` and the 「回复修改记录」 table in `data/posts/brand-gr-antiinflammatory.md`: read before drafting, one new row per owner edit.

**Enforcement level:** Text rule (social-lab P185). Tone is a judgment call; the owner approves every reply.

**Status:** applied in social-lab.

## 2026-12-28 — Three XHS accounts were published in different ways

**What I did:** GR 营养笔记 was published by script; for GR 打工笔记 and 小云很爱吃 a window opened and the owner had to press 发布. Replies and likes opened a window too.

**Your correction:** 「之后确认发布了你就自己发，不需要我确认」「留言 / 点赞 / 发布 任何操作都直接走headless，除非真的需要我来操作才show出来比如扫码」

**Target:** social-lab `scripts/lib/xhs_profile.mjs` (`openSession()`), every `xhs_web_*.mjs` that sends, `docs/web.md`, `docs/rules.md`.

**Enforcement level:** Code and tests (social-lab P187): only the login script may show a window; every account needs the recorded approval before publishing.

**Status:** applied in social-lab.

## 2026-12-28 — Shared career pages mentioned game bots

**What I did:** `share/ai-automation-map.html` listed game bots under side projects, with a Game Script Lab card.

**Your correction:** 「任何game bot相关的东西别提」

**Target:** `data/career/visuals/build_index.py` `BANNED`: `game(s)`, `游戏` and `2048` now fail the check on `share/`.

**Enforcement level:** Code. The index build fails if a shared page mentions them.

**Status:** applied.

## 2026-12-28 — AI output quality page read like a blog (repeat)

**What I did:** `share/ai-output-quality.html` was titled 怎样确保 AI 做对、不出事, used sayings as section claims and closed each section with a slogan.

**Your correction:** 「这篇写的也很像blog，改成对标题怎样控制ai output quality」

**Target:** `data/career/visuals/share/ai-output-quality.html`, `build_index.py`, `talk/ai-output-quality.md`.

**Enforcement level:** Text rule (memory `interview-page-depth`). Tone is a judgment call.

**Status:** applied to this page; other pages in `share/` still have closing slogan lines.

## 2026-12-28 — Bulk payment demo looked too simple

**What I did:** the clickable demo in `share/bulk-payment.html` was a plain table with buttons, and the steps were a text table.

**Your correction:** 「prototype看着很蠢，优化」 and 「需要一些flow来表达整个东西怎样works的」

**Target:** `data/career/visuals/share/bulk-payment.html`.

**Enforcement level:** Text rule (memory `interview-page-depth`). Visual quality is a judgment call.

**Status:** applied to this page.

## 2026-12-28 — AI rules and cost page read like a blog (repeat)

**What I did:** `share/ai-working-principles.html` used sayings as section claims, closed sections with a slogan, and had an unclear button label ("Start lighter").

**Your correction:** 「这篇读着像blog而不是note，看看如何优化」 and 「start lighter是什么意思？」

**Target:** `data/career/visuals/share/ai-working-principles.html`, `talk/ai-working-principles.md`, `build_index.py`.

**Enforcement level:** Code for closing slogans: the index build fails if a page outside `SLOGANS_LEFT` has `class="take"` (proved on the old version of this page). Claim wording stays a text rule (memory `interview-page-depth`), because tone is a judgment call.

**Status:** applied to this page; nine pages remain in `SLOGANS_LEFT`.

## 2026-12-28 — E2E page claimed a human review that did not happen, and read like a blog (repeat)

**What I did:** `share/e2e-testing.html` and its talk notes said a person reviews the AI-written scripts, steps and checks. Each section also had a claim line and an intro paragraph, like an article.

**Your correction:** 「I didnt review the code, I only review the output video」 and 「it looks like a blogs instead of a notes, refactor it into a better one」

**Target:** `data/career/visuals/share/e2e-testing.html`, `talk/e2e-testing.md`, `build_index.py`. Proposed rule for the career pages: never write that the owner reviewed something unless the owner confirmed it; pages are notes (heading, then a table, diagram or bullets), without claim lines or intro paragraphs.

**Enforcement level:** Text rule (memory `interview-page-depth`). A script cannot know what the owner really reviewed. Missing `.claim` and `.lead` lines could be checked in `build_index.py` once the other pages are converted.

**Status:** applied to this page; the rule for other pages is pending.

## 2026-12-29 — LLM reliability page was hard to follow

**What I did:** `share/llm-reliability.html` opened with abstract principles, had 12 sections, mixed two projects, and used terms such as agreement and neutral before explaining them.

**Your correction:** 「这个我依然很难读懂，参考看看其他页面更好读懂的来重新design一般，做好理解的flow，出图用codex等的方式」

**Target:** `data/career/visuals/share/llm-reliability.html`, `talk/llm-reliability.md`. Proposed rule: explain a concept page through one real example from start to end, define each term where it is first used, and keep the rest in closed blocks. Codex images are fine when they show the mechanism.

**Enforcement level:** Text rule (memory `interview-page-depth`). Whether a page is easy to follow is a judgment call.

**Status:** applied to this page.

## 2026-12-29 — Bug section diagrams were hard to read

**What I did:** drew each bug in `share/bulk-payment.html` as two rows of three process boxes (before and after).

**Your correction:** 「Bugs I fixed 的样式依然很难看懂」

**Target:** feature pages in `data/career/visuals/share/`. Proposed rule: show a bug as the screen the user sees, before and after side by side, with real-looking rows and the wrong value in red; no process-box chains.

**Enforcement level:** Text rule (memory `interview-page-depth`).

**Status:** applied to this page; `lucky-draw.html` not changed.

## 2026-12-29 — AI quality page explained checking, not controlling

**What I did:** `share/ai-output-quality.html` was mostly gates, payment safety and test results. It barely covered what happens before and while the AI writes.

**Your correction:** 「我为啥觉得没有提到我要的重点，比如怎样去control他的quality」

**Target:** method pages in `data/career/visuals/share/`. Proposed rule: a "how to control X" page first defines X, then walks through the method in order (before, during, after, preventing repeats). Side topics such as AI permissions go in closed blocks.

**Enforcement level:** Text rule (memory `interview-page-depth`). Whether a page answers its title is a judgment call.

**Status:** applied to this page.

## 2026-12-29 — AI quality page: weak flow diagram, no record of mistakes (repeat)

**What I did:** used a five-box strip and a five-box loop as the main diagrams. Section 5 did not say where corrections and pitfalls are recorded.

**Your correction:** 「visualization太差，flow表达的不够清楚」「5. Prevent repeats 记录pitfalls / corrections呢」

**Target:** method pages in `data/career/visuals/share/`. Proposed rule: the main diagram uses role lanes and stage bands, and shows where each mistake is stopped and where it goes back. Same rule as the 2026-12-28 note that an 8-box flow is too simple.

**Enforcement level:** Text rule (memory `interview-page-depth`).

**Status:** applied to this page.

## 2026-12-29 — GR 打工笔记 topics were all pay and labour law

**What I did:** suggested labour law, free courses and retrenchment as the top 3 topics for GR 打工笔记.

**Your correction:** 「换一批，广一点，不用一定要围绕着钱/ot，这个留给hr」

**Target:** topic picks for the XHS accounts. Proposed rule: pay, OT and labour-law topics go to the HR account; GR 打工笔记 covers wider working life. `brand-dagong.md` still says about 60% pay and savings.

**Enforcement level:** Text rule (memory `project_dagong_account`).

**Status:** pending; brand file not changed.

## 2026-12-29 — AI quality page showed a full prompt the owner does not use

**What I did:** section 1 presented a 30-line prompt template (files, tests, limits, output format) as how the owner briefs the AI.

**Your correction:** 「我一般不会丢整个full prompt的，这样会限制强大的ai model发挥」

**Target:** AI-use pages in `data/career/visuals/share/`. Proposed rule: show a short opening message (goal, original sources, hard limit, where to stop) and leave the method to the AI. Never present a long template as the owner's practice. Examples of messages come from the owner's real text, with an English version.

**Enforcement level:** Text rule (memory `interview-page-depth`). Whether a prompt matches the owner's habit is a judgment call.

**Status:** applied to this page.

## 2026-12-29 — PM question example had no suggestion

**What I did:** the example question gave options only.

**Your correction:** 「这边我一般会加个建议的」「然后 + evidence，比如prd里section xx 字段xxx」「你先参考我真实的题目」

**Target:** PM questions on pages and in drafts. Proposed rule: options, evidence (PRD section, field, quote; current behaviour), then a suggestion with a short reason.

**Enforcement level:** Text rule (memory `interview-page-depth`). Wording is a judgment call.

**Status:** applied to this page.

## 2026-12-30 — LLM reliability page read as a list of current gaps

**What I did:** the page showed the current project, its past mistakes and a "what is missing" table.

**Your correction:** 「用最best的设计去设计就好，不用写明错误，这个主要表达我自己的design，而不是现有的和现有的问题」

**Target:** design pages in `data/career/visuals/share/`. Proposed rule: show the best design; turn a real mistake into a design rule; keep one line saying it is a design and parts are built; put built-or-not in the last table of the matching `talk/*.md`.

**Enforcement level:** Text rule (memory `interview-page-depth`). Whether a page reads as a design is a judgment call.

**Status:** applied to this page.

## 2026-12-30 — Cross-currency page did not follow the KYT model (repeat)

**What I did:** the page was rows of boxes, buttons, cards and tables, all with the same weight. Repeat of the 2026-12-28 bulk payment feedback on a table-with-buttons demo.

**Your correction:** 「这份呈现太笨了，参考看看kyt的」

**Target:** pages in `data/career/visuals/share/`. Proposed rule: follow `kyt-case-management.html`: one short diagram, one working screen with one strong graphic where the reader makes the hard decision, before/after screens, then a few tables; everything else in closed blocks.

**Enforcement level:** Text rule (memory `interview-page-depth`). Whether a demo shows the hard part is a judgment call.

**Status:** applied to this page.

## 2026-12-30 — Lucky draw admin demo was a page of form fields (repeat)

**What I did:** the admin demo showed every field of every prize at once, with a Save button that went live immediately. My first redraft kept that layout and only styled it. Repeat of the "tables with buttons" feedback on bulk payment and cross-currency.

**Your correction:** 「太丑了」, then 「按最best practice的操作系统来，这个方案其实很土」

**Target:** admin demos in `data/career/visuals/share/`. Proposed rule: start from how a mature operations console works (read-only list, edit in a side panel, draft separate from live, before/after review with checks, version history), then style it.

**Enforcement level:** Text rule (memory `interview-page-depth`). Whether a screen follows it is a judgment call.

**Status:** applied to this page.

## 2026-12-30 — Shared skill change started in personal-os instead of agent-toolkit

**Class:** `shared-skill-toolkit-first`

**What I did:** started adding the new diagram features directly in `scripts/diagram/`, while the shared copy lives in `~/Documents/dev/agent-toolkit`.

**Your correction:** 「用agentic toolkit里fetch最新的来加」, 「然后再同步过来」, 「以后都用这个规矩」

**Proposed AGENTS.md change:** none. The rule sits in the diagram-flow skill ("Changing the kit") and in `scripts/sync_toolkit.py`: update agent-toolkit, change it there, then sync. For skills outside that script (contract-guardian, design-doc, git-commit, repo-orchestrator) it is a text rule in memory `shared-skills-toolkit-first`.

**Enforcement level:** test. `tests/test_sync_toolkit.py` fails when a shared diagram file differs from agent-toolkit. Without a toolkit checkout it prints a warning that nothing was compared. Files with personal-os wording (SKILL.md, evals) stay a text rule.

**Note:** `scripts/diagram/interactive/check-page.mjs` is the promoted overlap check that the 2026-12-16 entry proposed.

**Status:** applied; pending review

## 2026-12-30 — LinkedIn draft was built on the owner's own story

**Class:** `linkedin-topic-not-self`

**What I did:** the owner picked a hot topic; I turned it into a first-person post about their repos and wrote three personal commitments for them.

**Your correction:** 「重新做篇关于分析别人热门话题的，别involve自己的先」

**Proposed AGENTS.md change:** none. Target: social-lab `data/posts/brand-kelvinyou-dev.md`: "LinkedIn: analyse the hot topic from outside; no first-person story unless the owner asks for one."

**Enforcement level:** docs. Whether a post is about the owner is a judgment call; memory `linkedin-hot-topic-analysis` holds it meanwhile.

**Status:** pending

- 2026-12-31 (social-lab GR 黑巧): owner: 「这个很不专业，没有按之前踩过的坑来做最优版本」. A draft was shown without the fixed house pages (Tier List, number_table) and without prereview. Logged as social-lab P203.

## 2026-12-31 — Social performance needs time-series diagrams

**What I did:** added a single-window account comparison and left most performance data in tables.

**Your correction:** 「我比较需要各种diagram来表达，比较容易看，比如day by day month by month之类的」

**Target:** `web/README.md` interface design. Proposed wording: when the owner reviews trends, show the relevant charts first and offer day and month views where the source data supports them.

**Enforcement level:** docs. The chart choice and useful time scales depend on the question and the available data.

**Status:** pending

## 2026-12-31 — Keep resolved script issues out of the game pitfall log

**What I did:** added TFT pitfall entries for the tablet layout and augment selection after implementing both fixes in the script.

**Your correction:** 「pitfall文件里面，如果已经用script解决了就不用记录了」

**Target:** `../game-script-lab/AGENTS.md`. Proposed wording: record unresolved pitfalls in the game's `PITFALLS.md`. When the script already handles the issue, keep regression coverage with the fix and omit a pitfall entry.

**Enforcement level:** repo guidance. Whether the script fully resolves an issue depends on the observed behavior and regression coverage.

**Status:** pending
