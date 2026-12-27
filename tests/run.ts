import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { CACHE_VERSION, CACHE_CAP_BYTES, mayPersist, cacheKey } from '../src/map/MapCache.ts';
import { LOCAL_ONTARIO, bboxIsOntario, defaultMirrors, pickMirrors, MISS_LIMIT } from '../src/map/OverpassClient.ts';
import { YEAR_MIN, YEAR_MAX, setYear, currentYear, visibleInYear } from '../src/ui/timeline.ts';
import { loadHistoric, visibleInYear as historicVisibleInYear } from '../src/historic.ts';
import { VIEW_REGIONS, DEFAULT_VIEW, tongaPhaseSevered } from '../src/viewRegions.ts';
import { buildCableCard, matchCableInfo } from '../src/cableCard.ts';

let failed = 0;
function check(name: string, fn: () => void): void {
  try { fn(); console.log('ok', name); }
  catch (e) { failed++; console.error('FAIL', name, e); }
}

check('cache and GEBCO may persist, Cesium ion may not', () => {
  assert.equal(CACHE_VERSION, 'v1');
  assert.equal(CACHE_CAP_BYTES, 16 * 1024 ** 3);
  assert.equal(cacheKey('gebco', 'wms:4/2/3'), 'v1:gebco:wms:4/2/3');
  assert.equal(mayPersist('https://wms.gebco.net/mapserv?layer=gebco'), true);
  assert.equal(mayPersist('https://api.cesium.com/v1/assets/1/endpoint'), false);
});

check('global cable Overpass must not use the Ontario extract', () => {
  assert.equal(LOCAL_ONTARIO, 'http://127.0.0.1:12346/api/interpreter');
  assert.equal(bboxIsOntario(-40, 30, 10, 55), false);
  assert.equal(pickMirrors(defaultMirrors(), 0, false).some((m) => m.ontarioOnly), false);
  assert.equal(MISS_LIMIT, 3);
});

check('timeline 1850–now and historic visibility', () => {
  assert.equal(YEAR_MIN, 1850);
  assert.equal(YEAR_MAX, 2026);
  setYear(1850);
  assert.equal(currentYear(), 1850);
  assert.equal(visibleInYear(1850, 1850, 1850), true); // failed Dover–Calais attempt, one day
  assert.equal(visibleInYear(1851, null, 1850), false);
  assert.equal(visibleInYear(1851, null, 1852), true);
  assert.equal(visibleInYear(1956, null, 1955), false);
  setYear(2026);
  assert.equal(visibleInYear(1956, null), true);
});

// loadHistoric() fetches /data/historic-cables.json; serve the committed file from disk so no network is used.
const historicPath = new URL('../data/historic-cables.json', import.meta.url);
const realFetch = globalThis.fetch;
globalThis.fetch = (async (input: unknown) => {
  if (String(input).endsWith('/data/historic-cables.json')) {
    return new Response(readFileSync(historicPath, 'utf8'), { status: 200 });
  }
  throw new Error(`network disabled in tests: ${String(input)}`);
}) as typeof fetch;
const historic = await loadHistoric();
globalThis.fetch = realFetch;

check('historic cables from committed data/historic-cables.json', () => {
  assert.ok(historic && historic.features.length > 0, 'data/historic-cables.json is empty: the landmark cables are required');
  const features = historic.features.map((f) => f.properties);
  const channel = features.find((p) => p.name.includes('Dover') && p.status === 'failed-early');
  const tat1 = features.find((p) => p.name === 'TAT-1');
  assert.ok(channel, 'failed 1850 Channel cable missing');
  assert.ok(tat1, 'TAT-1 missing');
  assert.equal(historicVisibleInYear(channel.inServiceFrom, channel.inServiceTo, 1850), true);
  assert.equal(historicVisibleInYear(tat1.inServiceFrom, tat1.inServiceTo, 1850), false);
  assert.equal(historicVisibleInYear(tat1.inServiceFrom, tat1.inServiceTo, 1956), true);
});

check('bake-osm-cables --dry-run exits 0 and does not advertise the Ontario local interpreter', () => {
  const r = spawnSync(process.execPath, ['scripts/bake-osm-cables.mjs', '--dry-run'], { encoding: 'utf8', timeout: 30000 });
  assert.equal(r.error, undefined, 'dry-run failed to start');
  assert.equal(r.status, 0, `dry-run exit ${r.status}: ${r.stderr}`);
  const out = `${r.stdout}${r.stderr}`;
  assert.equal(out.includes('12346'), false);
  assert.equal(out.includes('127.0.0.1'), false);
  assert.equal(out.includes(LOCAL_ONTARIO), false);
});

check('v0.2 region jumps cover Americas, Europe/Africa, Asia, Pacific/Tonga', () => {
  assert.deepEqual(VIEW_REGIONS.map((r) => r.label), ['Americas', 'Europe/Africa', 'Asia', 'Pacific/Tonga']);
  const tonga = VIEW_REGIONS.find((r) => r.id === 'pacific-tonga')!;
  assert.equal(tonga.lon, -178.4);
  assert.equal(DEFAULT_VIEW.distance, 3.2);
});

check('v0.2 Tonga timeline: outage severed, repaired in service', () => {
  assert.equal(tongaPhaseSevered('outage'), true);
  assert.equal(tongaPhaseSevered('repaired'), false);
});

check('v0.2 cable card shows landings from cable_info and ESTIMATE note', () => {
  const list = JSON.parse(readFileSync(new URL('../data/cable_info.json', import.meta.url), 'utf8'));
  assert.equal(matchCableInfo('TAT-1', list)?.id, 'tat-1');
  const hist = buildCableCard({ kind: 'historic', name: 'TAT-1', estimate: true, endpoints: [[-5.5, 56.4], [-54, 48.2]] }, list);
  assert.ok(hist.rows.some(([k]) => k === 'Landing points'));
  assert.ok(hist.note.startsWith('ESTIMATE'));
  const tonga = buildCableCard({ kind: 'tonga', name: 'Tonga Cable System (Tonga–Fiji)', estimate: true }, list, 'Repaired: in service again from 22 Feb 2022');
  assert.ok(tonga.rows.some(([k, v]) => k === 'Landing points' && v.includes('Tonga')));
  assert.ok(tonga.rows.some(([k]) => k === 'Tonga 2022'));
  const osm = buildCableCard({ kind: 'osm', name: 'Atlantic Crossing 1 (AC1)Seg.B1', cableType: 'line', endpoints: [[-5.69, 50.08], [4.6, 52.56]], sourceUrl: 'https://www.openstreetmap.org/way/78419330' }, list);
  assert.ok(osm.rows.some(([k]) => k === 'Drawn endpoints'));
  assert.ok(osm.rows.some(([k, v]) => k === 'Source' && v.includes('openstreetmap')));
});

if (failed) { console.error(`${failed} failed`); process.exit(1); }
console.log('all tests passed');
