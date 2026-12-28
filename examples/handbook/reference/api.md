# HTTP API

## Authentication

Send the access token in the `Authorization` header. Tokens expire after 15 minutes; use the refresh endpoint to get another one.

## Rate limits

Each client can make 120 requests per minute. Above that, the API answers `429` with a `Retry-After` header.

## Idempotency

`POST /orders` requires an `Idempotency-Key` header. Repeating a request with the same key within 24 hours returns the first answer and creates nothing new.

## Pagination

Lists use a cursor. Pass `next` from the last answer as `after`. The page size is 50, and the maximum is 200.

## Errors

Errors follow RFC 9457, with `type`, `title`, `status` and `detail`.
