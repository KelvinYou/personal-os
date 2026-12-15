# Correction Queue — archive

Entries moved out of `pending.md` after review, each with its outcome appended
(`merged` / `reworded` / `rejected`) and, for `merged`/`reworded`, which AGENTS.md
section changed.

## 2026-10-04 — Diagnose corrected outputs for valuable systemic improvements

**Class:** `correction-process`

**What I did:** The first HTML update matched the web's icons but retained a different visual treatment. Subsequent refinement aligned the presentation and exposed conflicting guidance in the skill entry.

**Your correction:** "如果我prompt了一次，ai出来的result不对，就思考看看是什么原因，是不是docs不够清晰，skills可以改进，值得做成script来稳定输出等的思考，如果价值非常高，就提这个意见让我同意去优化。"

**Proposed AGENTS.md change:** Add the "Learn from Corrected Outputs" section: fix the current result, diagnose the cause, and propose a minimal systemic improvement for approval when the expected value is substantial; do not generalize every correction.

**Outcome:** merged — the user approved the exact wording proposed in the conversation with "加上". Added AGENTS.md § "Learn from Corrected Outputs". Existing pending corrections remain unreviewed.

## 2026-09-29 — Travel photography advice became a shooting assignment

**Class:** `travel-photo-scope`

**What I did:** I turned an interest in spontaneous travel photos into city-by-city capture and note-taking prompts that felt too deliberate.

**Your correction:** "我打算看到什么新奇就拍什么就好，没有必要刻意。只是想要你提供下需要提前准备的拍照的风格 / 动作等"

**Proposed AGENTS.md change:** None — this is a trip-specific preference. Keep the current personal-direction rule that travel need not produce content, and answer future photography questions at the level Kelvin requests.

**Status at capture:** pending

**Outcome (2026-10-07):** rejected — no global instruction change. This is a scenario-specific preference; data/reference/personal-direction.md already allows unstructured travel without a public artifact. Retain the synthetic regression case. The owner approved this disposition during the correction-queue review.

## 2026-10-02 — Suggested extending custom sync before checking official integration

**Class:** `official-integration-first`

**What I did:** I recommended automating the existing COROS sync pipeline without first checking whether an official integration could remove the need to maintain it.

**Your correction:** "coros已有自己的mcp，不需要我现在这套，看看如何使用"

**Proposed AGENTS.md change:** Before proposing extensions to a custom external-service integration, check whether an official connector or MCP already covers the required capabilities. Prefer reducing maintenance when it meets the owner's needs; verify data coverage before retiring existing consumers.

**Status at capture:** pending

**Outcome (2026-10-07):** reworded — approved by the owner on 2026-10-07. Added AGENTS.md § "Key Conventions": "Before extending a custom external-service integration, check whether an official connector or MCP meets the required capabilities. Verify coverage and affected consumers before retiring the existing integration." The COROS integration is implemented in docs/design/coros-official-mcp.md and its consumers; that document still marks real live-data acceptance as pending. Archiving this correction does not certify that acceptance. The owner approved this disposition during the correction-queue review.

## 2026-10-04 — Visual reference was reduced to material effects

**Class:** `design-bypass`

**What I did:** I described the requested Apple-inspired travel UI mainly through Liquid Glass effects and initially changed generated pages before recognizing that the user wanted the reusable skill updated.

**Your correction:** "我是说帮我把travel plan skill里的ui修改，让他以后都生成apple的那种UI，玻璃液态的高级感"; "不只是盲目用liquid glass就行，二十需要做的有高级感，让人看着很舒服的UI"

**Proposed AGENTS.md change:** For a reusable visual-design request, identify the requested owner (skill/template versus generated artifact) before editing. Translate style references into coherent hierarchy, typography, spacing, alignment, and visual acceptance criteria; decorative effects alone do not establish design quality.

**Status at capture:** pending

**Outcome (2026-10-07):** rejected — no additional AGENTS.md rule. The requested reusable guidance is implemented in docs/design-system.md and .agents/skills/travel-plan/SKILL.md with its shared references/assets. Actual visual verification remains required for each change; existing guidance alone does not prove execution compliance. The owner approved this disposition during the correction-queue review.

## 2026-10-04 — Restrained styling flattened consequential information

**Class:** `design-bypass`

**What I did:** The travel HTML used similar neutral panels for critical pre-departure actions and ordinary context; the initial restyle also treated day warnings as generic notes.

**Your correction:** "太单调了，先确认，再出发。这种应该放个warning换个颜色等证明她重要"; "边优化边打开来看"; "尽量不要纯字段看着很boring，需要让人一看就懂的感觉"

**Proposed AGENTS.md change:** When refining a generated UI, preserve semantic emphasis with visible labels, colour and concrete actions. Compose information for a reader instead of mirroring raw fields. Open the actual outputs during iteration and verify both dense content and priority warnings before reporting completion.

**Status at capture:** pending

**Outcome (2026-10-07):** rejected — no additional AGENTS.md rule. Semantic emphasis and reader composition are implemented in docs/design-system.md, .agents/skills/travel-plan/references/share-html.md and assets/share.css. Actual desktop/mobile inspection remains required for visual changes. The owner approved this disposition during the correction-queue review.

## 2026-10-06 — Travel deliverables should be HTML only

**Class:** `content-loss`

**What I did:** I maintained the trip in Markdown and synchronized companion HTML, following the travel-plan skill's source-plan convention.

**Your correction:** "以后都不需要md file，直接改到html里就行。顺便帮我把所有的travel里的md删掉"

**Proposed AGENTS.md change:** Travel itineraries in `data/travel/` use HTML as the sole content owner and deliverable. Create and revise the HTML directly; do not create or require a companion Markdown file unless Kelvin explicitly requests one. Retain verification, route/checklist consistency, and HTML validation requirements.

**Status at capture:** pending

**Session outcome:** Applied the owner's standing HTML-only preference and deleted all three Markdown files under `data/travel/` as explicitly requested. Existing HTML files were retained. The instruction change remains queued for review; AGENTS.md was not edited.

**Follow-up correction (same entry, 2026-10-06):** "看看是不是也需要更新到skill注明这点，还是只是你笨" — Recording a preference without updating its explicitly conflicting skill leaves the next session with the same obsolete workflow. The owner authorized updating the travel-plan skill; updated its direct HTML ownership, references, legacy template routing and validation instructions. The proposed AGENTS.md wording remains pending and was not merged.

**Later owner decision (2026-10-06):** "如果md files是需要的那就恢复md files". The owner reversed HTML-only retirement after learning that the Markdown held unique version history, provenance and re-verification tasks. Restore recoverable source records, retain the current HTML itinerary, and reinstate the two-artifact skill contract. The proposed HTML-only AGENTS.md wording above is superseded; this queue entry remains pending for human review. Do not infer that display-format preferences authorize discarding unique records.

**Recovery outcome (2026-10-06):** Restored Chongqing–Jiuzhaigou–Chengdu v29 from a temporary original and reapplied the verified-in-session v30 city-route changes; restored Shanghai v4 from a recorded full Write plus matching successful Edits (the unmatched Edit was confirmed failed in its tool result). Changsha's original was not found in checked backups/history; its Markdown was reconstructed from the retained HTML and explicitly marked incomplete for version history, source index and rechecks. All existing HTML deliverables were preserved. Skill/reference guidance now retains the Markdown record and synchronizes HTML; future retirement requires preserving unique records first.

**Approved workflow (2026-10-06):** The owner accepted deterministic Markdown-to-HTML generation ("可以，改上"). Markdown now owns trip content and records; script generates the main itinerary. The owner also said "我把酒店的html删了，以后都不需要这个". Keep lodging in the main page and retire independent hotel outputs/links. The earlier HTML-only proposal remains superseded and pending; no AGENTS.md instruction was merged.

**Icon convention (2026-10-06):** "html里别用emoji，统一用svg icons应该是lucide". Convert visible source markers to bundled Lucide SVG in generated HTML and retain text labels; keep Markdown markers for semantic validation. Updated the travel skill and retained legacy pages accordingly.

**Outcome (2026-10-07):** rejected — the HTML-only proposal was superseded by the owner's later approved workflow. Markdown owns content and records; scripts generate the main HTML, lodging remains in that page, and visible icons use bundled Lucide SVG. Record-preservation guidance is in .agents/skills/travel-plan/SKILL.md. Retain the recovery account and its explicitly incomplete Changsha history; this archive does not establish that missing history was recovered. The owner approved this disposition during the correction-queue review.

## 2026-10-01 — Restaurant search was restricted to the hotel street

**Class:** `restaurant-radius`

**What I did:** I treated nearby dining as limited to the hotel street and prioritised convenience over worthwhile local restaurants reachable by a short trip.

**Your correction:** "不一定要酒店楼下，可以是搭地铁到隔壁春熙路还是哪里都行"

**Proposed AGENTS.md change:** None — trip-specific scope clarification. For this trip, include worthwhile dining options reachable by a short walk, metro ride, or taxi ride, while keeping departure-day timing explicit.

**Status at capture:** pending

**Outcome (2026-10-07):** rejected — no global instruction change; this was a trip-specific dining scope clarification. The owner approved archiving it. This entry was previously embedded inside the pending-file template comment and has been extracted into a normal archive entry. No claim is made here that current private dining choices were independently reverified.

## 2026-11-04 — Office and home UI bypassed the design system's controls

**Class:** `design-bypass`

**What I did:** Generated office / office-collaboration / home UI with native `<select>`, `<input>`, `<textarea>`, hand-styled `<button>` and page-level hex palettes. The design system only said "reuse Select"; it had no NEVER rule for native controls, no Input/Textarea primitive, and `make design-check` only checked colour contrast, so nothing failed.

**Your correction:** "目前web里，感觉很多样式都没有按规范来，例如select。看看是design system漏掉了还是什么个事情，在office和home都是有这个问题" / "主要先确保每次生成的ui都严格根据规范"

**Proposed `ui-design-rules` skill change (Components section):**
- "NEVER write a native `<select>`, `<input>`, `<textarea>` or hand-styled `<button>` in `web/`; use `Select`, `Input` / `Textarea` (`components/ui/input.tsx`) and `Button` / `buttonClass()` (`components/ui/button.tsx`)."
- "NEVER restyle `.design-select-*` internals from page CSS; only width on the trigger is allowed."
- "NEVER add a hex colour to page CSS or a Tailwind `[#hex]` class; add a token to `globals.css`."
- "A standalone HTML page (e.g. `home-design/apartment.html`) must import the design tokens or be rewritten as React."
- "Before saying done, `make design-check` must pass; it now includes the `design_rules_check.py` ratchet."

**Already applied (code, not behavior wording):** `Input` / `Textarea` primitives, `buttonClass()`, office + office-collaboration + home-preview buttons migrated to `Button`, and `scripts/design_rules_check.py` with `scripts/design_rules_baseline.json` (194 baselined violations, new ones fail `make design-check` and `make test`). Remaining baseline: native buttons in office (chips, toggles, rows), 100 hex values in `office.css`, `apartment.html` controls, finance table inputs.

**Status at capture:** pending

**Outcome (2026-11-04):** accepted — the NEVER rules landed in `.agents/skills/ui-design-rules/SKILL.md` (Components section and the done-checklist). A `PreToolUse` / `PostToolUse` hook on Write|Edit in `.claude/settings.json` (`scripts/design_hook.sh`) injects the rules before a `web/` edit and reports ratchet failures right after it. The owner approved this in-session ("都做"). `apartment.html` is still on the baseline; it needs a separate decision (token stylesheet vs React).

## 2026-11-06 — Shared 3D style must be realized in presentation artwork

**Class:** `design-bypass`

**What I did:** Extracted a shared artifact style with a rounded matte 3D default,
but described generated illustrations as optional and added no explicit artwork
acceptance criterion. Claimed PPT would inherit the shared style without a trial
deck. Inspection of the first dtc-e2e overview PPT and its v2 found 12 slides each,
zero embedded media and zero picture elements; the contact sheet shows flat text
and shapes. This confirms the output mismatch, but does not establish which
instructions the generating session read.

**Your correction:** "我生成的第一版ppt没有3d图片的？规范没立对吗"

**Proposed AGENTS.md change:** none pending owner agreement on the smallest
source-level clarification. Proposed shared-style wording: "When the shared 3D
style applies, include actual topic-relevant rounded matte 3D artwork on the cover
and representative mechanism/explanation pages. Text, tables and charts can remain
editable and flat; they do not replace the required artwork. A deck with zero 3D
artwork does not pass shared-style acceptance unless explicitly overridden by the
owner or a supplied template." The shared guide would require checking visible
artwork, and the PPT adapter would describe editable text plus image assets.
No instruction changes or PPT regeneration were applied in this review.

**Status at capture:** pending

**Outcome (2026-11-06):** accepted — the owner approved the proposed definition
with "做". Applied the requirement in `data/reference/artifact-style.md`,
`docs/artifact-design-guide.md` and `docs/presentation-guide.md`: actual 3D artwork
on the cover and main mechanism/explanation pages, combined with editable text and
diagrams; zero-artwork drafts fail the selected style unless explicitly overridden.
Production notes must identify artwork pages/assets, and rendered output must be
visually checked. Existing AGENTS.md routing already loads these owners, so no
additional AGENTS.md wording was needed. No PPT regeneration was requested or
performed as part of this specification update.

## 2026-10-08 — Keep grocery cost presentation simple

**Class:** `over-detailed-output`

**What I did:** Expanded a grocery-cost update into detailed tables, scenarios,
price bases and repeated accounting explanations.

**Your correction:** "不需要那么specific吧，直接写 xxx - xxx 就行"

**Proposed AGENTS.md change:** none — apply the requested item - quantity - cost
format to this checklist; do not generalize a local formatting preference yet.

**Status at capture:** pending

**Outcome (2026-11-16):** accepted — owner approved the queue in bulk with "corrections pending里都approve". No AGENTS.md change, as proposed (local formatting preference).

## 2026-10-08 — Preserve existing tables during targeted content updates

**Class:** `content-loss`

**What I did:** Replaced the full nutrient table with a five-row check and
changed meal/grocery presentation while implementing the nutrient update.

**Your correction:** "我的nutrient表怎么不见了，食物也按之前的格式来，别瞎改"

**Proposed AGENTS.md change:** "For targeted updates to an existing document,
preserve its tables, section coverage and presentation unless the user explicitly
requests a structural change. Scope a request to simplify one part to that part."

**Status at capture:** pending

**Outcome (2026-11-16):** merged — owner approved in bulk. Added to AGENTS.md § AI Agent Collaboration Notes.

## 2026-10-09 — Cover composed backtest strategies before concluding

**Class:** `scope-truncation`

**What I did:** Reported only AI overall versus hold and technical rows, omitting
available momentum allocator and hybrid results from a broad comparison.

**Your correction:** "为什么会漏掉**动量配置器**？如果是skill的缺陷，把skill给优化掉"

**Proposed AGENTS.md change:** none — keep the scoped fix in quant-backtest-review:
establish comparison scope and report allocator, AI and hybrid attribution separately.
The user authorized the skill improvement; no AGENTS.md edit is proposed.

**Status at capture:** pending

**Outcome (2026-11-16):** accepted — owner approved in bulk. No AGENTS.md change, as proposed; the fix stays in quant-backtest-review.


## 2026-10-09 — Search the confirmed hotel requirements before narrowing the shortlist

**Class:** `scope-truncation`

**What I did:** Rechecked a limited existing shortlist and stopped the expanded-budget search with incomplete Rayfont evidence, instead of browsing a dated, filtered station-area search and inspecting nearby candidates individually.

**Your correction:** "按需求search过，一个一个看"

**Proposed AGENTS.md change:** none — the travel-plan hotel workflow already requires search coverage and individual room-offer verification; correct execution and preserve the evidence without adding another rule.

**Status at capture:** pending

**Outcome (2026-11-16):** accepted — owner approved in bulk. No AGENTS.md change, as proposed; travel-plan workflow already covers it.

## 2026-10-27 — Apply design-system reuse to standalone UI artifacts

**Class:** `design-bypass`

**What I did:** Generated a standalone HTML media comparison outside the repo
through Python/shell with independent CSS instead of reusing the current design
implementation. Existing interface guidance was sufficient but was not followed.

**Your correction:** "html没有复用到design system这是个问题，需要看看这个repo怎样优化才能保证每次生成的html / ui都会用design system"

**Proposed AGENTS.md change:** none at this stage — existing UI guidance already
requires reuse. Review `docs/design/ui-artifact-enforcement.md` for a minimal
builder, content/provenance checker and runtime-verified delivery integration.
Any later behavioral wording or hook change requires owner agreement; do not
claim arbitrary external writes are automatically covered.

**Status at capture:** pending

**Outcome (2026-11-16):** accepted — owner approved in bulk. No AGENTS.md change, as proposed; `make ui-build` / `make ui-check` already enforce reuse. Hook gap remains open in enforcement.md.

## 2026-10-27 — Execute authorized work before claiming it is underway

**Class:** `claimed-not-executed`

**What I did:** Ended a turn saying I was now re-editing the video without
starting an editing tool or rendering a new artifact. The owner had to ask again.

**Your correction:** "你有在剪吗"

**Proposed AGENTS.md change:** none — the existing action, persistence and honest
progress requirements already cover this. Correct execution rather than add a
new rule. A new video was actually rendered and technically checked before this
entry was appended; subjective approval is still pending.

**Status at capture:** pending

**Outcome (2026-11-16):** accepted — owner approved in bulk. No AGENTS.md change, as proposed.

## 2026-10-28 — Ask for image style and archive generated images together

**Class:** `image-workflow`

**What I did:** Used the built-in image tool's default output directory initially, and the owner subsequently established a common repository destination and a style-selection workflow for future image requests.

**Your correction:** "记录这个规范，让ai记得以后generate image时都问要卡通3d还是抽象编辑，然后记录到 data/reference/photo-editing 里"

**Proposed AGENTS.md change:** "For image generation requests, read `data/reference/photo-editing/STYLE-PREFERENCES.md` if present. Ask whether the owner wants cartoon 3D or abstract editorial before generating when the style is unspecified. If the current request or ongoing task already specifies a style or requests both, proceed without asking again. Honor other explicit image instructions. Save all generated variants and revisions under `data/reference/photo-editing/<YYYY-MM-DD>-<subject>/`, preserve source inputs, and link the saved outputs when delivering."

**Status at capture:** pending

**Outcome (2026-11-16):** merged — owner approved in bulk. Added to AGENTS.md § AI Agent Collaboration Notes.

The owner-requested workflow is recorded in the private preference file now. The proposed global routing rule has not been merged into AGENTS.md; it remains subject to the Correction Queue review process.

## 2026-11-05 — Social post copy and image text use Malaysian colloquial wording

**Class:** `post-conventions`

**What I did:** Wrote the DuitNow and double-11 captions in neutral Mandarin, then an over-stuffed slang version that the owner called forced.

**Your correction:** "也是没马来西亚口语的文案。以后每个post都需要有马来西亚slang的文案，图片也同理"

**Proposed AGENTS.md change:** "Write every social post's title, caption, pinned comment and in-image text in moderate Malaysian Chinese colloquial wording (e.g. scan, e-wallet, lah/leh used sparingly). Slang must not alter verified facts or disclaimers." Currently kept in agent memory only; not merged.

**Status at capture:** pending

**Outcome (2026-11-16):** merged — owner approved in bulk. Added to AGENTS.md § AI Agent Collaboration Notes.

## 2026-11-05 — Pinned comments solicit the next post topic

**Class:** `post-conventions`

**What I did:** Used a policy-opinion A/B poll as the double-11 pinned comment,
instead of following the established DuitNow format asking what to explain next.

**Your correction:** "我的publish里面，定义的置顶评论问题永远是下一篇要看什么 而不是random问题"

**Proposed AGENTS.md change:** "Every social post's publish.txt pinned comment
must ask which topic readers want covered in the next post. Follow the established
next-topic A/B format when applicable; do not substitute an opinion poll or an
unrelated engagement question. Keep the pinned-comment draft in post.md aligned."

**Status at capture:** pending

**Outcome (2026-11-16):** merged — owner approved in bulk. Added to AGENTS.md § AI Agent Collaboration Notes; enforcement.md row updated.

Corrected the current double-11 publish.txt and post.md. The proposed instruction
has not been merged into AGENTS.md.

## 2026-11-16 — Stop appending "three next steps" during research conversations

**Class:** `unwanted-closer`

**What I did:** Ended every reply in a multi-turn research discussion (part-time work, expense/nutrition logging, bank APIs, Gmail) with a "three next steps" block, including steps that pushed toward building while the owner was only researching.

**Your correction:** "我目前主要先做调研，不是要马上开发，别一直叫我接下来3步"

**Proposed AGENTS.md change:** extend the exceptions of "Give Three Next Steps When Wrapping Up": skip it when the conversation is exploratory or research-only, or when the owner has said they are not ready to act; offer next steps only when asked or when a concrete action is pending.

**Enforcement level:** docs — a judgment call about conversation mode, not mechanically detectable; no lint or hook can tell research from execution.

**Status at capture:** pending

**Outcome (2026-11-16):** merged — owner approved in bulk. Extended the exceptions of AGENTS.md § "Give Three Next Steps When Wrapping Up".

## 2026-12-11 — Social posts: evidence-first, per-platform signals, answerable pinned comment

**Class:** social-post-rules

**What I did:** Started drafting the first kelvinyou.dev post with the 2026-11-08 `social-post` rules (fixed AI 3D template, monthly-contact gate, saves as the success measure, next-topic A/B pinned comment).

**Your correction:** "先online做deep research我目前的social post skill给的output实际没有" → after the research report, "全改" (apply the new rules to every account).

**Applied directly (owner-approved):** `.agents/skills/social-post/SKILL.md`, `docs/social-post-visual-guide.md`, `docs/agent-protocol.md` pinned-comment rule, `scripts/lib/content_pipeline.py` gate message and 5–9 page range. Evidence: `reports/Social post skill effectiveness.md`.

**Proposed AGENTS.md change:** Read-Before line → "Social posts → Malaysian Chinese colloquial wording; pinned comment asks one concrete question readers can answer".

**Enforcement level:** docs — the pinned comment's quality is a judgment call; `content_pipeline.py` already enforces the hard gate and page range.

**Status at capture:** pending

**Outcome (2026-12-11):** merged — owner approved ("1 2 都做"). Updated the Read-Before line in AGENTS.md; `lab.yaml` now records one publication per platform.

## 2026-11-24 — Use the owner’s preferred profile photo

**Class:** preferred-profile-photo

**What I did:** Recommended leaving the Experian photo field blank after reviewing the old portfolio portrait.

**Your correction:** "我的任何头像 + portfolio + 以后apply用的头像都用这个的。比较smart"

**Proposed AGENTS.md change:** When selecting a personal avatar or job application photo, use the owner’s preferred portrait recorded in `data/career/application-profile.md`.

**Enforcement level:** docs — Photo fields vary across services. The application profile records the current asset and the portfolio references it directly.

**Status at capture:** pending

**Outcome (2026-12-13):** merged — owner approved in bulk (2026-12-13). Added to docs/agent-protocol.md § Collaboration Notes (preferred portrait).

## 2026-12-01 — Leave changes uncommitted unless asked to commit

**Class:** commit-without-request

**What I did:** After optimizing interview-cue, I committed the work as two local commits because the plan I proposed listed "commit the refactor" and the owner replied "直接做interview cue的优化".

**Your correction:** "dont commit first, leave all unpush commits into changes"

**Proposed AGENTS.md change:** Approval to do the work is not approval to commit. Leave changes uncommitted in the working tree until the owner explicitly asks to commit, including in sibling repos such as interview-cue.

**Enforcement level:** docs: whether a request counts as "asked to commit" is a judgment call. A hook that blocks `git commit` would also block commits the owner explicitly asked for.

**Status at capture:** pending

**Outcome (2026-12-13):** merged — owner approved in bulk (2026-12-13). Added the Git line to docs/agent-protocol.md § Repository Conventions.

## 2026-12-02 — Continue routine browser verification without interruption

**Class:** routine-verification-confirmation

**What I did:** Paused the exit step of an authorized lofi.town walkthrough to ask before confirming that I wanted to leave the public focus session I had joined for testing.

**Your correction:** "先干嘛就干嘛，不用问我"

**Proposed AGENTS.md change:** During an authorized walkthrough, continue routine reversible verification and cleanup without asking for an extra decision. Retain any confirmation required by the active tool policy.

**Enforcement level:** docs — The distinction between routine navigation and a warning that triggers tool policy depends on the UI and the action.

**Status at capture:** pending

**Outcome (2026-12-13):** merged — owner approved in bulk (2026-12-13). Added to docs/agent-protocol.md § Collaboration Notes (authorized walkthroughs).

## 2026-12-03 — Lead technical documents with the conclusion

**Class:** docs-bluf

**What I did:** Opened a private technical note with status metadata before the findings and made readers scan the body for what the findings meant for deployment.

**Your correction:** "出docs的规范参考下BLUF的方式"

**Proposed AGENTS.md change:** Apply the existing BLUF guidance to conclusion-bearing documents. Put the conclusion and its practical consequence immediately below the title, then give the verification scope and supporting evidence.

**Enforcement level:** docs — What counts as the conclusion depends on the reader and the evidence. A formatting check cannot reliably enforce that judgment.

**Status at capture:** pending

**Outcome (2026-12-13):** merged — owner approved in bulk (2026-12-13). Extended the BLUF line in docs/agent-protocol.md § Collaboration Notes.

## 2026-12-05 — Merge green PRs to main without asking

**Class:** merge-approval

**What I did:** Opened ai-stock-analysis PR #3 and left it for the owner to review and merge, listing "review and merge" as a next step.

**Your correction:** "just merge to main, dont need to ask me"

**Proposed AGENTS.md change:** When I open a pull request for work the owner requested, merge it into `main` once CI is green. Do not stop to ask for a merge decision. A failing or flaky check still blocks the merge, and the earlier rule against committing without a request still applies to unrequested work.

**Enforcement level:** docs — Whether a PR belongs to requested work is a judgment call; branch protection already keeps red PRs out.

**Status at capture:** pending

**Outcome (2026-12-13):** merged — owner approved in bulk (2026-12-13). Added to the Git line in docs/agent-protocol.md § Repository Conventions.

## 2026-12-11 — Post-mortem and fix after every non-ideal bot result

**Class:** automation-postmortem-loop

**What I did:** Ran the Lepak City quest bot through several stalls (car pinned on a pole, an order that didn't register) and a crime star / RM 50 loss, and only reported them at the end instead of fixing each cause as it happened.

**Your correction:** "先看看目前踩了什么坑，记录起来让下次不再犯。记录完继续，每次不理想都需要复盘后修复保证下次不会犯"

**Proposed AGENTS.md change:** none — scoped to `~/Documents/dev/lepak-bot/PITFALLS.md`, whose process enforces it there.

**Enforcement level:** test — `run.mjs` diffs money/stars/HP on every action and prints `⚠ INCIDENT`; a hook can't see game state.

**Status at capture:** pending

**Outcome (2026-12-13):** merged — owner approved in bulk (2026-12-13). No AGENTS.md change, as proposed; enforced in `~/Documents/dev/lepak-bot/PITFALLS.md` and `run.mjs`.

## 2026-12-12 — Apply personal Git identity to every repository

- Behavior: I initially restricted the personal email guard to the main repository.
- Owner correction: "All repositories here must be restricted to ykekelvin0220@gmail.com."
- Proposed instruction: For this workspace, configure and verify both author and committer email as `ykekelvin0220@gmail.com` in the main repository, every initialized submodule, and the private data repository before creating commits; preserve company-wide Git settings.

**Outcome (2026-12-13):** merged — owner approved in bulk (2026-12-13). Added the Git identity line to docs/agent-protocol.md § Repository Conventions. Enforcement is docs only; no hook checks the email yet.

## 2026-12-12 — Portfolio videos show only the desktop layout

**Class:** video-footage-consistency

**What I did:** In the v5 cinematic Reel for the portfolio AI chat post, mixed desktop captures with the mobile chat capture and 9:16 plan/design cards, so some screens looked like phones.

**Your correction:** "全部example应该只用desktop版本的，为啥融入进来了mobile版本的"

**Proposed AGENTS.md change:** none. Add to the `social-post` skill's video section: "When a video shows the owner's site or app, every example uses one layout (desktop by default); re-lay out any graphic scene to match, and do not mix in mobile captures."

**Enforcement level:** docs. Layout choice is visible only in the frames, so the step-5 visual QA checklist is where it gets caught.

**Status at capture:** pending

**Outcome (2026-12-13):** rejected (2026-12-13) — owner: a one-off reference, not a lasting rule. No skill or AGENTS.md change.

## 2026-11-16 — Match the requested conversation language

**Class:** conversation-language

**What I did:** Answered a Chinese-language mascot research question in English.

**Your correction:** "用中文"

**Proposed AGENTS.md change:** Clarify that the English requirement applies to repository artifacts; conversational replies follow the user's requested language.

**Enforcement level:** docs — Conversation language requires contextual judgment; schema, CI, and architecture cannot reliably enforce the user's current preference.

**Status at capture:** pending

**Outcome (2026-12-13):** rejected — owner: a one-off preference, not a lasting rule. No AGENTS.md change.

## 2026-12-14 — Product recommendation without availability, comparison or fee check

**Class:** finance advice

**What I did:** Told the owner to buy VWRA instead of VT/VOO, citing only the playbook's withholding-tax rule. I did not compare it with VT/VOO, did not price fees, and did not check whether moomoo MY lists it. It does not.

**Your correction:** "盲目叫我买vwra，没有做过任何research关于是否比vt / voo好…没有把手续费考虑进来…没有确认moomoo是否有vwra，而且没有" and "playbook太多限制了，删掉".

**Proposed AGENTS.md change:** None. Applied in the wealth-manager skill instead: deleted `references/wealth-building-playbook.md`, replaced default allocation ratios with `data/finance/policy.yaml` targets (null → offer options and ask), and added a "Product Recommendation Check" section (availability on the owner's broker, side-by-side comparison, all-in cost at real ticket size, label unverified figures).

**Enforcement level:** skill rule. This is a judgment check, so a lint or test cannot detect it; escalate to a skill eval if it recurs.

**Status at capture:** pending

**Outcome (2026-12-14):** accepted — owner approved. No AGENTS.md change; the rule lives in the wealth-manager skill ("Product Recommendation Check" and `policy.yaml`-only allocation targets). Recorded in `enforcement.md`.

## 2026-12-14 — Asked the owner for facts a web search could answer

**Class:** offloaded-lookup

**What I did:** Ended a finance answer by asking the owner to open moomoo and read the fees from the order preview, when moomoo's public pricing and help-center pages state them.

**Your correction:** "关于这个，你应该自己去search而不是问我"

**Target file:** `docs/agent-protocol.md` § Collaboration Notes — "Before asking the owner for a fact, try to find it yourself (web search, official pages, repo data). Ask only for what is private to the owner or not published, and say what you already checked."

**Enforcement level:** docs. Whether a fact is publicly findable is a judgment call; no schema or lint can detect it.

**Status at capture:** pending

**Outcome (2026-12-14):** accepted — owner approved ("先 search 再问 approve"). Landed in `docs/agent-protocol.md` § Collaboration Notes. Recorded in `enforcement.md`.


## 2026-12-14 — Reel visual baseline in social-post skill

**Class:** `post-conventions` (joins class D in enforcement.md)

**What I did:** Across at least 4 Reel sessions (v3, v4, v5, GR Inflammation) I started from a guessed style each time: boring openings, mobile-layout portfolio clips, blurry browser captures and subjects cropped at the frame edge. The same corrections were repeated every round (source: `/insights` report 2026-12-14).

**Your correction:** "too boring", "用 desktop 不要 mobile", "blurry", "不好看"; approved writing the baseline into the skill on 2026-12-14.

**Proposed AGENTS.md change:** none — target is `.agents/skills/social-post/SKILL.md`. Add a "Reel baseline" section:
- Portfolio footage and screenshots use the desktop layout only, unless the owner asks for mobile.
- Browser captures render at ≥1920px window width with deviceScaleFactor 2; no upscaled frames.
- Open with a conflict hook in the first 2 s; every scene has motion; no static slides.
- Keep text and subjects inside an edge safe area so IG cropping does not cut them.
- When a restyle is applied, the post's original meaning must still read.
- Before showing the owner, self-score hook, legibility, sharpness, desktop-only and edge safety out of 10; fix anything below 8 first.
- When the request also asks to improve the skill, update the skill first, then produce the content with it.

**Enforcement level:** docs, plus a partial lint later — taste (hook strength, "fancy") is a judgment call; resolution, device scale and loudness could become an ffprobe check if the docs rule alone does not stop repeats.

**Status at capture:** pending

**Outcome (2026-12-14):** accepted — owner approved ("批准"). No AGENTS.md change; landed as § "Reel baseline" in `.agents/skills/social-post/SKILL.md`. Class D count updated in `enforcement.md`.
