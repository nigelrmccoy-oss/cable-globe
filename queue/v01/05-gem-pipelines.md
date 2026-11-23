---
repo: /home/nig/cable-globe
branch: gamecoder/cable-globe-v01
files: scripts/bake-gem-pipelines.mjs src/layers.ts
read: SOURCES.md
ctx: 32k
title: CG 05: GEM GOIT/GGIT pipeline routes
---
# CG 05 · GEM pipelines (CC BY 4.0)

Depends on: none. Files you may edit: `scripts/bake-gem-pipelines.mjs` `src/layers.ts` only.

## Goal
Submarine and onshore pipeline routes from https://github.com/GlobalEnergyMonitor/GOIT-GGIT-pipeline-routes (CC BY 4.0) can be loaded as a separate layer. `--dry-run` no network. Do not relicense GEM as MIT. This is pipelines, not telecom cables — keep the legend honest.

## Steps
1. Bake script dry-run prints the GitHub repo URL and intended file path in that repo, exits 0. Live run may fetch a public geojson/gpkg if no key is required, write `data/gem-pipelines.json` via temp+rename, optionally filtered to `subsea` / offshore if a tag exists (document the filter).
2. `src/layers.ts`: `parseGemPipelines`, `credit: GEM GOIT/GGIT (CC BY 4.0)`.

## Acceptance
- Dry-run exits 0. `npm run build` passes.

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
