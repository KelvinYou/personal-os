# Healing Library — problem, market and style validation (2026-12)

[Status: Warning] Desk research only; no user interviews or live test yet · 2026-12-01

Plan: [healing-library.md](../plans/healing-library.md). Method: four installed product skills (`define-jtbd-canvas`, `define-hypothesis`, `discover-competitive-analysis`, `discover-market-sizing`) run by two research agents, plus `foundation-lean-canvas` for the synthesis. Most sources were read through search summaries; check a source before citing it publicly.

## Bottom line

| Question | Verdict | Confidence |
| --- | --- | --- |
| Does it solve "striving is lonely"? | **Partly.** Lamps help people start and keep going; easing loneliness needs a reply addressed to *me*, which v1 lacks | Medium |
| Can it make money? | **Pocket money, not a living.** Central case ≈ RM 7–11k a year by year 3 in Malaysia | Low |
| Localise to Malaysia? | **Yes, as the first skin.** It is the clearest open gap; it does not change the economics | Medium-low |
| 3D healing style? | **Keep the 3D look, build it as 2.5D.** No data says 3D retains better; full real-time 3D costs far more | Low |

Recommendation: **persevere, as a small side project and XHS audience-builder**, after fixing the Phase 0 test. Do not plan it as an income source.

## 1. Does it solve the problem?

Evidence for co-presence helping *focus*:

- Study-with-me viewers use videos for ambience and "controllable peer pressure" (CHI 2021, 30 videos, 12 interviews). <https://jyskwon.github.io/publications/CHI2021_SWM.pdf>
- UCL virtual study spaces (68 students): seeing others study helped resist procrastination. <https://discovery-pp.ucl.ac.uk/10132327/1/An%20Evaluation%20of%20UCL%20Virtual%20Learning%20Spaces%20-%20Final%20Report%20July%202021.pdf>
- No large randomised trial of body doubling exists; the popular 90%+ figures come from an unpublished survey. <https://www.smithsonianmag.com/innovation/can-virtual-coworking-platforms-make-us-more-productive-180984439/>

Evidence that *loneliness* needs recognition or reciprocity:

- Randomised trial, 388 students: anonymous kindness did not produce the effects direct kindness did; "direct contact may be an active ingredient". <https://link.springer.com/article/10.1007/s10902-024-00742-x>
- Belonging on Twitch depends on interaction between viewers. <https://arxiv.org/pdf/2511.02588.pdf>
- Kind Words 2, which reduced loneliness in a small study, works by request and personal reply. <https://ejournals.umn.ac.id/index.php/FSD/article/download/4150/1723/19077>

Loneliness in the segment is real: 59.6% of 1,467 Malaysian university students reported moderate loneliness (2009). <https://spaj.ukm.my/ppppm/jpm/article/view/70>. Nothing shows loneliness *while striving* is a distinct pain rather than XHS framing.

Inference: the plan merges two jobs.

| Job | Served by | Already solved elsewhere? |
| --- | --- | --- |
| J1 Keep going (functional) | Lit lamps, fixed hour | Yes, free study-with-me videos |
| J2 Not feel invisible (emotional) | Notes | No, but v1 notes are one-way |

**Fix:** close the note loop. The author sees "someone read your note" on the next visit, shown as a lamp, not a number.

## 2. Riskiest hypotheses

| ID | Hypothesis | Metric | Pass | Fail |
| --- | --- | --- | --- | --- |
| H1 Problem | People name isolation unprompted when describing night study | Share of 10–15 interviewees naming it before 孤独 is mentioned | ≥ 40% | < 20%, mostly "focus" → re-scope or stop |
| H2 Solution (riskiest) | Anonymous presence + notes lowers momentary loneliness; acknowledgement lowers it more | Before/after 1–5 "I feel alone right now" | Drop ≥ 0.7, ≤ 10% feel worse | Drop < 0.3 |
| H3 Return | People return on night 3 with only a neutral reminder | Night-3 return, ≥ 20 night-1 attendees | ≥ 30% | < 15% |

## 3. Phase 0 flaw

The XHS group chat tests nearly the opposite of the product:

| Product | Group chat | Effect |
| --- | --- | --- |
| Anonymous | Names and avatars visible | Adds recognition → false pass |
| No chat | It is a chat | Adds reciprocity, the tested ingredient |
| No reminders | Group notifications | Inflates night-3 return |
| Invisible host | Owner visible | Does not scale |

Also: no minimum sample (30% of 10 is 3 people), no comparison group, and "less alone" counted only among survivors.

**Redesign (still manual, 7 days):**

- **Arm A, anonymous proxy:** announcement-only group; check in and out on an anonymous form with a 1–5 rating; owner posts "N lamps lit" at 21:05 and 3–5 screened notes next night.
- **Arm B, A + acknowledgement:** note authors get "someone read your note" via a code word.
- **Arm C (optional):** today's open group chat.
- Read: A ≈ C → anonymity works; C ≫ A → the no-identity bet is wrong; B > A → build the acknowledgement loop.
- Minimum 20 night-1 attendees; arms are small, so results are directional.

## 4. Market and money

Competitors (prices from app stores and pricing pages, checked 2026-12-01):

| Product | Model | Price | Scale |
| --- | --- | --- | --- |
| Focusmate | Subscription lifting a session cap | US$8–12/mo | ≈ US$1M/yr after ~10 years, founder-reported |
| lofi.town | Supporter and cosmetic tiers | US$2.99–9.99/mo | No public numbers |
| YPT | Subscription + in-app currency | RM 14.90/mo, RM 79.90/yr | 1.1k ratings in MY |
| CoStudy (Co岛) | Membership + currency | RM 9.90–19.90/mo | 65 ratings in MY |
| Focus Friend | Lifetime most popular | US$29.99 lifetime | ≈ US$100k/mo, helped by a famous founder |

Sources: <https://www.focusmate.com/pricing>, <https://www.indiehackers.com/post/tech/hitting-a-7-figure-arr-by-building-a-community-into-his-product-6LeFoYyWrOyqlw9aLqUf>, <https://lofi.town/supporter>, <https://apps.apple.com/my/app/ypt-yeolpumta/id1441909643>, <https://apps.apple.com/my/app/id1617091849>, <https://www.builtbyfoundry.io/blog/hank-green-focus-friend-app>.

Free substitutes are everywhere: Bilibili and XHS study-with-me streams, Study Together on Discord, NetEase 云村自习室 (free, 2025).

Market sizing, Malaysia, Chinese, age 18–34 (DOSM 2025 base ≈ 1.71M, high confidence; everything below it is assumption, low confidence):

| Layer | Low | Central | High |
| --- | --- | --- | --- |
| SAM people (uses XHS × studies alone at night, feels lonely) | 85k | 154k | 320k |
| Monthly users by year 3 | 850 | 4.6k | 16k |
| Payers | ~13 | ~90 | ~800 |
| **Revenue a year** | ~RM 800 | **~RM 7–11k** | ~RM 96k |

Singapore adds about RM 7k a year at the centre. A cross-check from Study Bunny's revenue per user gives a similar figure. No single assumption pushes revenue above RM 100k a year.

Fit of paid models:

| Model | Fit | Why |
| --- | --- | --- |
| One-time / lifetime supporter purchase | **Best** | Works for cozy focus apps; no pressure |
| Cosmetic room and desk themes | Good | Pairs with localised skins |
| Usage-cap subscription | Poor | Creates pressure; nothing scarce to gate |
| Ads | Bad | Breaks the tone; negligible below 10k users |
| Earned currency, rankings | Forbidden | Breaks the no-pressure rule |

Ways it could become more than pocket money: a viral moment or large XHS following; expanding beyond MY/SG (Taiwan, Hong Kong, diaspora, English); or treating it as an audience-builder for the owner's XHS brand.

## 5. Localisation

- The open corner of the market is **Chinese-language + healing + no camera + MY/SG**; Chinese rivals target mainland users and have little Malaysian uptake.
- Local nostalgia sells: kopitiam aesthetics have gone mainstream in Malaysian café culture (Malay Mail, May 2026). <https://www.malaymail.com/news/malaysia/2026/05/15/kopitiam-nostalgia-goes-mainstream-as-malaysias-cafe-culture-turns-back-the-clock/219686>
- A local setting is also stronger XHS content: "a Penang shophouse library at night" is shareable in a way a generic library is not.
- Cost: a fully Malaysian identity narrows later expansion. **Build localisation as the default room skin**, not the core; the core loop stays universal, and other skins (Taipei, Hong Kong) can come later.
- No data was found on how Malaysian Chinese XHS users respond to localised content; test it (§7).

Concept: [06-main-hall-localized-my.png](../../data/reference/photo-editing/2026-12-01-healing-library/06-main-hall-localized-my.png) versus generic [01-main-hall.png](../../data/reference/photo-editing/2026-12-01-healing-library/01-main-hall.png).

## 6. 3D healing style

- No retention data compares 2D and 3D for cozy or study apps; sources are opinion only. <https://unity.com/blog/game-art-styles-guide>
- The style matters for the first visit and for XHS content; presence and notes decide the return visit.
- Full real-time 3D in the browser is weeks of work, heavy on phones and needs camera and movement rules.
- **Recommendation: 2.5D.** Pre-rendered 3D-look backgrounds (the current images), with lamps, rain and the cat animated in 2D. Same look, a fraction of the build cost, light on phones.

## 7. Lean canvas

| Block | Content |
| --- | --- |
| Problem | Effort at night feels invisible; camera and voice rooms feel like pressure; free videos are one-way |
| Customer | Malaysian Chinese students and young workers, 18–34, working alone at night; early adopters are XHS users who post about self-discipline |
| Unique value | A quiet Malaysian library where others' lamps are lit and a stranger reads what you wrote |
| Solution | Lit lamps, fixed 21:00 hour, notes with "someone read your note" |
| Channels | XHS posts and the owner's account; no paid acquisition |
| Revenue | One-time supporter purchase (≈ RM 10–30) and cosmetic room themes |
| Cost | Owner time; hosting and note screening, small at this scale |
| Key metric | Night-3 return; before/after loneliness rating |
| Unfair advantage | None yet; candidate is a local, Chinese-language healing brand built on the owner's XHS presence |

## 8. Next tests, in order

1. Run the redesigned Phase 0 (§3), with 10–15 short exit interviews for H1.
2. Post 01 and 06 as two XHS posts a few days apart; compare saves and "+1" sign-ups.
3. After Phase 0, offer a RM 9.90 supporter item to attendees; pass if ≥ 2% of active users pay without a discount.
