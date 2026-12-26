import { mountHelp } from './helpPanel.ts';
mountHelp({
  title: 'Cable Globe help',
  how: [
    'Drag the globe to spin it, and use the mouse wheel to zoom. Drag the year slider to see historic cables. Open Scenarios for the Tonga 2022 eruption.',
    'Tonga 2022 dims the schematic Tonga–Fiji link to show the cut. The path between landing towns is ESTIMATE.',
    'If GEBCO imagery is offline, Natural Earth country outlines stay drawn as a coastline fallback.',
  ],
  controls: [
    'Drag: rotate the globe. Mouse wheel: zoom in and out.',
    'Year slider: change the displayed year.',
    'Scenarios: Tonga 2022 or clear.',
    'H or ? Help (H): open this help.',
  ],
  glossary: [
    ['ESTIMATE', 'A labelled approximation, not a surveyed cable route.'],
    ['Severed link', 'The Tonga international cable shown dimmed while the 2022 scenario is active.'],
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

const cache = bindCache('cable-globe-map');

const canvas = document.querySelector<HTMLCanvasElement>('#view')!;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x02060c);
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 20);
camera.position.set(0, 0, 3.2);

const globe = await createGlobe(scene, cache, { radius: 1, segments: 64, camera, renderer });
await addCoastlineFallback(globe, false, globe.userData.textureApplied === true);
const tongaLink = addTongaLink(globe);
function lookAtTonga(): void {
  globe.rotation.set(0, 0, 0);
  drag.vx = 0;
  drag.vy = 0;
  const lat = -19.6, lon = -178.4, r = 3.2;
  const phi = (90 - lat) * Math.PI / 180;
  const theta = (lon + 90) * Math.PI / 180;
  const dir = new THREE.Vector3().setFromSphericalCoords(1, phi, theta);
  camera.position.copy(dir.multiplyScalar(r));
  camera.lookAt(0, 0, 0);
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
    setTongaSevered(tongaLink, true);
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
