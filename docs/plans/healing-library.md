# Healing Library — Product and delivery plan

[Status: Warning] Planned, not started; Phase 0 XHS group-chat study room is the next step · 2026-12-01

Working title: **Quiet Library** (placeholder). A cozy, healing-style web app where students and office workers
study or work in the same virtual library, with no chat and no ranking. The only
product promise: someone else is quietly working too. It targets one problem:
striving upward is lonely.

This file owns the goal, product scope, phases, checklists and screen list. Code design will live
in the app's own repository once Phase 1 starts. Evidence and market sizing:
[validation analysis 2026-12](../analysis/healing-library-validation-2026-12.md) — verdict: partly solves the
problem, pocket-money revenue; persevere as a side project and XHS audience-builder.

## Contents

1. [Goal and success tests](#1-goal-and-success-tests)
2. [Customers and jobs to be done](#2-customers-and-jobs-to-be-done)
3. [Competitive landscape](#3-competitive-landscape)
4. [Opportunities and MVP scope](#4-opportunities-and-mvp-scope)
5. [Core loop](#5-core-loop)
6. [Requirements](#6-requirements)
7. [Screens and UI](#7-screens-and-ui)
8. [Art direction](#8-art-direction)
9. [Metrics](#9-metrics)
10. [Safety and privacy](#10-safety-and-privacy)
11. [Roadmap and phases](#11-roadmap-and-phases)
12. [Risks](#12-risks)
13. [Decisions and open questions](#13-decisions-and-open-questions)

## 1. Goal and success tests

**Goal:** people who study or work alone return to the library on their own
because being near others, quietly, makes striving feel less lonely.

Strategy: validate the mechanic by hand on Xiaohongshu (XHS) before building
anything. Aesthetics get the first visit; presence earns the return visit.

| Test | Pass line | Fail action |
| --- | --- | --- |
| Return rate: share of night-1 attendees present on night 3 | ≥ 30% | Change the time slot or the invite wording, rerun 7 days; if still below, stop |
| Notes left by attendees over 7 days | ≥ 10 | Make the note prompt lighter |
| Attendees who say "less alone" in a night-7 reply | ≥ 5 | Revisit the core promise |

These pass lines are the owner's working thresholds, not benchmarks from outside data.

## 2. Customers and jobs to be done

- **Primary:** students and office workers, 18–35, who study or work alone in the evening, mainly Malaysian Chinese XHS users.
- **Not for:** people who want coaching, ranking or social networking.

| Job to be done | Current workaround | Why it falls short |
| --- | --- | --- |
| "When I grind alone at night, help me feel someone else is also trying, so I keep going" | Lofi livestreams, Discord study rooms, camera-on partner sessions | Livestream viewers are anonymous but passive; camera and voice rooms add social pressure |
| "When I finish a hard day, let my effort be seen without having to perform" | Posting on social media | Needs performance and invites comparison |

Hypothesis, untested: the second job (being seen) is what makes people return, not the first.

## 3. Competitive landscape

Sourced from third-party roundups on 2026-12-01; none was tested hands-on yet.

| Product | Model | Gap versus this plan |
| --- | --- | --- |
| Focusmate | 1:1 video co-working, 25 or 50 minutes | Camera on, pairing pressure |
| Flow Club | Scheduled group sessions, task-focused | Productivity tone, not healing |
| Study Together (Discord) | Very large community, voice and video study rooms, hour tracking | No atmosphere design, social and tracked |
| lofi.town | Web lofi world, works without a camera, Discord login | Closest; no note-leaving mechanic found |
| YPT / Yeolpumta | Study timer with group status | Timer and status focus |
| Study Bunny | Solo gamified timer with a pet | No real people in the room |

Whitespace to test: **no camera + no voice + healing world + anonymous notes between strangers**.
No product with exactly this combination was found; this is not proof none exists, and XHS or mainland-China apps were not searched.

Next: owner spends 10 minutes in lofi.town and records what to beat.

## 4. Opportunities and MVP scope

Opportunity tree for the outcome "people return on night 3":

| Opportunity | Candidate solution | Reach | Impact | Confidence | Effort | In MVP |
| --- | --- | --- | --- | --- | --- | --- |
| Feel others are present | Lit lamps at other desks | High | High | Medium | Low | Yes |
| Feel effort is seen | Leave and read one-sentence notes | Medium | High | Low | Medium | Yes |
| Reason to come back at a set hour | Fixed 21:00 hour, "tonight" count | High | Medium | Medium | Low | Yes |
| Reward consistency | Streaks, points | Medium | Low | Low | Low | No, breaks the no-pressure rule |
| Talk to others | Chat, friends | Low | Medium | Low | High | No |

Scores are relative judgements (High/Medium/Low), not measured data.

**MVP = presence + notes + a fixed hour.** Everything else waits for evidence.

## 5. Core loop

1. Sit down at a desk in the library (one tap).
2. See other desks lit by lamps; no names, no chat.
3. Work for a chosen block (25 / 50 / 90 minutes).
4. Before leaving, leave one sentence on the shelf for a stranger.
5. Next visit, read the notes from last night.

Rules: no leaderboard, no streak punishment, no task points. A missed day
changes nothing.

## 6. Requirements

Stories for Phase 1 (prototype). IDs are stable references for tests.

| ID | Story | Acceptance |
| --- | --- | --- |
| R1 | As a visitor I sit at a desk without signing up | Tap "坐下来" starts a session; no account prompt |
| R2 | As a visitor I pick a block length | 25, 50 and 90 minutes selectable; session ends when it elapses |
| R3 | As a visitor I see that others are present | Occupied desks show lit lamps; no names or avatars with identity |
| R4 | As a visitor I leave one sentence when I finish | Input limited to one short line; skippable |
| R5 | As a visitor I read notes from earlier visitors | At least five notes shown per visit; each shown only after screening |
| R6 | As a visitor I never see numbers that rank me | No scores, streaks or counters of my own activity |
| R7 | As a note author I learn that someone read my note | Next visit shows "someone read your note" as a lit lamp, not a count |

Out of scope for v1: accounts, friends, chat, voice, camera, payments.

## 7. Screens and UI

Screens to draw first (also the Phase 0b image set):

| # | Screen | Purpose |
| --- | --- | --- |
| 01 | Library main hall | Hero view: shelves, warm lamps, other occupied desks |
| 02 | Choose a seat | Pick a desk and a time block |
| 03 | Focus session | Quiet desk view, small timer, neighbours' lamps |
| 04 | Leave a note | One-sentence card slipped into a book |
| 05 | Read yesterday's notes | Notes from strangers on a shelf |

## 8. Art direction

- Healing, warm, low-contrast; lamp light as the main light source.
- Rounded forms, soft matte materials, small plants and cats as quiet accents.
- No numbers, scores or red alerts on screen.
- Interface text in moderate Malaysian Chinese colloquial wording, used sparingly.
- Concept style: cartoon 3D, chosen by the owner on 2026-12-01.
- Build as 2.5D: pre-rendered 3D-look backgrounds with lamps, rain and the cat animated in 2D; no real-time 3D in v1.
- Default room skin: Malaysian shophouse library (concept 06); the core loop stays setting-neutral so other skins can follow.

## 9. Metrics

North star: **night-3 return rate** (§1).

| Metric | Why | Phase |
| --- | --- | --- |
| Night-3 return rate | Core retention signal | 0 and onward |
| Sessions completed per visitor per week | Depth of habit | 1 onward |
| Notes left per session | Whether "being seen" works | 0 onward |
| Share of visitors who read a note | Whether notes are valued | 1 onward |
| Self-reported "less alone" | The real outcome | 0 and 1, by reply or one-tap poll |

Anti-metrics, not to optimise: time in app, session length. Longer is not better here.

## 10. Safety and privacy

- Notes are one short line. Screen each before showing; reject links, phone numbers, names and self-harm language, and route self-harm cases to a supportive message rather than publishing. Wording of that message needs owner review.
- Phase 0 and 1 collect no accounts and no personal data. Review Malaysia's PDPA obligations before any account or email is collected.
- Add a report button before Phase 2 opens to strangers.
- The product is not a mental-health service; state that plainly in the app.

## 11. Roadmap and phases

| Phase | Output | Exit test |
| --- | --- | --- |
| 0. Manual validation (7 days) | XHS post, announcement-only group with anonymous check-in forms at 21:00–22:00, arms A/B per the [analysis §3](../analysis/healing-library-validation-2026-12.md#3-phase-0-flaw), 10–15 exit interviews | §1 pass lines with ≥ 20 night-1 attendees; loneliness rating drop ≥ 0.7 |
| 0b. Interface concept images | 5 screens in §7, saved under `data/reference/photo-editing/` | Owner approves one direction |
| 1. Clickable prototype | Static web library with simulated desks, notes stored locally | 5 testers finish a session unprompted |
| 2. Real co-presence | Shared presence for ≤ 30 concurrent users, note screening | Night-3 return ≥ 30% with real users |

Now / Next / Later:

- **Now:** Phase 0 and 0b.
- **Next:** Phase 1 prototype, only if Phase 0 passes.
- **Later:** Phase 2, then decide on accounts and revenue.

Phase 0b: first batch generated 2026-12-01 in [`data/reference/photo-editing/2026-12-01-healing-library/`](../../data/reference/photo-editing/2026-12-01-healing-library/README.md); awaiting owner approval.

Phase 0 checklist:

- [ ] Publish the XHS invite post and pinned comment; keep the invite neutral (自习), not "孤独", to avoid pre-selecting
- [ ] Open an announcement-only group and two anonymous check-in forms (arm A, arm B); collect "+1" replies
- [ ] Each night 22:00: record sitters, returners, notes (1 minute)
- [ ] Day 7: compare against §1

## 12. Risks

| Risk | Mitigation |
| --- | --- |
| Empty room feels lonelier | Seed presence with host and simulated lamps in Phase 1 |
| Becomes a game, raises anxiety | No ranking or points; review every feature against §5 rules |
| Healing apps churn after a week | Judge only by night-3 return, not downloads |
| Strangers leave harmful notes | Screening and report button (§10) |
| Large existing communities already cover the need | Test the whitespace in §3 before building |
| Revenue unknown | Defer; decide only after retention is proven |

## 13. Decisions and open questions

**Decided**

- Platform: XHS first, group chat as the Phase 0 room.
- No chat, no ranking in v1.
- Concept images in cartoon 3D.
- 2026-12-01: the 2.5D static prototype felt forced and not smooth to the owner (three mismatched rooms, hard cuts, simulated presence). Owner chose **option b: fixed-camera 3D diorama**, one room, tap a desk to sit, no free walking during sessions; reuse the Personal-OS office three.js stack and Kenney figures. Free-walk (option c) only if users ask; multi-room world (option d) rejected on cost.
- Sequence: Phase 0 runs first, alongside a 2-day diorama spike recorded as a 15 s XHS video; full option-b loop only if Phase 0 passes.
- 2026-12-01: owner found the first 3D room ugly; chose interior **direction A, double-height book-wall amphitheatre** (concept `data/reference/photo-editing/2026-12-01-healing-library/10-style-a-bookwall.png`): walnut book walls with brass ladder and stepped seating, long oak table with green banker's lamps, glass globe pendants, warm terrazzo, olive velvet, arched shophouse openings. Characters: code-built chibi v1 (owner rejected the code-built lofi restyle). Stack: Vite + TypeScript.
- Code and Phase 0 kit live in the separate repo `~/Documents/dev/quiet-library` (`phase0/README.md`, `diorama/`).

**Open**

- Final product name.
- Whether Phase 2 is a web app or a mini-program.
- Revenue: hypothesis is a one-time supporter purchase plus cosmetic themes (central estimate ≈ RM 7–11k a year by year 3); test with a RM 9.90 item after Phase 0.
- Whether the owner accepts this as a side project rather than an income source.
- Whether competitors on XHS or mainland-China apps change §3.
