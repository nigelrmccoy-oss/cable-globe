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

const cache = bindCache('cable-globe-map');

const canvas = document.querySelector<HTMLCanvasElement>('#view')!;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x02060c);
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 20);
camera.position.set(0, 0, 3.2);

const globe = await createGlobe(scene, cache, { radius: 1, segments: 64, camera, renderer });

scene.add(new THREE.AmbientLight(0x6688aa, 0.5));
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
function tick(): void {
  globe.rotation.y += 0.0015;
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}
tick();

const opt = document.querySelector<HTMLElement>('#options')!;
document.querySelector('#optBtn')!.addEventListener('click', () => { opt.hidden = !opt.hidden; });
void bindOptions(opt, cache);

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
await renderHistoricCables(scene, cache, camera);
updateHistoricCount();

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

document.querySelector('#foot')!.textContent =
  `${ODBL_CREDIT} · GEBCO (public domain) · EMODnet (CC BY 4.0) · GEM pipelines (CC BY 4.0) · NOAA NDBC (public domain) · Ocean Networks Canada (CC BY 4.0) · OOI (CC BY 4.0) · JAMSTEC (CC BY 4.0) · MBARI (CC BY 4.0) · CTBTO (public domain) · NGA MSI (public domain) · NOAA AWOIS (public domain) · NSIDC (public domain) · NOAA GIBS (public domain) · Wrecks: Wikipedia (CC BY-SA 4.0). No TeleGeography. See SOURCES.md.`;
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
    // In a real implementation, we would dim the Tonga cable link here
    // For now, just show the scenario information
  } else {
    kpiScenario.textContent = '';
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
