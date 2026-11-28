# Blog backlog: attack-case retro

Source: a private internal retro deck (23 real cases). Keep the deck itself out of the repo.
Status: topic 1 implemented in the portfolio; topics 2–5 remain ideas. No deployment is recorded here.

## Editorial direction

Use one failure mechanism per article: a concrete request → the old check → the gap → the new boundary → a falsifiable test. Prefer an explanatory figure at the point of confusion over a decorative security image. Keep outcomes explicitly illustrative until a public, reproducible experiment supports them.

## Hard rule: generic only

Nothing company-related appears in the blog. Write each case as a general pattern, as if it could happen at any company.

- No employer name, product names, repo or service names, domains, internal tools, vendor names tied to the company.
- No real dates, IPs, mailbox names, counts or rates that identify the incident. Use rounded or illustrative numbers, labelled as illustrative.
- No "we" framing that points to the employer. Use "a typical web app", "a team", "an API".
- Read `data/reference/voice-guide.md` before drafting. Blog is English.

## Ranked topics (all written as general patterns)

1. **"You locked the admin page, the attacker used the API"**
   - Implemented: [portfolio article](../../repos/portfolio-website/src/content/blog/admin-locked-api-open.mdx). Route: `/en/blog/admin-locked-api-open`.
   - Question: does blocking the page also block direct calls to its login API?
   - Mechanism: independent entry points, followed by a raw-path check that can disagree with downstream decoding. Double-encoding behavior depends on the actual request chain.
   - Principle: inventory private capabilities and enforce their policies using router-consistent semantics. A trusted-source allowlist is one layer, alongside authentication and authorization.
   - Images included: matte 3D dual-entry illustration; encoded-path flow; corrected route-policy flow. [Visual production notes](blog-admin-locked-api-open.visual-notes.md).
2. **"Why you might return 200 to an attacker"**
   - Question: what should an intentionally disabled signup endpoint reveal?
   - Mechanism: compare explicit rejection with a uniform response that performs no signup or email side effect. Do not claim the response delays or redirects attackers without evidence.
   - Boundary: distinguish anti-enumeration from deception; preserve truthful behavior for legitimate clients, monitoring and support.
   - Figure: request → policy decision → outward response and actual side effects as separate branches. Label what is observable and what is only hypothesized.
3. **"One `if != null` made the filter disappear"**
   - Question: what SQL is produced when tenant context is absent?
   - Mechanism: an optional predicate silently removes tenant isolation. Show a small illustrative query before and after the null input.
   - Principle: require validated tenant context before query construction; missing authorization context fails closed.
   - Figure: valid tenant → scoped rows; absent tenant in the vulnerable path → unscoped rows; fixed path → rejection before query. Use synthetic tenant names only.
4. **"Three small holes, one attack chain"**
   - Question: which transitions let a low-trust account reach a cross-tenant read?
   - Mechanism: signup → attacker-controlled sort input → SQL injection → data access, with each required precondition stated. Disposable email alone is not a security vulnerability; absence of tenant context is a separate authorization defect.
   - Principle: identify the trust boundary at every transition. Separate independent weaknesses from prerequisites established by a reproduction.
   - Figure: attack-chain graph with each edge labelled by the capability gained, and the corresponding control that breaks it. Do not imply every signup can reach every later stage.
5. **"Most attacks never reach the password check"**
   - Working title until measurements exist: **"What runs before the password check?"**
   - Question: which inexpensive controls can reject abusive traffic before costly credential processing?
   - Mechanism: illustrate a possible ordering of network policy, abuse limits, adaptive challenge and credential check. The correct order depends on the system.
   - Figure: staged flow with rejection branches. Use a quantitatively scaled funnel only with measured counts, a defined time window and a stated denominator; otherwise show no widths or percentages.
   - Limit: rejection volume alone does not measure prevented compromise or legitimate-user impact.

## Series idea

Use a recurring case-note format without promising a weekly cadence. Target 600–1,000 words for a single mechanism; allow more when the normalization model needs explanation. Each post has exactly three TL;DR bullets, one main explanatory visual, minimal code, a serious counter-argument and 2–4 falsifiable closing rules. Label composites and illustrative quantities; keep measured results separate from recommendations.
