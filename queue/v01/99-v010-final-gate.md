# CG 99 · v0.1.0 manual final gate

**Do not copy this file into pending/.** The daemon never pushes and never commits to `main`.

After 01–11 on `gamecoder/cable-globe-v01`:

1. `flock /tmp/nigian-heavy-tests.lock timeout 900 bash -lc 'cd /home/nig/cable-globe && npm test && npm run build'`
2. Dry-run all bake scripts. Global OSM must not target `127.0.0.1:12346`.
3. Grep the repo (excluding node_modules) for TeleGeography: only prohibition / licence text, no data files.
4. Optional playtest on port 5189; then kill the server. Check 1850–now slider, GEBCO or fallback, Options Clear, Tonga scenario, ESTIMATE historic routes, ODbL footer.
5. Human review of SOURCES.md. Nigel (or the owning bot, if asked) may push and tag `v0.1.0`.
