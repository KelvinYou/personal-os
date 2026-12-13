# Correction Queue — pending review

See AGENTS.md § "Correction Queue" for the protocol. Entries here await owner review;
accepted, reworded or rejected entries move to `archive.md` with their outcome.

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

## 2026-11-16 — Match the requested conversation language

**Class:** conversation-language

**What I did:** Answered a Chinese-language mascot research question in English.

**Your correction:** "用中文"

**Proposed AGENTS.md change:** Clarify that the English requirement applies to repository artifacts; conversational replies follow the user's requested language.

**Enforcement level:** docs — Conversation language requires contextual judgment; schema, CI, and architecture cannot reliably enforce the user's current preference.

**Status:** pending

## 2026-11-24 — Use the owner’s preferred profile photo

**Class:** preferred-profile-photo

**What I did:** Recommended leaving the Experian photo field blank after reviewing the old portfolio portrait.

**Your correction:** "我的任何头像 + portfolio + 以后apply用的头像都用这个的。比较smart"

**Proposed AGENTS.md change:** When selecting a personal avatar or job application photo, use the owner’s preferred portrait recorded in `data/career/application-profile.md`.

**Enforcement level:** docs — Photo fields vary across services. The application profile records the current asset and the portfolio references it directly.

**Status:** pending

## 2026-12-01 — Leave changes uncommitted unless asked to commit

**Class:** commit-without-request

**What I did:** After optimizing interview-cue, I committed the work as two local commits because the plan I proposed listed "commit the refactor" and the owner replied "直接做interview cue的优化".

**Your correction:** "dont commit first, leave all unpush commits into changes"

**Proposed AGENTS.md change:** Approval to do the work is not approval to commit. Leave changes uncommitted in the working tree until the owner explicitly asks to commit, including in sibling repos such as interview-cue.

**Enforcement level:** docs: whether a request counts as "asked to commit" is a judgment call. A hook that blocks `git commit` would also block commits the owner explicitly asked for.

**Status:** pending

## 2026-12-02 — Continue routine browser verification without interruption

**Class:** routine-verification-confirmation

**What I did:** Paused the exit step of an authorized lofi.town walkthrough to ask before confirming that I wanted to leave the public focus session I had joined for testing.

**Your correction:** "先干嘛就干嘛，不用问我"

**Proposed AGENTS.md change:** During an authorized walkthrough, continue routine reversible verification and cleanup without asking for an extra decision. Retain any confirmation required by the active tool policy.

**Enforcement level:** docs — The distinction between routine navigation and a warning that triggers tool policy depends on the UI and the action.

**Status:** pending

## 2026-12-03 — Lead technical documents with the conclusion

**Class:** docs-bluf

**What I did:** Opened a private technical note with status metadata before the findings and made readers scan the body for what the findings meant for deployment.

**Your correction:** "出docs的规范参考下BLUF的方式"

**Proposed AGENTS.md change:** Apply the existing BLUF guidance to conclusion-bearing documents. Put the conclusion and its practical consequence immediately below the title, then give the verification scope and supporting evidence.

**Enforcement level:** docs — What counts as the conclusion depends on the reader and the evidence. A formatting check cannot reliably enforce that judgment.

**Status:** pending

## 2026-12-05 — Merge green PRs to main without asking

**Class:** merge-approval

**What I did:** Opened ai-stock-analysis PR #3 and left it for the owner to review and merge, listing "review and merge" as a next step.

**Your correction:** "just merge to main, dont need to ask me"

**Proposed AGENTS.md change:** When I open a pull request for work the owner requested, merge it into `main` once CI is green. Do not stop to ask for a merge decision. A failing or flaky check still blocks the merge, and the earlier rule against committing without a request still applies to unrequested work.

**Enforcement level:** docs — Whether a PR belongs to requested work is a judgment call; branch protection already keeps red PRs out.

**Status:** pending

## 2026-12-11 — Post-mortem and fix after every non-ideal bot result

**Class:** automation-postmortem-loop

**What I did:** Ran the Lepak City quest bot through several stalls (car pinned on a pole, an order that didn't register) and a crime star / RM 50 loss, and only reported them at the end instead of fixing each cause as it happened.

**Your correction:** "先看看目前踩了什么坑，记录起来让下次不再犯。记录完继续，每次不理想都需要复盘后修复保证下次不会犯"

**Proposed AGENTS.md change:** none — scoped to `~/Documents/dev/lepak-bot/PITFALLS.md`, whose process enforces it there.

**Enforcement level:** test — `run.mjs` diffs money/stars/HP on every action and prints `⚠ INCIDENT`; a hook can't see game state.

**Status:** pending


## 2026-12-12 — Apply personal Git identity to every repository

- Behavior: I initially restricted the personal email guard to the main repository.
- Owner correction: "All repositories here must be restricted to ykekelvin0220@gmail.com."
- Proposed instruction: For this workspace, configure and verify both author and committer email as `ykekelvin0220@gmail.com` in the main repository, every initialized submodule, and the private data repository before creating commits; preserve company-wide Git settings.

## 2026-12-12 — Portfolio videos show only the desktop layout

**Class:** video-footage-consistency

**What I did:** In the v5 cinematic Reel for the portfolio AI chat post, mixed desktop captures with the mobile chat capture and 9:16 plan/design cards, so some screens looked like phones.

**Your correction:** "全部example应该只用desktop版本的，为啥融入进来了mobile版本的"

**Proposed AGENTS.md change:** none. Add to the `social-post` skill's video section: "When a video shows the owner's site or app, every example uses one layout (desktop by default); re-lay out any graphic scene to match, and do not mix in mobile captures."

**Enforcement level:** docs. Layout choice is visible only in the frames, so the step-5 visual QA checklist is where it gets caught.

**Status:** pending
