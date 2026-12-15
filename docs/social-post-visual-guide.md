# Social Post Visual Guide

This guide records one reusable social-post style. The brief and intended audience determine whether to use it.

- [Status: Warning]
- Updated: 2026-12-11
- Stage: house style set 2026-12-11 (owner decision: Codex-drawn pages in the portfolio's cinematic look), on top of [the platform research](../reports/Social%20post%20skill%20effectiveness.md); this document owns post-specific composition and platform adaptation. Each private post folder owns asset review and publication status.
- Scope: image carousels, short vertical video, Threads text, titles and concise captions for XHS, Instagram, Threads and TikTok.
- Canonical owner: this document owns post format; [shared design](artifact-design-guide.md) owns reusable visual and delivery rules. Private identity, post copy and assets remain under `data/posts/`.

Build a recognisable engineering series around a real story (a build that ran, a dated log, a measurement), drawn as cinematic scenes in one house style. The style stays fixed; the scenes, metaphors and compositions change every post.

## House style: portfolio cinematic

Owner decision 2026-12-11, for every post on every account: Codex `image_gen` draws each page in the look of the owner's portfolio site (kelvinyou.vercel.app) and its blog heroes. Approved example: [first kelvinyou.dev post](../data/posts/ai-bot-28-pitfalls-2026-12-11/images/01-cover.png) (private). Rejected the same day: HTML-typeset pages ("太丑") and warm cartoon 3D on off-white (not fancy enough).

| Element | Spec |
|---|---|
| Scene | Near-black `#07070C` with soft cyan `#00F0FF` and violet volumetric glow, drifting light particles, a reflective dark glossy floor; premium 3D render, shallow depth of field |
| Characters | The account's recurring characters from its brand file, identical on every page; lit with cyan/violet rim light |
| Problem element | The thing that went wrong on that page glows hot pink `#FF2E88` (a reticle, a flag, a siren, a knotted cable) |
| Headline | Pure white, heavy geometric grotesk (Space Grotesk feel) for Latin and a heavy modern Chinese sans; exactly one phrase in hot pink |
| Labels and asides | Cyan or soft white; asides in a handwritten style next to the object they comment on |
| Footer | Small grey-white monospace: account handle bottom-left, `N / total` bottom-right |
| References | Palette only: portfolio hero backdrop and an approved blog hero in `data/reference/photo-editing/2026-12-11-blog-heroes/` |

Rules that keep it working:

- Meaning first: every page reads from the picture and headline alone. A fancy page whose point is unclear fails (blog heroes v1).
- Short on-image text; evidence such as log lines and code goes in the caption.
- Never draw a UI or terminal that could pass for a real screenshot; screens show abstract shapes. A real screenshot, when the owner wants one, is composited after generation and never redrawn.
- Publish with the platform's AI label on.

## Read order

Read [the shared artifact guide](artifact-design-guide.md) and its private style reference first, then this post adapter, `data/posts/brand.md` and the target post's `post.md`. Read the voice and personal-direction references as directed by the shared guide.

## Post identity

Resolve display name, recurring column, signature, device preferences and any approved identity images from `data/posts/brand.md`. Attribution is small plain text in a consistent position. Do not copy another owner's name or identity artwork. Identity is applied only to post outputs; shared illustration style can be used in other media independently.

Palette, typography and illustration materials are owned by `data/reference/artifact-style.md`; reference them rather than maintaining a second set here. Private account settings own the current avatar/mascot decision and topic-specific UI language.

### Factual names and generic visual assets

For the selected payment-explainer treatment, retain factual product names and official source citations in ordinary text. Use original generic network nodes, QR standees and wallet interfaces instead of third-party logos, official packaging or copied app layouts. Redesign the whole component rather than removing a logo from an otherwise copied design. Label invented interfaces and QR props as conceptual; do not present them as a real app screenshot or official standard. Keep phone hardware consistent with the account's device preference. This visual treatment is not a claim of legal clearance.

The selected QR prop may use pink as an accent while retaining its original straight border and rectangular colour tab. Keep this separate from the official standee's curves, oval framing, typography and logos; matching a topic colour does not require copying its full visual design.

For the selected account treatment, use English inside illustrated QR payment props, phone screens, merchant-device screens and security UI panels. Keep the surrounding editorial explanation and annotations Chinese. Apply the same wording to miniature QR cards in phone-camera previews; do not translate only the large foreground object.

Process, architecture and flow pages inside a post use the shared [diagram kit](diagram-visual-guide.md) (spec → `render.mjs`, canvas 1200×1600 or the post's own size) instead of hand-drawn or generated 3D images.

## Page families

### Cover

Use small text attribution and a restrained series label, a short concrete question in large type, one recognisable subject and a concise promise. For the selected cover direction, let the subject overlap the edge of the typography to create depth while keeping the title and product identifier readable. The question should remain clear as a feed thumbnail.

### Explanation

Keep the post attribution strip and shared palette and typography. Use one claim per page, a short explanation and one diagram, comparison or evidence object. Avoid repeating the cover's full visual density. Clearly distinguish illustrative values from measured results.

The current sample sequence pairs a typography-and-object cover with a counterintuitive magnified detail page and a front-stage/account-change process page. These are composition choices for the sample, not a mandatory sequence for every post.

### Closing

Reuse the same signature and series label. Ask one specific follow-up question or present two short options. Keep source qualifications legible.

### Page-type library

Choose each explanation page's type from this list. No two consecutive pages share a type, and at most two pages in a set use stacked rows.

| Type | Use when | Composition |
|---|---|---|
| Real capture | The owner supplies a screenshot or photo that must appear | Composited after generation into a reserved area of a Codex-drawn page; never redrawn by the generator |
| Before / after | Something changed: a bug fixed, a prompt rewritten | Two real captures side by side or stacked; one verdict line |
| Object metaphor | A concept needs to become tangible | One or a few physical objects, each labelled directly; strongest type in the first posts |
| Misconception vs fact | The reader holds a wrong default | Two halves or a before/after object; one verdict line |
| Mechanism scene | Something travels between parties | One low platform, objects left to right, dashed paths; labels on the paths |
| Process | Order matters and has 3–5 steps | Stacked rows allowed here; cap two per set |
| Checklist | The saveable page | Numbered actions with one icon object each |
| Closing | Last page | One concrete question the reader can answer from their own experience |
| Data chart (rendered) | A research post needs exact numbers | Same header, headline hotspot, takeaway, aside and footer; one flat 2D chart on a cream card, built from `sources/research-data.json` by `make post-chart`, never generated |

## Restraint rules

Derived on 2026-11-08 from a review of the first three sets, where every page converged on the same dense template. These are design hypotheses; the account's own results decide whether they stay.

- One magenta hotspot per page, normally the marked headline words. Borders, badges, number chips and strips use neutral cream or ink.
- No decorative burst or sparkle marks. Every arrow and line points at something it explains.
- One hero scene per page with at least about 30% calm background. Avoid filling empty space with small badges or props.
- Matte, plausible proportions and low gloss; one or two supporting props. Uniform glossy clay across every object reads as generated.
- Disclaimers: one footer line on the image. Longer qualifications belong in the caption. Exception: a qualification that changes the meaning of a specific object stays next to it.
- An orange handwritten aside in the account voice is optional, at most one per page, attached to the thing it comments on. Image text uses the same colloquial register as the caption; private language settings live in the account's brand file under `data/posts/`.
- Each page ends with one plain takeaway line; it does not need its own coloured box.
- The series signature is the house style above plus the account's characters and voice. Avoid repeating scene compositions between posts; that, not the shared palette, is the sameness XHS's 2026 rules penalise. (Superseded 2026-12-11: the blush background, magenta underline and warm matte 3D of 2026-11-08.)

## Platform adaptations

- XHS and Instagram carousel working canvas: 1080 × 1440, portrait 3:4. Instagram's profile grid shows a 3:4 crop, so keep the cover's focus inside it.
- Video working canvas (Reels, TikTok, XHS video): 1080 × 1920, portrait 9:16. Show the result in the first 2 seconds and burn in captions; many viewers watch muted.
- Threads: text first, at most one image per post; reuse a carousel page only when it reads on its own.
- Recompose for each canvas; keep type and identity marks proportional instead of stretching an exported image.
- Keep essential content clear of platform controls and captions. Check the actual preview; TikTok safe zones vary with placement and caption length.
- The TikTok references below describe advertising creative; use their composition guidance as a reference, not as a claim about organic ranking or a guarantee of engagement.

## Production and storage

Follow the shared guide's evidence, sample-page, editable-layout and full-page inspection workflow. For posts, additionally check the account attribution, series label, platform crop and page numbering. Deliver ordered final images, the video edit when one is planned, and the requested publication copy per platform.

Storage and version lifecycle are owned by [data/posts/README.md](../data/posts/README.md). Keep post content, current prompts and exports together; identity assets are referenced from private brand settings.

Recommended private structure:

```text
data/posts/<topic>-YYYY-MM-DD/
  publish.txt
  post.md
  verification.md
  prompts.md
  images/      # current final set only
  sources/     # optional
  video/       # optional
```

Layout rules live in [data/posts/README.md](../data/posts/README.md); this link is unavailable in public-only checkouts.

## Review criteria

- Is the page cinematic in the house style and still obvious at a glance?
- Can a reader recognise the author after seeing several posts, without every post sharing one template?
- Is the topic clear from a small cover preview?
- Does the cover promise match the explanation?
- Do the cover and inner page share a visible identity?
- Can a new topic reuse the system without redesigning every component?
- Is every depicted payment flow explicitly conceptual where appropriate?
- Does the set vary page type and layout, with one magenta hotspot per page?
- Does the image text sound like the same person as the caption?

The `social-post` skill (`.agents/skills/social-post/`) owns the topic gate, the per-page QA checklist and the publication checklist, including the platform's AI-content label.

A visually attractive template is a design hypothesis. Assess actual results through each platform's primary signal (Instagram sends and non-follower reach, Threads replies, XHS comments) as the skill's step 7 defines; appearance alone does not establish performance.

## References

- [Canva cream black and orange informational carousel](https://www.canva.com/templates/EAG3d2sl_KA-cream-black-and-orange-simple-clean-informational-tips-instagram-carousel-post/): editable layout reference.
- [Canva yellow personal notes carousel](https://www.canva.com/templates/EAGsewxZwmA-yellow-simple-minimalist-personal-notes-message-instagram-carousel/): personal notebook reference.
- [Behance personal brand carousel](https://www.behance.net/gallery/235911951/5-Steps-Build-a-Personal-Brand-Online-Carousel-Design): contrast and series reference; not a verified editable template.
- [XHS layout factory](https://github.com/irenerachel/xiaohongshu-layout-factory-skill): reference workflow for stable character assets, HTML layouts and repeatable portrait exports; not installed.
- [TikTok creative best practices](https://ads-useast2a.tiktok.com/resources/help/article/creative-best-practices?lang=en): vertical video and UI safe-zone guidance.
- [TikTok in-feed specifications](https://ads.tiktok.com/resources/help/article/tiktok-auction-in-feed-ads?lang=en-GB-8): placement-dependent safe-zone guidance.

References were consulted on 2026-11-05. Visual treatment and palette are proposed creative choices.

