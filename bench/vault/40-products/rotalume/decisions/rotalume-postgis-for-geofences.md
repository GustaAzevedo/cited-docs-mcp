---
type: adr
scope: rotalume
status: canonical
summary: "Geofence checks run in PostGIS instead of an external geo service."
owner: team
updated: 2026-08-06
review_by: 2027-08-06
sources: []
supersedes: []
related: ["[[rotalume-rastreio-em-tempo-real]]"]
---

# Decision: PostGIS for geofences

## Need

Know when a vehicle enters a depot, a customer area or a restricted zone. About 6,400 active polygons and 900 position updates per second at peak.

## Options

- A hosted geofencing API: quoted at US$ 2,300 a month at our volume, and it would receive every driver position.
- H3 cells in Redis: very fast, but borders are approximate, and depots share walls.
- PostGIS in the database we already run.

## Decision

PostGIS with a GiST index and `ST_Covers(area, point)` on `geography` columns. Median check 1.8 ms, p99 9 ms.

## Avoiding flapping

GPS noise near a border produced enter/exit pairs every few seconds. A crossing only counts after 3 consecutive points on the new side, or 45 seconds.

## Revisit when

Updates pass 5,000 per second, or p99 stays above 25 ms for a week. H3 as a first filter in front of PostGIS would be the next step.

Positions come from [[rotalume-rastreio-em-tempo-real]].
