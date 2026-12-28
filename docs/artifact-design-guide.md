# Artifact Design Guide

Use these examples when they suit the brief. Choose language, layout, style, and delivery format based on the task and audience.

- [Status: OK]
- Updated: 2026-12-28
- Scope: shared visual and delivery conventions for presentations, social posts and other explanatory artifacts.
- Canonical owner: this document owns the shared contract; the owner's selected visual style lives in private `data/reference/artifact-style.md`.

## Composition and read order

Apply three layers: shared design → medium-specific format → optional identity.

1. Read this guide and [the owner's visual preferences](../data/reference/artifact-style.md) when present. If unavailable, use the current brief or supplied references without inventing personal defaults.
2. Read [the voice routing note](voice-guide.md) and the owner's personal direction when writing outward-facing material. Evidence standards and tone transfer across media; blog headings, TL;DR counts and article lengths do not.
3. Load the relevant medium: [presentations](presentation-guide.md) or social posts (`~/Documents/dev/social-lab/docs/social-post-visual-guide.md`, moved 2026-12-18). Other formats use their applicable artifact skill and the requested delivery format.
4. Load account identity only for a social post: `~/Documents/dev/social-lab/data/posts/brand.md` and identity assets explicitly selected there. Presentations and other artifacts do not inherit post names, series labels, signatures, avatars, mascots, logos or identity images. Topic illustrations and visual style can be reused independently of account identity.
5. Read the task's source material, evidence and existing artifact before editing it.

Explicit instructions for the current task take precedence. The medium owns dimensions, page structure and file format; identity owns attribution; shared preferences own reusable appearance. A client or event template can override the appearance for that task without changing the shared default.

Process and architecture diagrams, including animated ones, follow the flat ByteByteGo-style [diagram visual guide](diagram-visual-guide.md) instead of the matte-3D artwork requirement in the private style.

These conventions cover authored artifacts. Runtime web interfaces use Astryx; interactive 3D scenes keep their scene-standard owner.

## Shared design

- Start with a concrete question and show the mechanism or evidence behind the conclusion. Distinguish observations, illustrative examples and interpretation.
- Give each page one main claim, a clear hierarchy and enough space for labels and qualifications.
- Reuse the selected palette, type hierarchy and illustration treatment across the artifact. Use emphasis sparingly and consistently.
- Recompose for the destination canvas. Keep text and evidence readable at the actual viewing size; do not stretch an existing export.
- Keep text, diagrams and recurring components editable where supported, and include the artwork required by the selected style. Generate or reuse suitable illustrations; do not claim rasterized text is editable. Editability does not waive an illustration requirement.
- Keep conceptual interfaces visibly distinguishable from real screenshots. Check factual names, quantities, arithmetic and process order against sources.

## Interactive states and colour

For HTML artifacts with controls. Added 2026-12-28 after a selected Yes/No button went white on pale blue on hover (contrast 1.25:1): the hover rule was more specific than the selected rule, so it replaced the background and left the white text.

- Set background and text colour together in every state. A rule that changes only one can leave unreadable text.
- Keep plain hover off selected and disabled controls, and give the selected control its own hover:

  ```css
  .opt:not(:disabled, [aria-pressed="true"]):hover { background: #dce4f4; color: var(--ink); }
  .opt[aria-pressed="true"] { background: var(--act); color: #fff; }
  .opt[aria-pressed="true"]:not(:disabled):hover { background: var(--act-dark); color: #fff; }
  ```

- Check five states for each control: rest, hover, selected, selected + hover, disabled. Text needs at least 4.5:1 against its actual background in all of them. A screenshot at rest does not show hover faults.
- Give each colour one meaning. If blue means "you can act on this", charts use neutral or status colours instead.

## Shared production and delivery

1. Resolve audience, medium, language, canvas and requested files from the brief. Use the medium's defaults only for missing details. User-requested artifact language takes precedence over the repository's English documentation convention.
2. Check source claims before layout. Do not turn missing evidence into a confident statement.
3. For a new visual treatment, build representative pages before scaling out: a cover and content page at minimum, plus any additional sample types required by the medium. Inspect hierarchy, image integration and explanatory accuracy before reusing the treatment. Ask for owner review when the task requests it, rather than introducing an automatic approval stop.
4. Save source material, prompts where used, editable source where applicable, exports and verification notes together in the task's destination. Post storage is owned by `~/Documents/dev/social-lab/data/posts/README.md`; other destinations follow the task and artifact skill. Personal drafts remain private.
5. Render and inspect every final page for wording, glyphs, overflow, overlap, contrast, cropping, page order and evidence accuracy. Check that required artwork is visibly present on the pages specified by the selected style; record those page numbers and asset paths in the production notes, or record the explicit override. Palette reuse alone does not establish style compliance. Recheck changed pages after corrections.
6. Deliver the requested artifact plus an inspectable preview, with clear links. State actual format/dimensions, editability and any unresolved verification or rendering limitations. Generation and visual checks do not constitute owner approval or publication.

## Acceptance

- Shared style remains recognizable when the canvas changes, including required illustration content. Inspect rendered artwork, not only palette and typography. Missing required artwork blocks a claim of style compliance; report an incomplete draft if it cannot be supplied.
- Each medium uses its own layout and delivery format.
- At thumbnail size, the main visual and hierarchy are clear; at intended viewing size, essential wording and labels are legible. Open space, alignment and contrast organize the page. Artwork helps explain the claim and its connections agree with the content. Neat alignment and image presence alone are insufficient for visual acceptance.
- A presentation produced without an identity brief contains no social-account identity assets.
- Claims and sources survive layout changes; every final page has been inspected.
- The delivery accurately describes which components are editable and which are flattened images.
