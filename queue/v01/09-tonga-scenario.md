---
repo: /home/nig/cable-globe
branch: gamecoder/cable-globe-v01
files: src/scenarios.ts src/main.ts
read: src/ui/timeline.ts SOURCES.md
ctx: 32k
title: CG 09: Tonga 2022 cut and repair scenario
---
# CG 09 · Tonga cut / repair scenario

Depends on: 08. Files you may edit: `src/scenarios.ts` `src/main.ts` only.

## Goal
One replayable scenario: the Tonga volcanic eruption isolation, **15 Jan–22 Feb 2022**, when the kingdom’s international cable was cut and later repaired. The slider (or a scenario clock) can jump through that window. HUD `#kpiScenario` reads `Tonga 2022`. Do not invent the exact break coordinates if you do not have an open-licensed point — you may dim the international link as a whole and show dates + a short factual caption with a `source` field.

Do **not** implement Baltic Nov 2024 as if sabotage were proven. Do not pull TeleGeography outage maps.

## Steps
1. `src/scenarios.ts`: `applyScenario('tonga-2022')` sets the year to 2022, marks the Tonga international link as cut from 15 Jan, repaired 22 Feb, and exposes a small day index or two buttons (cut / repaired). Caption must not over-claim.
2. `src/main.ts` adds a control to start/stop the scenario. Stopping clears the caption and returns the year slider to user control.
3. Repair-ship counts (~77 cable ships, ~22 repair, SubTel via Verge 2024) may appear as an ESTIMATE footnote only if cited; do not animate a fake fleet unless you also invent no positions.

## Acceptance
- Scenario label updates. Timeline tests still pass. `npm test` and `npm run build` pass.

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
