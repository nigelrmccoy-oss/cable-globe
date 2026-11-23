---
repo: /home/nig/cable-globe
branch: gamecoder/cable-globe-v01
files: tests/run.ts scripts/bake-osm-cables.mjs
ctx: 32k
title: CG 11: Tests for timeline, cache, and dry-run bake
---
# CG 11 · Tests

Depends on: 08. Files you may edit: `tests/run.ts` `scripts/bake-osm-cables.mjs` only.

## Goal
`npm test` still covers GEBCO mayPersist / Ion blocked, global Overpass not using 12346, and 1850–1956 visibility. Add: `loadHistoric` / `visibleInYear` against committed `data/historic-cables.json` (1850 failed Channel cable visible; TAT-1 not visible in 1850; TAT-1 visible in 1956), and `spawnSync` `node scripts/bake-osm-cables.mjs --dry-run` exit 0 with output that does not advertise the Ontario local interpreter as a global destination.

## Steps
1. Add those assertions. If historic JSON is still empty because prompt 07 failed, fail with a clear message (the pack requires the landmarks).
2. Do not hit the network.

## Acceptance
- `npm test` and `npm run build` pass without network.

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
