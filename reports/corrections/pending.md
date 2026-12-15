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
