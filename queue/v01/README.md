# Cable Globe v0.1 — Game Coder prompt pack

Source of truth: `/home/nig/cable-globe/queue/v01/`. Desktop symlink: `~/Desktop/cable-globe-devstral-prompts`.
Branch: `gamecoder/cable-globe-v01`. Repo: `/home/nig/cable-globe`.

Enqueue **01–11 only** as `zzzz-cable-NN-<slug>.md` (after `zzzz-air-*` and `zzzz-grid-*`). **Do not enqueue `99-v010-final-gate.md` or this README.**

## Licence red line

**Do not bake, scrape, or redistribute TeleGeography Submarine Cable Map data.** Use only the open layers in SOURCES.md: OSM `submarine=yes` (public Overpass, not the Ontario extract), EMODnet (CC BY 4.0), GEM pipelines (CC BY 4.0), NOAA Marine Cadastre, GEBCO (public domain), and landmark historic cables with **ESTIMATE** routes.

## Run order

| # | File | Depends | Task |
|---|---|---|---|
| 01 | `01-gebco-globe.md` | none | Three.js globe + GEBCO tiles in the 16 GB cache |
| 02 | `02-cache-options-ui.md` | 01 | Options: size, persist, Clear |
| 03 | `03-osm-submarine.md` | 02 | OSM submarine=yes via public Overpass |
| 04 | `04-emodnet.md` | none | EMODnet telecom/power/pipelines |
| 05 | `05-gem-pipelines.md` | none | GEM GOIT/GGIT routes |
| 06 | `06-noaa-cadastre.md` | none | NOAA Marine Cadastre (US waters) |
| 07 | `07-historic-estimate.md` | none | Landmark historic cables, ESTIMATE routes |
| 08 | `08-timeline.md` | 07 | 1850–now slider filters visible cables |
| 09 | `09-tonga-scenario.md` | 08 | Tonga 2022 cut / repair scenario |
| 10 | `10-attribution.md` | all | Credits; no TeleGeography |
| 11 | `11-tests-polish.md` | 08 | Tests |
| 99 | `99-v010-final-gate.md` | 01–11 | **Manual. Not for pending/.** |

## Default scenario

Tonga, 15 Jan–22 Feb 2022. Other historic cuts (2008 Med, 2024 Red Sea, 2024 Baltic) are documented in SOURCES for later packs; do not assert blame for the Baltic cuts.
