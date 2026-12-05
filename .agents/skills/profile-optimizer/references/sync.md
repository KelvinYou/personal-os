# Sync Mode — Portfolio, Resume and GitHub in One Pass

Sync mode keeps four public surfaces telling the same story, and decides what the GitHub profile shows.

| Surface | Owner file / place | How it changes |
|---------|--------------------|----------------|
| Portfolio site | `repos/portfolio-website/src/constants/data.ts` (`personalInfo`, `projects[]`) | Edit directly (portfolio exception in SKILL.md) |
| Resume PDFs | `repos/portfolio-website/src/lib/resume/resume-profile.ts` (variants `ai-product` → `/resume`, `frontend` → `/resume/frontend`) | Derived from `data.ts`; only the variant picks change |
| GitHub profile | pins, bio, `KelvinYou/KelvinYou` profile README | Pins: manual. Bio/README: write after confirmation |
| Project repos | each public repo's description, homepage, topics | `gh repo edit` after confirmation |

## Direction of truth

- **Claims flow outward from `data.ts`.** Portfolio → resume (automatic) → GitHub bio, profile README, repo
  descriptions. GitHub text never introduces a claim that `data.ts` does not hold.
- **Evidence flows inward from GitHub.** Which repos exist, are public, are active, and have demos decides
  *candidates*. A new portfolio project entry gets a stub with `TODO` claim and outcome fields; ask the owner for
  the facts. Never write a metric that is not in the repo's reports, docs or the owner's words (see
  `docs/content-guide.md` in the portfolio repo).

## Step 1: Inventory (read-only)

```bash
gh api graphql -f query='{ viewer { login bio
  pinnedItems(first:6){nodes{... on Repository{name}}}
  repositories(first:100, ownerAffiliations:OWNER, orderBy:{field:PUSHED_AT,direction:DESC}){nodes{
    name isPrivate isFork isArchived stargazerCount pushedAt description homepageUrl
    primaryLanguage{name} repositoryTopics(first:10){nodes{topic{name}}}
    readme: object(expression:"HEAD:README.md"){id} }}}}'
gh api repos/KelvinYou/KelvinYou/readme --jq .content | base64 -d   # profile README
grep -n 'repo:\|demo:\|title:\|featured:\|access:\|year:' repos/portfolio-website/src/constants/data.ts
grep -n 'selectProjects(' -A6 repos/portfolio-website/src/lib/resume/resume-profile.ts
```

Read `personalInfo.title`/`summary` and each `projects[]` entry in full. Write nothing yet.

## Step 2: Pin decision

**Eligibility gates (all required):** public, not a fork, not archived, not the profile repo, has a README and a
description. Names matching coursework or practice (`*-assignment`, `*-practice`, `fyp_*`, `hello-world`, `testing`)
are excluded unless the owner overrides.

**Score (0–10):**

| Signal | Points |
|--------|--------|
| Linked from a `featured: true` portfolio project / a non-featured one | +4 / +2 |
| Fits a resume variant's target role (`ai-product`: LLM agents, Claude Agent SDK, MCP, evals; `frontend`: React, Next.js, TypeScript, design systems): strong / partial | +2 / +1 |
| Pushed within 90 days / within 365 days | +2 / +1 |
| Proof a reviewer can click: live demo `homepageUrl`, CI badge, tests, or eval reports in the repo | +1 |
| 3+ stars | +1 |

**Rules:**

- At most 6 pins, ordered by score with the flagship (top featured project) first.
- Leave a slot empty rather than pin anything under 4: a filler pin dilutes the strong ones.
- **Hysteresis:** keep a current pin unless the challenger beats it by 2+ points, so pins do not churn every run.
- Show the score table for every eligible repo, not only the winners, so the owner can overrule a score.

GitHub has no API for profile pins (the GraphQL schema has only issue/environment pin mutations), so the output is
an ordered checklist: github.com/KelvinYou → "Customize your pins" → tick in this order.

**Beyond pins**, propose (do not apply) for each repo:

- **Archive** public repos with no push in 2+ years that fail the gates. Archive is reversible; never propose delete.
- **Make private** only if the repo exposes something embarrassing or sensitive. Otherwise, archiving is enough.
- **Fill gaps** on every pinned or portfolio-linked repo: empty description, missing homepage, no topics.

## Step 3: Drift checks

Run every check. Report each hit with the two conflicting values side by side.

| ID | Check | Fix |
|----|-------|-----|
| D1 | A `projects[].links.repo` points to a repo that is private, archived or missing, or `access` disagrees with visibility | Fix `access`/link in `data.ts`, or ask |
| D2 | Eligible repo scoring ≥ 6 has no `projects[]` entry | Stub entry with `TODO` claims; ask owner for facts |
| D3 | Pinned / portfolio-linked repo description does not say what the portfolio `claim` says (or is empty) | Propose a description condensed from `claim` (≤ 350 chars, no new facts) |
| D4 | GitHub `bio` disagrees with `personalInfo.title` on role, company or focus | Propose bio from `personalInfo` (≤ 160 chars) |
| D5 | Profile README links are broken or omit the flagship project | Propose README diff |
| D6 | A resume variant picks a project that is not featured, or omits a featured one that fits its role | Propose a `selectProjects` change |
| D7 | Project `status`/`year` is stale versus `pushedAt` (for example "Focusing" with no push for 180+ days) | Propose the new status |
| D8 | Repo `homepageUrl` and `links.demo` disagree | Align to the working URL (check it responds) |
| D9 | A claim the owner has corrected (`data/career/*.md` correction notes, e.g. "Tencent only, not MiHoYo") still appears anywhere: `data.ts`, `src/messages/*.json` (all locales), blog MDX, GitHub text | Remove it in every locale; Tier 1 |

## Step 4: Apply, by permission tier

| Tier | Actions | Rule |
|------|---------|------|
| 1 — do it | Write the report; edit `data.ts` / `resume-profile.ts` for D1, D6, D7 and approved stubs | Name every changed file at the end |
| 2 — confirm first | `gh repo edit <repo> --description/--homepage/--add-topic`, `gh api -X PATCH user -f bio=…`, a commit to `KelvinYou/KelvinYou`, `gh repo archive` | Outward-facing. Show one batch of exact before → after and wait for a yes. If the token lacks scope, ask the owner to run `! gh auth refresh -s user` |
| 3 — owner does it | Pins | Ordered checklist in the report |

Outward-facing prose (bio, profile README, descriptions) follows `data/reference/voice-guide.md`.

## Step 5: Verify

- Portfolio edited: in `repos/portfolio-website`, run `npm run typecheck && npm run lint`. If a project `title`
  changed or `selectProjects` moved, also run `npm run build`: the resume routes are force-static, and
  `selectProjects` throws on an unknown title only at render time.
- GitHub written: rerun the Step 1 query and confirm each new value. Ask the owner to confirm the pins after they apply them.
- Commits are the owner's call: hand off to `git-commit` (portfolio is a submodule, so commit the child before
  bumping the parent pointer).

## Step 6: Report

Write `data/reports/portfolio-sync-YYYY-MM-DD.md`:

```yaml
---
date: YYYY-MM-DD
mode: sync
repos_scanned: 64
eligible_repos: 9
pins_before: [portfolio-website, hydration-tracking, personal-os, zync, ai-stock-analysis]
pins_after: [ai-stock-analysis, personal-os, portfolio-website, agent-toolkit]
drift_hits: 5
---
```

Sections: **TL;DR** (pins verdict, top drift, what was applied), **Pin score table**, **Pin checklist**, **Drift
findings** (D-ID, both values, fix, tier), **Applied changes** (files and GitHub writes, with verify output),
**Pending owner decisions** (Tier 2 items not yet approved, TODO facts for stubs).
