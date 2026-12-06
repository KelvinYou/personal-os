---
type: reference
status: active
summary: A working security checklist for building or reviewing an API endpoint — HTTPS, boundary validation, per-resource authorization, rate limits, safe errors and versioning — with the gaps most often skipped.
updated: 2026-12-06
---

# API endpoint security

A working checklist, not theory: what to verify when building or reviewing an
API endpoint.

## Non-negotiable

- **HTTPS everywhere**, internal APIs included.
- **Validate input at the boundary**: type, length and format, before it
  touches logic or the database.
- **Authentication**: short-lived JWT plus refresh tokens (see
  [JWT in practice](jwt-in-practice.md)), or OAuth2 for third parties.
- **Authorization on every endpoint**: "may this user do this action on this
  specific resource?", not just "is this user logged in?".
- **Rate limiting** per user and per IP, against brute force and scraping.
- **Safe errors**: never return stack traces or internal details.

## Commonly skipped

- **Versioning from day one** (`/v1/`): unversioned changes break clients.
- **Scoped API keys**: separate read-only and read-write keys; no integration
  gets full access by default.
- **Broken object-level authorization**, the first item of the
  [OWASP API Security Top 10 (2023)](https://owasp.org/API-Security/editions/2023/en/0x00-header/):
  an endpoint checks that the caller is authenticated but not that the object
  ID in the request belongs to them.

## Infrastructure layer

- An **API gateway** centralises authentication, rate limiting and logging
  instead of re-implementing them per service.
- **IP allowlists** for admin and internal endpoints.
- **WebAuthn / passkeys** for user-facing sign-in without passwords.

## Review checklist for a new endpoint

- [ ] Authentication required?
- [ ] Authorization checked for *this* resource, not any resource of the type?
- [ ] Every input validated before the database?
- [ ] Response leaks no sensitive fields?
- [ ] Rate limited?
- [ ] Under a versioned path?

Retries on endpoints that charge money or send notifications also need an
idempotency key; see pattern 7 in
[High-concurrency backend patterns](high-concurrency-backend-patterns.md).
Security sits fourth in the general [code review order](code-review-priorities.md).
