---
type: stack
scope: global
status: canonical
summary: "Access tokens last 10 minutes; rotating refresh tokens last 14 days and detect reuse."
owner: team
updated: 2026-07-15
review_by: 2027-01-15
sources: ["[[source-owasp-password-storage]]"]
supersedes: ["[[jwt-24h-sessions]]"]
related: ["[[source-owasp-password-storage]]", "[[rotacao-de-chaves]]"]
---

# Short-lived tokens with refresh

Applies to every product with a login. It replaced long-lived JWTs after we could not cut off a lost laptop for a whole day.

## Lifetimes

- Access token: JWT signed with ES256, 10 minutes.
- Refresh token: opaque, 256 random bits, 14 days, stored hashed.

## Rotation and reuse detection

Each refresh returns a new refresh token and burns the old one. If a burned token shows up again, somebody copied it: we revoke the whole family and the user signs in again. A grace period of 20 seconds covers two tabs refreshing at once.

## Storage on the client

Browser: refresh token in an `HttpOnly; Secure; SameSite=Strict` cookie, access token in memory only. Never `localStorage`.

## Revocation

Deleting the family row ends a session within 10 minutes at worst. Clinaro checks the family on sensitive routes, so there it is immediate.

Signing keys follow [[rotacao-de-chaves]].
