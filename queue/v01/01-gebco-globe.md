---
repo: /home/nig/cable-globe
branch: gamecoder/cable-globe-v01
files: src/globe.ts src/main.ts src/map/MapCache.ts
read: SOURCES.md
ctx: 32k
title: CG 01: Three.js globe with cacheable GEBCO tiles
---
# CG 01 · GEBCO bathymetry on the Three.js globe

Depends on: none. Files you may edit: `src/globe.ts` `src/main.ts` `src/map/MapCache.ts` only.

## Goal
The spinning sphere shows **GEBCO** bathymetry (public domain) as a texture or tiled colouring, fetched with **cache-first** keys `v1:gebco:…` under the 16 GB LRU. `mayPersist` already allows GEBCO and blocks Cesium ion / Bing / Google 3D Tiles — do not weaken that. WMS: https://www.gebco.net/data-products/gebco-web-services/web-map-service

## Current behaviour
- `src/main.ts` builds a blue `SphereGeometry` and rotates it. `src/globe.ts` is a stub. `bindCache('cable-globe-map')` exists but is not used for imagery yet.

## Steps
1. Fill `src/globe.ts` with `createGlobe(scene, cache)` that textures the sphere. A first v0.1 path may load a **single** low-resolution GEBCO world image or a few WMS tiles (not a tight zoom scrape). If the network is unavailable at runtime, keep the solid-blue fallback and a footer/hud note “GEBCO not loaded”.
2. Use `cache.cachedFetch` or `cacheGet`/`cachePut` only when `mayPersist(url)` is true. Never put an Ion/Bing/Google URL in the cache even if someone passes one later.
3. Hook `createGlobe` from `src/main.ts` without dropping the timeline slider hook already in `main.ts`. Do not add Cesium.

## Acceptance
- `mayPersist('https://wms.gebco.net/mapserv?layer=gebco')` stays true; Ion stays false (`npm test` already checks this — do not remove it).
- `npm test` and `npm run build` pass. No new key-gated services.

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
