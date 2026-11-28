# Outline: "You Locked the Admin Page. The Attacker Used the API."

Status: outline only. Follows `data/reference/voice-guide.md`. Generic only: no employer, product, repo, date, IP or real count. The scenario is a labelled composite, every number illustrative and marked as such.

## Frontmatter (draft)

- title: "You Locked the Admin Page. The Attacker Used the API."
- description: "A VPN on the admin page did not protect the login endpoint behind it, and a firewall rule that matched raw strings lost to URL encoding twice. Allowlisting by source beat trying to recognise every bad spelling."
- tags: ["Security", "WAF", "Web Development", "Authentication", "Defense in Depth"]
- author: "Kelvin You"

## TL;DR (exactly 3 bullets)

1. Concrete situation: a typical web app restricted its admin page to a VPN, but the login API behind that page stayed public, so scripts could guess passwords without ever loading the page.
2. Mechanism and fix: a WAF rule that compared raw path strings was bypassed by URL encoding, then by double encoding. Checking the source IP at the application layer made the spelling irrelevant.
3. Real lesson: protect the capability (who may call this endpoint), not the page that happens to expose it; and prefer an allowlist of who is allowed over a denylist of what looks bad.

## Cold open (second person, no preamble)

You put the admin panel behind a VPN and check it from a coffee shop: blocked. Done. The login form is blocked. The endpoint the form posts to is not. (Labelled illustrative: an attacker needs no browser, only a script that sends POST requests.)

## ## The page was never the door

- Page route and API route are two doors to one room. Diagram: `/admin` (VPN) vs `/api/login` (public) both reaching the same auth handler.
- Per-account lockout (e.g. 5 wrong tries, 10 minute lock) counts per account. Guessing one password across many accounts never trips it. No IP rate limit, no CAPTCHA.
- Illustrative arithmetic: a few hundred guesses a day for weeks beats a weak password eventually. Mark numbers "illustrative, not from a specific incident".
- Fix #1: extend the restriction from `/admin/*` to `/api/*`, and invalidate sessions of suspect accounts (changing a password does not log out an existing session).

## ## Why the firewall rule lost to a spelling change

Real, original code/config (not copied from any employer):

```text
# WAF rule (denylist on the raw string)
if path.startswith("/api/users"): block
```

```text
GET /api/users/me        -> blocked
GET /api/%75sers/me      -> allowed   (%75 is "u")
```

- The WAF compared the raw string; the backend decoded it before routing. Same request, two different readings.
- Second round, double encoding: `%252e%252e%252f` decodes once to `%2e%2e%2f` (passes a check that looks for `../`), then a later component decodes again to `../`.
- Each patch ("also block `%2e`") only adds one more spelling to a list that never ends.

## ## The fix: decide on who, not on what it looks like

```text
def allow(request):
    path = fully_decode(request.path)      # loop until it stops changing
    if is_private_route(path):
        return request.source_ip in VPN_EGRESS_IPS
    return True
```

- The check no longer cares how the path was spelled, only that the route is private and the caller is not on the allowlist.
- Keep a second layer for the routes that must stay public (static assets): reject encoded separators and `..` after full decode, log every blocked probe at error level so scanning is visible.
- Honest limit: an IP allowlist protects nothing if the VPN egress is shared with untrusted users, and it is not authentication. The endpoint still needs real auth behind it.

## ## The transferable part

2 to 4 bold-lede rules, each falsifiable:

- **Protect the endpoint, not the page.** Test: from outside the VPN, call every route the admin UI calls with curl. If any returns anything but 403, the restriction is decoration.
- **Allowlist the caller before you denylist the spelling.** Test: take your WAF's blocked path and re-send it percent-encoded once and twice. If it passes, the rule was matching text.
- **Decode once, in one place, before every check.** Test: grep for two components that each decode the path. Two decoders means two readings of the same request.
- **Count guesses per source, not only per account.** Test: replay one password across 50 usernames from one IP. If nothing throttles it, the lockout only protects against a single-account attacker.

## Measured vs argued (explicit section or closing line)

- Measured: the encoding examples above, which anyone can reproduce against a test server.
- Argued: that allowlisting is the better default. I have no ablation comparing the two approaches across many systems.

## Counter-argument to take seriously

"A well-maintained WAF with managed rule sets handles encoding for you." Answer: managed rules cover known spellings and are valuable as a layer, but they are still a denylist, so the design should not depend on them being complete.

## Checks before drafting

- Zero company names, product names, repo names, real dates, IPs or counts.
- No "it's not X, it's Y" constructions, no exclamation marks, no emoji.
- Sentence median around 17 words; split anything over about 36.
- Em dashes allowed.
- Add a 3-line "What is a WAF" aside near the first mention.
