import { mountHelp } from './helpPanel.ts';
mountHelp({
  title: 'Cable Globe help',
  how: [
    'Drag the globe to spin it, and use the mouse wheel to zoom. Drag the year slider to see historic cables. Open Scenarios for the Tonga 2022 eruption.',
    'Use <b>Jump to</b> in the top bar to face the Americas, Europe/Africa, Asia or the Pacific/Tonga. <b>Reset View</b> returns to the starting view.',
    'Click a submarine cable, a historic route, or the Tonga link to open an info card with its name, landing points or drawn endpoints, and its source. Press Esc or × to close it.',
    'Tonga 2022 shows the schematic Tonga–Fiji link in orange while it was cut. Use the timeline strip to switch between the <b>Outage (15 Jan–22 Feb 2022)</b> and <b>Repaired (after 22 Feb 2022)</b> states. The path between landing towns is ESTIMATE.',
    'If GEBCO imagery is offline, Natural Earth country outlines stay drawn as a coastline fallback.',
    '<b>Colour legend</b><ul class="legend">' +
      '<li><i style="background:#5ffcff"></i>Cyan: modern submarine telecom cables (OpenStreetMap; NOAA cadastre uses the same cyan)</li>' +
      '<li><i style="background:#ffff00"></i>Yellow: underwater power cables (for example IFA 2000)</li>' +
      '<li><i style="background:#ff0000"></i>Red: subsea pipelines in the OSM extract</li>' +
      '<li><i style="background:#33ff99"></i>Green: historic cables in service that year (ESTIMATE routes)</li>' +
      '<li><i style="background:#ff5555"></i>Salmon: historic cables that failed early (ESTIMATE routes)</li>' +
      '<li><i style="background:#66d0ff"></i>Light blue: Tonga–Fiji link, in service (with white landing markers)</li>' +
      '<li><i style="background:#ffb000"></i>Orange: Tonga–Fiji link while cut in the Tonga 2022 outage</li>' +
      '<li><i style="background:#f4f1d0"></i>Cream outlines: coastlines (Natural Earth, public domain)</li>' +
      '</ul>',
  ],
  controls: [
    'Drag: rotate the globe. Mouse wheel: zoom in and out.',
    'Jump to: Americas, Europe/Africa, Asia, Pacific/Tonga. Reset View: starting view.',
    'Click a cable: open its info card. Esc or ×: close the card.',
    'Year slider: change the displayed year.',
    'Scenarios: Tonga 2022 or clear. While Tonga 2022 is active, the timeline strip switches Outage and Repaired.',
    'H or ? Help (H): open this help.',
  ],
  glossary: [
    ['ESTIMATE', 'A labelled approximation, not a surveyed cable route. Historic routes and the Tonga link are ESTIMATE.'],
    ['Severed link', 'The Tonga international cable shown orange while the 2022 outage phase is selected.'],
    ['Repaired', 'The Tonga link shown light blue again, as it was after the repair on 22 Feb 2022.'],
    ['Scenario', 'A dated event view. Tonga 2022 sets the year to 2022 and focuses the Pacific.'],
    ['Coastline fallback', 'Public-domain Natural Earth outlines used when imagery is unavailable.'],
  ],
});

import * as THREE from 'three';
import { bindCache } from './map/MapCache.ts';
import { bindOptions } from './ui/options.ts';
import { ODBL_CREDIT } from './map/OverpassClient.ts';
import { currentYear, setYear } from './ui/timeline.ts';
import { renderHistoricCables, visibleInYear } from './historic.ts';
import { createGlobe } from './globe.ts';
import { renderBuoys, renderDartBuoys } from './buoys.ts';
import { renderObservatories } from './observatories.ts';
import { renderOffshorePlatforms, renderSubseaPipelines, renderUnderwaterPowerCables, renderOffshoreWindFarms } from './offshore.ts';
import { setupHazards } from './hazards.ts';
import { getWrecksLayer } from './wrecks.ts';
import { applyScenario, clearScenario, getCurrentScenario, isScenarioActive } from './scenarios.ts';
import { setupLayers, getLayers } from './layers.ts';
import { addCoastlineFallback, addTongaLink, setTongaSevered } from './coastFallback.ts';
import { DEFAULT_VIEW, VIEW_REGIONS, TONGA_PHASE_LABEL, tongaPhaseSevered, type TongaPhase } from './viewRegions.ts';
import { buildCableCard, mountCableCard, type CableCardInfo, type CableInfoEntry } from './cableCard.ts';

const cache = bindCache('cable-globe-map');
let tongaPhase: TongaPhase = 'outage';

const canvas = document.querySelector<HTMLCanvasElement>('#view')!;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x02060c);
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 20);
camera.position.set(0, 0, 3.2);

const globe = await createGlobe(scene, cache, { radius: 1, segments: 64, camera, renderer });
await addCoastlineFallback(globe, false, globe.userData.textureApplied === true);
const tongaLink = addTongaLink(globe);
function lookAtLatLon(lat: number, lon: number, r = 3.2): void {
  globe.rotation.set(0, 0, 0);
  drag.vx = 0;
  drag.vy = 0;
  const phi = (90 - lat) * Math.PI / 180;
  const theta = (lon + 90) * Math.PI / 180;
  const dir = new THREE.Vector3().setFromSphericalCoords(1, phi, theta);
  camera.position.copy(dir.multiplyScalar(r));
  camera.up.set(0, 1, 0);
  camera.lookAt(0, 0, 0);
}
function lookAtTonga(): void {
  lookAtLatLon(-19.6, -178.4, 3.2);
}


scene.add(new THREE.AmbientLight(0xffffff, 1.35));
const sun = new THREE.DirectionalLight(0xffffff, 0.9);
sun.position.set(4, 2, 3);
scene.add(sun);

function resize(): void {
  const w = canvas.clientWidth || window.innerWidth;
  const h = canvas.clientHeight || window.innerHeight - 80;
  renderer.setSize(w, h, false);
  camera.aspect = w / Math.max(h, 1);
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();
// Pointer drag rotates the globe (all layers are parented to it); wheel zooms the camera.
const drag = { active: false, id: -1, x: 0, y: 0, vx: 0, vy: 0, moved: 0 };
canvas.style.touchAction = 'none';
canvas.style.cursor = 'grab';
canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 && e.pointerType === 'mouse') return;
  drag.active = true;
  drag.id = e.pointerId;
  drag.x = e.clientX;
  drag.y = e.clientY;
  drag.vx = 0;
  drag.vy = 0;
  drag.moved = 0;
  canvas.setPointerCapture(e.pointerId);
  canvas.style.cursor = 'grabbing';
});
canvas.addEventListener('pointermove', (e) => {
  if (!drag.active || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x;
  const dy = e.clientY - drag.y;
  drag.x = e.clientX;
  drag.y = e.clientY;
  drag.moved += Math.abs(dx) + Math.abs(dy);
  const k = 0.005;
  globe.rotation.y += dx * k;
  globe.rotation.x = Math.max(-1.45, Math.min(1.45, globe.rotation.x + dy * k));
  drag.vx = dx * k;
  drag.vy = dy * k;
});
const endDrag = (e: PointerEvent) => {
  if (!drag.active || e.pointerId !== drag.id) return;
  drag.active = false;
  canvas.style.cursor = 'grab';
};
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);
// A drag is not a click: keep the depth readout from firing after a spin.
canvas.addEventListener('click', (e) => {
  if (drag.moved > 6) {
    e.stopImmediatePropagation();
    const readout = document.getElementById('depth-readout');
    if (readout) readout.style.display = 'none';
  }
}, true);
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  const dist = camera.position.length();
  const next = Math.max(1.35, Math.min(9, dist * Math.exp(e.deltaY * 0.0012)));
  camera.position.setLength(next);
}, { passive: false });

function tick(): void {
  if (!drag.active && (Math.abs(drag.vx) > 0.00005 || Math.abs(drag.vy) > 0.00005)) {
    globe.rotation.y += drag.vx;
    globe.rotation.x = Math.max(-1.45, Math.min(1.45, globe.rotation.x + drag.vy));
    drag.vx *= 0.92;
    drag.vy *= 0.92;
  }
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}
tick();

const opt = document.querySelector<HTMLElement>('#options')!;
document.querySelector('#optBtn')!.addEventListener('click', () => { opt.hidden = !opt.hidden; });
void bindOptions(opt, {
  ...cache,
  toggleLayer: (layerName: string, enabled: boolean) => {
    // Find and toggle the visibility of lines for this layer
    scene.traverse((obj) => {
      if (obj instanceof THREE.Line && obj.userData.layerName === layerName) {
        obj.visible = enabled;
      }
    });
  }
});

const yearEl = document.querySelector<HTMLInputElement>('#year')!;
const yearVal = document.querySelector('#yearVal')!;
const kpiYear = document.querySelector('#kpiYear')!;
const kpiHistoric = document.querySelector('#kpiHistoric')!;
const kpiScenario = document.querySelector('#kpiScenario')!;

yearEl.addEventListener('input', () => {
  if (!isScenarioActive()) {
    setYear(Number(yearEl.value));
  }
});

setYear(Number(yearEl.value));

// Render historic cables
await renderHistoricCables(globe, cache, camera);
updateHistoricCount();

// Setup modern cable layers
await setupLayers(scene, cache);

// Snapshot before layers add geometry, so new cables can be parented to the globe.
const beforeChildren = [...scene.children];

// Enable and render specific cable layers
const layers = getLayers();
const cableLayers = ['OSM Submarine Cables', 'EMODnet Human Activities', 'NOAA Marine Cadastre (US waters)'];
for (const layerName of cableLayers) {
  const layer = layers.find(l => l.name === layerName);
  if (layer && !layer.enabled) {
    layer.enabled = true;
    await layer.render(scene);
  }
}

for (const layerName of cableLayers) {
  const layer = layers.find(l => l.name === layerName);
  if (layer) {
    const afterChildren = [...scene.children];
    const newObjects = afterChildren.filter(obj => !beforeChildren.includes(obj));

    for (const obj of newObjects) {
      if (obj instanceof THREE.Line || obj instanceof THREE.Mesh) {
        obj.userData.layerName = layerName;
        globe.add(obj);

        // Move vertices to globe surface
        if (obj instanceof THREE.Mesh) {
          // Keep tube thickness; tubes are already built on the globe surface.
        } else if (obj.geometry instanceof THREE.BufferGeometry) {
          const positions = obj.geometry.attributes.position;
          const array = positions.array as Float32Array;

          for (let i = 0; i < array.length; i += 3) {
            const x = array[i];
            const y = array[i + 1];
            const z = array[i + 2];
            const length = Math.sqrt(x * x + y * y + z * z);

            if (length > 0) {
              // Normalize and scale to radius 1.012
              const scale = 1.012 / length;
              array[i] = x * scale;
              array[i + 1] = y * scale;
              array[i + 2] = z * scale;
            }
          }

          positions.needsUpdate = true;
        }
      }
    }
  }
}

// Set up year change handler
import { setYearChanged } from './ui/timeline.ts';
const handleYearChange = (newYear: number) => {
  yearVal.textContent = String(newYear);
  kpiYear.textContent = String(newYear);
  updateHistoricCablesVisibility(newYear);
  updateHistoricCount();
  updateScenarioDisplay();
};
setYearChanged(handleYearChange);

// Add buoys layers
await renderBuoys(scene, cache, camera);
await renderDartBuoys(scene, cache, camera);

// Add observatories layer
await renderObservatories(scene, cache, camera);

// Add offshore layers
await renderOffshorePlatforms(scene, cache, camera);
await renderSubseaPipelines(scene, cache, camera);
await renderUnderwaterPowerCables(scene, cache, camera);
await renderOffshoreWindFarms(scene, cache, camera);

// Add hazards layer
await setupHazards(scene, cache, camera);

// Add wrecks layer
const wrecksLayer = getWrecksLayer();
if (wrecksLayer.enabled) {
  await wrecksLayer.render(scene, cache, camera);
}

// Keep markers, coastlines and scenario geometry locked to the globe.
for (const obj of [...scene.children]) {
  if (obj === globe || obj instanceof THREE.Light) continue;
  globe.add(obj);
}

document.querySelector('#foot')!.textContent =
  `${ODBL_CREDIT} · GEBCO (public domain) · EMODnet (CC BY 4.0) · GEM pipelines (CC BY 4.0) · NOAA (public domain) · Ocean Networks Canada (CC BY 4.0) · OOI (CC BY 4.0) · JAMSTEC (CC BY 4.0) · MBARI (CC BY 4.0) · CTBTO (public domain) · NGA MSI (public domain) · NOAA AWOIS (public domain) · NSIDC (public domain) · NOAA GIBS (public domain) · Wrecks: Wikipedia (CC BY-SA 4.0). No TeleGeography. See SOURCES.md.`;
void cache;

// Scenario controls
const scenarioBtn = document.querySelector<HTMLButtonElement>('#scenarioBtn')!;
const scenarioPanel = document.querySelector<HTMLElement>('#scenarioPanel')!;
const scenarioTongaBtn = document.querySelector<HTMLButtonElement>('#scenarioTongaBtn')!;
const scenarioClearBtn = document.querySelector<HTMLButtonElement>('#scenarioClearBtn')!;

scenarioBtn.addEventListener('click', () => {
  scenarioPanel.hidden = !scenarioPanel.hidden;
});

scenarioTongaBtn.addEventListener('click', () => {
  applyScenario('tonga-2022');
  lookAtTonga();
  scenarioPanel.hidden = true;
  updateScenarioDisplay();
});

scenarioClearBtn.addEventListener('click', () => {
  clearScenario();
  updateScenarioDisplay();
});

function updateScenarioDisplay(): void {
  const scenario = getCurrentScenario();
  if (scenario) {
    kpiScenario.textContent = scenario.name;
    setTongaSevered(tongaLink, tongaPhaseSevered(tongaPhase));
  } else {
    kpiScenario.textContent = '';
    setTongaSevered(tongaLink, false);
  }
}

function updateHistoricCablesVisibility(year: number): void {
  scene.traverse((obj) => {
    if ((obj as any).historicCable) {
      const cable = (obj as any).historicCable;
      obj.visible = visibleInYear(cable.inServiceFrom, cable.inServiceTo, year);
    }
  });
}

function updateHistoricCount(): void {
  let count = 0;
  scene.traverse((obj) => {
    if ((obj as any).historicCable && obj.visible) {
      count++;
    }
  });
  kpiHistoric.textContent = String(count);
}

// Initialize scenario display
updateScenarioDisplay();

// ---- v0.2: region jumps, reset view, cable info cards, Tonga repair timeline ----
for (const btn of document.querySelectorAll<HTMLButtonElement>('#regionNav [data-region]')) {
  btn.addEventListener('click', () => {
    const region = VIEW_REGIONS.find((x) => x.id === btn.dataset.region);
    if (!region) return;
    lookAtLatLon(region.lat, region.lon, camera.position.length());
    for (const b of document.querySelectorAll('#regionNav [data-region]')) b.removeAttribute('aria-current');
    btn.setAttribute('aria-current', 'true');
  });
}
document.querySelector('#resetViewBtn')!.addEventListener('click', () => {
  lookAtLatLon(DEFAULT_VIEW.lat, DEFAULT_VIEW.lon, DEFAULT_VIEW.distance);
  for (const b of document.querySelectorAll('#regionNav [data-region]')) b.removeAttribute('aria-current');
  cableCard.hide();
});

const cableCard = mountCableCard();
let cableInfoList: CableInfoEntry[] = [];
try {
  const res = await fetch('./data/cable_info.json');
  if (res.ok) {
    const data = await res.json();
    cableInfoList = Array.isArray(data) ? data : (data.cables ?? []);
  }
} catch {
  cableInfoList = [];
}

const tongaTimeline = document.querySelector<HTMLElement>('#tongaTimeline')!;
const tongaOutageBtn = document.querySelector<HTMLButtonElement>('#tongaOutageBtn')!;
const tongaRepairedBtn = document.querySelector<HTMLButtonElement>('#tongaRepairedBtn')!;
const tongaPhaseNote = document.querySelector<HTMLElement>('#tongaPhaseNote')!;

function refreshTonga(): void {
  const active = isScenarioActive();
  tongaTimeline.hidden = !active;
  const severed = active && tongaPhaseSevered(tongaPhase);
  setTongaSevered(tongaLink, severed);
  tongaOutageBtn.setAttribute('aria-pressed', String(tongaPhase === 'outage'));
  tongaRepairedBtn.setAttribute('aria-pressed', String(tongaPhase === 'repaired'));
  tongaPhaseNote.textContent = TONGA_PHASE_LABEL[tongaPhase];
}
function setTongaPhase(phase: TongaPhase): void {
  tongaPhase = phase;
  refreshTonga();
}
tongaOutageBtn.addEventListener('click', () => setTongaPhase('outage'));
tongaRepairedBtn.addEventListener('click', () => setTongaPhase('repaired'));
scenarioTongaBtn.addEventListener('click', () => setTongaPhase('outage'));
scenarioClearBtn.addEventListener('click', () => { tongaPhase = 'outage'; refreshTonga(); cableCard.hide(); });
refreshTonga();

const pickRay = new THREE.Raycaster();
pickRay.params.Line = { threshold: 0.02 };
canvas.addEventListener('click', (e) => {
  if (drag.moved > 6) return;
  const rect = canvas.getBoundingClientRect();
  const ndc = new THREE.Vector2(
    ((e.clientX - rect.left) / rect.width) * 2 - 1,
    -((e.clientY - rect.top) / rect.height) * 2 + 1,
  );
  pickRay.setFromCamera(ndc, camera);
  const pickables: THREE.Object3D[] = [];
  globe.traverse((o) => {
    if (!o.userData.cableCard) return;
    let v = true;
    for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) v = false;
    if (v) pickables.push(o);
  });
  const hits = pickRay.intersectObjects(pickables, false);
  const globeHit = pickRay.intersectObject(globe, false)[0];
  const hit = hits.find((h) => !globeHit || h.distance <= globeHit.distance + 0.05);
  if (!hit) {
    cableCard.hide();
    return;
  }
  const info = hit.object.userData.cableCard as CableCardInfo;
  const tongaState = info.kind === 'tonga' && isScenarioActive() ? TONGA_PHASE_LABEL[tongaPhase] : undefined;
  cableCard.show(buildCableCard(info, cableInfoList, tongaState));
  const readout = document.getElementById('depth-readout');
  if (readout) readout.style.display = 'none';
});
