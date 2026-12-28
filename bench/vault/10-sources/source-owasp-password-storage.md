---
type: source
scope: global
status: canonical
summary: "OWASP guidance on hashing passwords, with the Argon2id parameters we adopted."
owner: team
updated: 2026-01-20
review_by: 2027-01-20
sources: ["https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html"]
supersedes: []
related: ["[[short-lived-tokens-with-refresh]]"]
---

# OWASP: storing passwords

Notes from the OWASP Password Storage cheat sheet, read when we replaced the login service.

## Recommendation we follow

Argon2id with at least 19 MiB of memory, 2 iterations and 1 degree of parallelism. The hash string carries its own salt and parameters, so we store a single column, `password_hash`.

## When Argon2id is not available

The sheet lists scrypt next, then bcrypt with a work factor of 10 or more for legacy systems. bcrypt has a trap: most implementations only look at the first 72 bytes of input, so a long passphrase is silently cut.

## Upgrading old hashes

We cannot rehash without the plain password. The practical route is to verify with the old algorithm at the next successful login and write the new hash in the same transaction. Accounts idle for 12 months get a forced reset instead.

## Pepper

Optional. If used, it must live outside the database. We decided not to use one for now because rotating it means resetting everybody.

What happens after the login succeeds is covered in [[short-lived-tokens-with-refresh]].
