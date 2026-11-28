# Admin locked, API open — visual production notes

- [Status: OK] Article source: `repos/portfolio-website/src/content/blog/admin-locked-api-open.mdx`.
- Scope: first ranked topic from `blog-backlog-attack-retro.md`; remaining topics stay in the backlog.
- Figure 1: built-in `imagegen` artwork, 1536 × 1024; optimized WebP in `repos/portfolio-website/public/images/blog/admin-locked-api-open/two-entrances.webp`. Text is rasterized. Original generated PNG remains in the generation output directory.
- Figures 2–3: editable Mermaid fences in the article; use the existing strict-mode Mermaid renderer. These explain the representation mismatch and route-policy enforcement respectively.
- Visual inspection: generated artwork shows the blocked page route and independent reachable API route, with an explicit distinction between reachability and successful authentication. Paper background, matte 3D objects, restrained orange and neutral gray follow the selected style. Lettering is generator-rendered sans serif; no exact font family is claimed. Diagrams inherit the site's Archivo/system sans-serif configuration.
- Evidence boundary: all request outcomes are illustrative, not a reproduced production incident. Public technical references are linked in the article. No internal deck, incident identifier, or production measurement is included.
- This records production, not owner approval or deployment.

## Verification

- `npm run build`: passed; all three locale variants of the article were generated.
- `python3 scripts/check_mermaid.py repos/portfolio-website/src/content/blog/admin-locked-api-open.mdx`: passed, two blocks. This is a portability lint, not proof of browser rendering.
- Local production preview: `http://127.0.0.1:3010/zh/blog/admin-locked-api-open` serves the English article in the Chinese site shell. Image endpoint returns `200 image/webp`, 113,024 bytes.
- The default-English route redirects repeatedly in both dev and production preview. An existing article exhibits the same redirect, so no unrelated routing changes were made for this content addition. Canonical English path with the current `as-needed` locale configuration is `/blog/admin-locked-api-open`.
- Browser visual QA is incomplete: browser access host unavailable; native Chrome inspection returned `cgWindowNotFound`. The generated artwork was inspected directly. Mermaid client rendering and final responsive page layout remain unverified.

## Final generation prompt

Use case: infographic-diagram. Asset type: wide English technical blog explanatory illustration, 1536x1024 landscape. Primary request: explain a web admin UI protected by a VPN while its separate login API remains reachable. Mature editorial technology art, rounded matte 3D objects with plausible proportions and restrained bevels, soft studio lighting and contact shadows, paper #F4F0E7, dark ink #181A1B, sparse orange #FF642D. Three clearly labelled objects: on left a small laptop labelled "PUBLIC INTERNET"; upper middle a browser window labelled "/admin" behind a closed gate labelled "VPN"; lower middle an open API portal labelled "POST /api/login"; right one server labelled "AUTH HANDLER". Draw precisely two independent routes: upper route from laptop stops visibly at closed VPN gate, cannot reach admin window; lower orange route from laptop goes through open API portal directly to auth handler. No arrow from admin browser to auth handler, no additional routes. Headline "One blocked page. One reachable API." Subtle small footer "Illustrative architecture". Make labels large, crisp and sparse. Strong readable hierarchy, purposeful spacing, consistent perspective, no people, no hooded hacker, no logos, no fake screenshots, no padlock decoration unrelated to gate. It must be obvious that reaching API does not mean successful authentication.
