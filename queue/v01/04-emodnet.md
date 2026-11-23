---
repo: /home/nig/cable-globe
branch: gamecoder/cable-globe-v01
files: scripts/bake-emodnet.mjs src/layers.ts
read: SOURCES.md
ctx: 32k
title: CG 04: EMODnet telecom, power, pipelines
---
# CG 04 · EMODnet Human Activities (CC BY 4.0)

Depends on: none (can land beside 03). Files you may edit: `scripts/bake-emodnet.mjs` `src/layers.ts` only.

## Goal
Integrate EMODnet actual-route layers, CC BY 4.0 (note: Dutch telecom was removed from some layers). Records:
- https://ows.emodnet-humanactivities.eu/geonetwork/srv/api/records/39ebe289-410b-4a5d-88a4-51bfcde538de
- https://ows.emodnet-humanactivities.eu/geonetwork/srv/api/records/41b339f8-b29c-4550-b787-3d68f08fdbcc
- https://ows.emodnet-humanactivities.eu/geonetwork/srv/api/records/aca3dd01-77ac-47fe-8291-6ca916daaa6d

`--dry-run` no network. A live bake may download a reasonable GeoJSON/WFS extract; if the dataset is huge, document a v0.1 geographic or attribute filter rather than silently dropping routes. Credit EMODnet CC BY 4.0. **Not TeleGeography.**

## Steps
1. `scripts/bake-emodnet.mjs` with `--dry-run` printing the three record URLs and intended WFS/download endpoints, exit 0.
2. In `src/layers.ts`, add `parseEmodnet(geojson)` and keep OSM and EMODnet as separate layer flags (they will overlap; both can be shown, with source on the faceplate later). Do not invent routes that are not in the file.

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
