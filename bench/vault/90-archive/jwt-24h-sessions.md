---
type: stack
scope: global
status: superseded
summary: "Sessions use a single JWT valid for 24 hours, without refresh."
owner: team
updated: 2025-07-03
review_by: 2026-01-03
sources: []
supersedes: []
related: ["[[source-owasp-password-storage]]"]
---

# Sessions with a 24-hour JWT

## How it works

After login the API returns one JWT signed with HS256 and valid for **24 hours**. The client sends it in the `Authorization` header. When it expires, the user signs in again.

## Why

- No session table and no lookup on each request.
- One token to explain, one to store.
- A working day fits inside the validity, so people sign in once each morning.

## Storage

The web apps keep the token in `localStorage`. Mobile uses the system keychain.

## Logging out

The client deletes the token. The server cannot invalidate it, so a copied token works until it expires. We accept this because the applications are used on company machines.

## Emergency

Changing the shared signing secret ends every session of every customer at once. It has not been needed so far.

Password storage is described in [[source-owasp-password-storage]].
