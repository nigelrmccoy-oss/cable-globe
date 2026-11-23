---
repo: /home/nig/cable-globe
branch: gamecoder/cable-globe-v01
files: scripts/bake-noaa-cadastre.mjs src/layers.ts
read: SOURCES.md
ctx: 32k
title: CG 06: NOAA Marine Cadastre cables (US)
---
# CG 06 · NOAA Marine Cadastre (US waters)

Depends on: none. Files you may edit: `scripts/bake-noaa-cadastre.mjs` `src/layers.ts` only.

## Goal
US-waters cable data from https://www.fisheries.noaa.gov/inport/item/66190 can be baked as its own layer. Coverage is **US waters**, not the world — the legend must say so. `--dry-run` no network. Follow whatever public-use terms the item states (usually public US government work). Still no TeleGeography.

## Steps
1. Dry-run prints the InPort URL and exits 0. Live run may download an official shapefile/geojson if it is publicly reachable without a key; otherwise leave a parser and a fixture empty FeatureCollection rather than scraping a random unofficial copy.
2. `parseNoaaCadastre` in `src/layers.ts` plus a `coverage: 'US waters'` field.

## Acceptance
- Dry-run exits 0. `npm run build` passes. No global completeness claim.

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
