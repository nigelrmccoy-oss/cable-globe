---
repo: /home/nig/cable-globe
branch: gamecoder/cable-globe-v01
files: src/ui/timeline.ts src/main.ts src/historic.ts
read: data/historic-cables.json
ctx: 32k
title: CG 08: 1850–now timeline filters visible cables
---
# CG 08 · Timeline slider

Depends on: 07. Files you may edit: `src/ui/timeline.ts` `src/main.ts` `src/historic.ts` only.

## Goal
The existing `#year` range input (min 1850, max 2026) filters historic cables (and, if already drawn, modern layers that have an `inServiceFrom`). `#yearVal` and `#kpiYear` stay in sync. `visibleInYear` already exists and is unit-tested — do not break 1850/1851/1956 cases.

## Current behaviour
- `src/main.ts` already wires the range input to `setYear` / `currentYear`. It does not yet hide/show cable meshes.

## Steps
1. When the slider moves, update which historic polylines are visible using `visibleInYear`. Modern OSM/EMODnet layers without a start year can remain visible only at years ≥ a documented default (e.g. 1990 or “now only”) — if you cannot source a start year, show them only when the slider is at the maximum year, and say so in a comment (ESTIMATE policy, not a fake commission date).
2. `#kpiHistoric` should show the count of visible historic landmarks.
3. Keep YEAR_MIN/MAX 1850 and 2026 unless the clock year needs a comment (do not invent a new max every prompt; 2026 is fine).

## Acceptance
- Existing timeline unit tests still pass. `npm test` and `npm run build` pass.

## Global rules
- Do not push. Do not commit (the queue commits after gates). Do not touch `main`/`master`.
- Do not edit hydro-lines, wwtp-na, or any repo other than this one.
- Edit only the files listed in `files:`. If you need a test update, it must already be in `files:`.
- Work on nigian. No Cursor, no cloud, no API keys, no secrets in the repo.
- Public sources only. Mark **ESTIMATE** and **CONFLICT**. Do not invent coordinates, capacities, or lengths.
- Never touch the overpass-ontario container.
- Ontario OSM uses `http://127.0.0.1:12346/api/interpreter` first, then public mirrors. After 3 missed tiles, cool that mirror. The Ontario extract must not be used for a China or global bbox.
- Cache: 16 GB LRU, IndexedDB + `navigator.storage.persist()`, version-prefixed keys, cache-first, size + Clear in Options. Never persist Bing, Cesium ion, or Google 3D Tiles.
- Wrap heavy runs in `flock /tmp/nigian-heavy-tests.lock timeout 900 <cmd>`. Kill any server you start.
- `npm test` and `npm run build` must still pass.
- Keep the unofficial / not-affiliated wording.
