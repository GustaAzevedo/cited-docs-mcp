# Deployment

## Release window

Releases go out from Monday to Thursday, between 09:00 and 16:00 UTC. Fridays are only for urgent fixes.

## Steps

1. Merge to `main`. The pipeline builds one image and tests it.
2. Approve the staging step. The smoke tests run by themselves.
3. Approve production. Traffic moves to the new version in steps of 10%, 50% and 100%.

## Rollback

Run `harbor release undo`. It points traffic back to the previous image in less than a minute. Database migrations are not undone, so each one must work with the previous version too.

## Feature flags

Every risky change ships behind a flag that starts off. Remove the flag within 30 days of turning it on for everyone.
