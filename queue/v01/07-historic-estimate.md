---
repo: /home/nig/cable-globe
branch: gamecoder/cable-globe-v01
files: data/historic-cables.json src/historic.ts scripts/bake-historic.mjs
read: src/ui/timeline.ts SOURCES.md
ctx: 32k
title: CG 07: Landmark historic cables (ESTIMATE routes)
---
# CG 07 · Historic landmark cables, ESTIMATE routes

Depends on: none. Files you may edit: `data/historic-cables.json` `src/historic.ts` `scripts/bake-historic.mjs` only.

## Goal
Commit a small set of **landmark** historic cables with landing points and **ESTIMATE** routes that follow the shelf, **not** a pure great-circle across an ocean basin. Ask nothing of atlantic-cable.com scans (do not copy their images or long verbatim text). You may use public-domain facts and the LoC 1858 chart as a reference for terminals (https://www.loc.gov/item/99466769).

Required landmarks (dates from the brief):
- Dover–Calais, 28 Aug 1850, failed within a day (`inServiceTo` the same day or 1850).
- Dover–Calais lasting, 1851.
- 1858 transatlantic (weeks only).
- 1866 first lasting Atlantic cable.
- TAT-1, 25 Sep 1956, Oban–Clarenville, 36 voice channels.
- TAT-8, 14 Dec 1988, first transatlantic fibre, 280 Mbit/s, ~40,000 channels.

Landing coordinates should come from well-known published landings (Oban, Clarenville, Dover, Calais, etc.). If a mid-ocean waypoint is not sourced, use a shallow **shelf-following** polyline labelled ESTIMATE, not a single geodesic.

## Steps
1. Fill `data/historic-cables.json` as a FeatureCollection with properties: name, inServiceFrom, inServiceTo (nullable), capacityNote, `estimate: true`, `source` URLs, status (failed-early / in-service / retired).
2. `src/historic.ts`: `loadHistoric()`, `visibleInYear` should defer to `src/ui/timeline.ts` (import; do not edit timeline.ts here).
3. `scripts/bake-historic.mjs --dry-run` exits 0; the committed JSON is the source of truth (no TeleGeography bake).

## Acceptance
- 1850 shows the failed Dover–Calais attempt, not TAT-1. 1851 can show the lasting Channel cable. 1955 hides TAT-1; 1956 shows it.
- `npm run build` passes.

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
