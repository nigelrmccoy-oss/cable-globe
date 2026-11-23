---
repo: /home/nig/cable-globe
branch: gamecoder/cable-globe-v01
files: SOURCES.md index.html src/main.ts
ctx: 32k
title: CG 10: Attribution; no TeleGeography
---
# CG 10 · Attribution and the TeleGeography red line

Depends on: prior data prompts. Files you may edit: `SOURCES.md` `index.html` `src/main.ts` only.

## Goal
The footer always includes © OpenStreetMap contributors, GEBCO (public domain), EMODnet (CC BY 4.0) if used, GEM pipelines (CC BY 4.0) if used, NOAA if used, and “No TeleGeography.” SOURCES.md keeps the licence red line at the top and lists every layer actually wired as “used in:”. Historic routes stay ESTIMATE. Do not add a TeleGeography thank-you or map credit, even as “inspiration”.

## Current behaviour
- README and SOURCES already forbid TeleGeography. Footer strings exist in both `index.html` and `src/main.ts` and should be reconciled.

## Steps
1. Reconcile footer strings; include “See SOURCES.md.”
2. Update used-in notes. Keep the Baltic “no conclusive public proof” sentence if you mention that event. Keep atlantic-cable.com “ask before copying scans.”
3. Confirm no data file is a renamed TeleGeography KML/GeoJSON (do not add one).

## Acceptance
- `npm run build` passes. A grep of the three edited files for `TeleGeography` only appears in the prohibition sense.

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
