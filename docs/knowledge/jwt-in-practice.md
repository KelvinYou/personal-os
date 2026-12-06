---
type: howto
status: active
summary: Use JWTs as short-lived in-memory access tokens with a rotating httpOnly refresh cookie, keep the payload minimal, validate alg server-side, and pick sessions instead when you need instant revocation.
updated: 2026-12-06
---

# JWT in practice

For what a JWT is, read [RFC 7519](https://datatracker.ietf.org/doc/html/rfc7519).
This note covers the decisions that matter when shipping one.

## Token strategy

```mermaid
sequenceDiagram
    participant User
    participant Client
    participant AuthServer
    participant API

    User->>Client: login with username and password
    Client->>AuthServer: POST /auth/login
    AuthServer-->>Client: access token 15 min, refresh token 7 days in httpOnly cookie
    Client->>API: GET /me with Bearer access token
    API-->>Client: 200 OK
    Note over Client,API: access token expires
    Client->>AuthServer: POST /auth/refresh, cookie sent automatically
    AuthServer-->>Client: new access token
```

- **Access token:** short-lived (15 minutes), held in memory, never in
  `localStorage`.
- **Refresh token:** longer-lived (7 days), in an `httpOnly` cookie that
  JavaScript cannot read.

## Where to store tokens

| Location | XSS risk | CSRF risk | Verdict |
|---|---|---|---|
| `localStorage` | High | None | Never for auth tokens |
| `sessionStorage` | High | None | Never for auth tokens |
| `httpOnly` cookie | None | Medium | Fine for refresh tokens, with `SameSite=Strict` |
| In-memory variable | Low | None | Best for access tokens |

## Gotchas

1. **Payload bloat.** The token rides on every request. Keep it to `sub`,
   `exp`, `iat` and one or two app claims, not roles, permissions and profile
   data.
2. **A valid JWT can't be revoked.** A stolen token works until it expires.
   Mitigate with a short `exp`, a `jti` revocation list in Redis, or accept the
   risk on low-value endpoints.
3. **Algorithm confusion.** Validate `alg` on the server; never trust the
   token header's choice. `RS256` for multi-service public-key setups, `HS256`
   for a single service.
4. **Clock skew** between the issuer and the validator: allow a small leeway
   (about 30 seconds), no more.

## JWT or sessions

| Situation | JWT | Session |
|---|---|---|
| Stateless APIs or microservices | Yes | Needs a shared session store |
| Instant revocation required | No | Yes |
| Mobile clients | Yes | Workable |
| Monolith with Redis available | Either | Simpler |

The surrounding endpoint checks (authorization per resource, rate limits,
validation) are in [API endpoint security](api-endpoint-security.md). See also
the [OWASP JWT cheat sheet](https://cheatsheetseries.owasp.org/cheatsheets/JSON_Web_Token_for_Java_Cheat_Sheet.html).
