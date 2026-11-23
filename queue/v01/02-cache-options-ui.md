---
repo: /home/nig/cable-globe
branch: gamecoder/cable-globe-v01
files: src/ui/options.ts index.html src/style.css
read: src/map/MapCache.ts
ctx: 32k
title: CG 02: Options panel cache size and Clear
---
# CG 02 · Options: 16 GB cache, persist, Clear

Depends on: 01. Files you may edit: `src/ui/options.ts` `index.html` `src/style.css` only.

## Goal
Options shows size of 16 GB, tile count, persist grant, notice, and Clear. The note says GEBCO tiles may be cached; Bing, Cesium ion and Google 3D Tiles are never written to IndexedDB or an exe disk folder.

## Current behaviour
- IDs and `bindOptions` already exist. Polish formatting (after Clear: `0 B of 16 GB`, count `0`) and the note above. Do not cover the year slider in `#top`.

## Acceptance
- `npm test` and `npm run build` pass.

## Current behaviour
- `index.html` already has `#optBtn`, `#options` (hidden), `#mcSize`, `#mcCount`, `#mcPersist`, `#mcNotice`, `#mcClear`, and a short note about GEBCO vs Bing/Cesium/Google.
- `src/ui/options.ts` already binds those IDs to `cacheStats`, `clearMapCache`, and `askPersist`.
- The year slider lives in `#top` (`#year`, `#yearVal`). Do not wrap the header so the slider disappears at 1600×1000.

## Steps
1. In `index.html`, keep a Map cache heading and this exact policy in the note: GEBCO (public domain) may be stored in the 16 GB LRU; Bing, Cesium ion and Google 3D Tiles are never written to IndexedDB or to an exe disk folder (HTTP cache headers only).
2. In `src/ui/options.ts`, format bytes with one decimal for KB/MB and two for GB. After Clear, size must read like `0 B of 16 GB` (or `0.00 GB of 16 GB`) and count `0`. Show `cacheNotice` in `#mcNotice`.
3. In `src/style.css`, keep `#options` on the right and below the header; it must not cover the year slider.

## Acceptance (repeated)
- Options still opens from the existing Options button.
- `npm test` and `npm run build` pass. No new dependencies.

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
