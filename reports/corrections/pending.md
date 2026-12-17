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
