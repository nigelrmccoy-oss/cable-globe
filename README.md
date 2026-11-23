# Cable Globe

Unofficial globe of undersea and related cable infrastructure, with a history layer from the first telegraph cables (1850) to now. Browser sim: Vite + TypeScript + Three.js globe (as scoped for v0.1). **Not affiliated with any cable operator or TeleGeography.**

Version **v0.1.0** — scaffold. v0.1 playable scope is implemented on `gamecoder/cable-globe-v01` via [`queue/v01/`](queue/v01/).

## Licence red line

**Do not bake, scrape, or redistribute TeleGeography Submarine Cable Map data.** Their database is subscriber-only; geocoded use needs an annual licence. Use only the open layers listed in [SOURCES.md](SOURCES.md).

## Run

```bash
npm install
npm test
npm run dev    # http://127.0.0.1:5189/
```

Work on **nigian**. Kill servers you start. Heavy checks: `flock /tmp/nigian-heavy-tests.lock timeout 900 …`.

## Map cache and OSM

16 GB LRU, IndexedDB + `navigator.storage.persist()`, version-prefixed keys, cache-first, size + Clear in Options. GEBCO tiles may be cached. **No disk/IDB caching of Bing, Cesium ion, or Google 3D Tiles.**

OSM `submarine=yes` ways are queried through **public** Overpass mirrors. The nigian Ontario Overpass (`http://127.0.0.1:12346/api/interpreter`) covers Ontario only and must not be used for a global extract. Never touch the overpass-ontario container. After 3 missed tiles a mirror cools down. ODbL attribution required.

## v0.1

- GEBCO bathymetry tiles (public domain).
- OSM / EMODnet / GEM pipeline / NOAA Marine Cadastre open layers.
- Landmark historic cables with **ESTIMATE** routes (landing points, follow the shelf, not a great circle): Dover–Calais 1850/51, 1858 Atlantic, 1866 lasting Atlantic, TAT-1 (1956), TAT-8 (1988).
- Timeline slider 1850–present.
- One cut/repair scenario (Tonga 15 Jan–22 Feb 2022 is the default in the prompt pack).

## Licence

MIT for the code. Data keeps ODbL / CC BY 4.0 / public-domain terms.
