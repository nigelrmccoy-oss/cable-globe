---
repo: /home/nig/cable-globe
branch: gamecoder/cable-globe-v01
files: scripts/bake-osm-cables.mjs src/layers.ts
read: src/map/OverpassClient.ts SOURCES.md
ctx: 32k
title: CG 03: OSM submarine=yes via public Overpass
---
# CG 03 · OSM submarine cables (public Overpass only)

Depends on: 02. Files you may edit: `scripts/bake-osm-cables.mjs` `src/layers.ts` only.

## Goal
Bake OSM ways with `submarine=yes` (telecom, power and pipelines are mixed — **keep the tags**, do not relabel everything as telecom) from **public** Overpass mirrors. The Ontario Overpass (`http://127.0.0.1:12346/api/interpreter`) covers Ontario only and **must not** be used for a global extract. After 3 missed tiles, the shared cooldown applies. ODbL: © OpenStreetMap contributors. `--dry-run` is network-free. A global extract is large — v0.1 should either (a) use a tight query (e.g. `route=submarine` / cables with a name, or a bbox pack you document) or (b) write a script that can be run later and ship a tiny committed sample FeatureCollection in a comment or in `src/layers.ts` as `demoOsmCables()` clearly marked as a sample, not the world network.

## Steps
1. Replace `scripts/bake-osm-cables.mjs`. Dry-run prints QL and **public** mirror URLs only (no 12346 for the default global query). Live run writes `data/osm-submarine.json` via temp+rename if a fetch succeeds; do not wipe a previous file on failure.
2. `src/layers.ts`: `parseOsmSubmarine(geojson)`, classify by tags (`telecom` / `power` / `pipeline` / `unknown`), `attribution` ODbL.

## Acceptance
- `node scripts/bake-osm-cables.mjs --dry-run` exits 0 and does not name the Ontario local interpreter as a destination for the global query.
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
