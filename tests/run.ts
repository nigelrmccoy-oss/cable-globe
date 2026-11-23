import assert from 'node:assert/strict';
import { CACHE_VERSION, CACHE_CAP_BYTES, mayPersist, cacheKey } from '../src/map/MapCache.ts';
import { LOCAL_ONTARIO, bboxIsOntario, defaultMirrors, pickMirrors, MISS_LIMIT } from '../src/map/OverpassClient.ts';
import { YEAR_MIN, YEAR_MAX, setYear, currentYear, visibleInYear } from '../src/ui/timeline.ts';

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

if (failed) { console.error(`${failed} failed`); process.exit(1); }
console.log('all tests passed');
