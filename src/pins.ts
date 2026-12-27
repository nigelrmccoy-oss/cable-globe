// Wreck pins with Wikipedia hover cards
import * as THREE from 'three';
import wreckWikiData from '../data/wreck_wiki.json';

// Type for wreck data from wrecks.json
export interface Wreck {
  name: string;
  lat: number;
  lon: number;
  depth?: number | null;
  year?: number;
  kind?: string;
  source_url?: string;
  navy?: string;
  lives_lost?: number | null;
  sunk_date?: string;
  found_date?: string;
  id?: string;
  coord_note?: string;
}

// Type for Wikipedia wreck data
interface WreckWiki {
  id: string;
  name: string;
  kind: string;
  wiki_title: string;
  summary: string;
  wreck_lat: number | null;
  wreck_lon: number | null;
  depth_m: number | null;
  sunk_date: string;
  found_date: string | null;
  lives_lost: number | null;
  source: string;
  coord_note?: string;
}

// Load and prepare wreck data
const wreckWiki: Record<string, WreckWiki> = {};
const wreckWikiByName: Record<string, WreckWiki> = {};

function loadWreckWiki() {
  // Trim summaries if file is too large to stay under ~40 KB
  const dataStr = JSON.stringify(wreckWikiData);
  if (dataStr.length > 40 * 1024) {
    console.warn('Wreck wiki data exceeds 40 KB, trimming summaries');
    for (const wreck of wreckWikiData) {
      if (wreck.summary && wreck.summary.length > 200) {
        wreck.summary = wreck.summary.substring(0, 200) + '...';
      }
    }
  }

  for (const wreck of wreckWikiData) {
    wreckWiki[wreck.id] = wreck;
    wreckWikiByName[wreck.name.toLowerCase()] = wreck;
  }
}

// Initialize wreck wiki data
loadWreckWiki();

// Create a pin with hover tooltip and click handler
export function createWreckPin(
  wreck: Wreck,
  scene: THREE.Scene,
  position: THREE.Vector3,
  color: number = 0xff0000,
  size: number = 0.05
): THREE.Object3D {
  // Find matching Wikipedia data
  let wiki: WreckWiki | undefined;
  if (wreck.id && wreckWiki[wreck.id]) {
    wiki = wreckWiki[wreck.id];
  } else if (wreck.name && wreckWikiByName[wreck.name.toLowerCase()]) {
    wiki = wreckWikiByName[wreck.name.toLowerCase()];
  }

  // Create pin geometry
  const geometry = new THREE.ConeGeometry(size, size * 2, 32);
  geometry.rotateX(Math.PI / 2);
  const material = new THREE.MeshBasicMaterial({ color });
  const pin = new THREE.Mesh(geometry, material);
  pin.position.copy(position);

  // Add hover tooltip
  if (wiki) {
    const tooltip = document.createElement('div');
    tooltip.style.position = 'absolute';
    tooltip.style.backgroundColor = 'rgba(0, 0, 0, 0.8)';
    tooltip.style.color = 'white';
    tooltip.style.padding = '8px';
    tooltip.style.borderRadius = '4px';
    tooltip.style.fontSize = '12px';
    tooltip.style.pointerEvents = 'none';
    tooltip.style.zIndex = '1000';
    tooltip.style.display = 'none';
    document.body.appendChild(tooltip);

    // Tooltip content for hover
    const tooltipContent = document.createElement('div');
    tooltipContent.innerHTML = `
      <strong>${escapeHtml(wiki.name)}</strong><br>
      ${escapeHtml(wiki.kind)}<br>
      Sunk: ${escapeHtml(wiki.sunk_date)}<br>
      ${wiki.depth_m !== null ? `Depth: ${wiki.depth_m} m<br>` : ''}
      ${wiki.lives_lost !== null ? `Lives lost: ${wiki.lives_lost}<br>` : ''}
    `;
    tooltip.appendChild(tooltipContent);

    // Click handler for summary card
    pin.userData.clickable = true;
    pin.userData.wiki = wiki;
    pin.userData.tooltip = tooltip;

    // Add event listeners for hover and click
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    function onMouseMove(event: MouseEvent) {
      mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
      mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObject(pin);
      if (intersects.length > 0) {
        tooltip.style.display = 'block';
        const rect = new THREE.Vector3().setFromMatrixPosition(pin.matrixWorld).project(camera);
        tooltip.style.left = `${(rect.x + 1) * window.innerWidth / 2 + 10}px`;
        tooltip.style.top = `${(1 - rect.y) * window.innerHeight / 2 + 10}px`;
      } else {
        tooltip.style.display = 'none';
      }
    }

    function onClick(event: MouseEvent) {
      
      if (!(event.target instanceof HTMLCanvasElement)) return;
      if (pin.getWorldPosition(new THREE.Vector3()).dot(camera.position) <= 0) return;mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
      mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObject(pin);
      if (intersects.length > 0 && wiki) {
        showSummaryCard(wiki, wreck);
      }
    }

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('click', onClick);

    // Cleanup on removal
    pin.userData.cleanup = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('click', onClick);
      document.body.removeChild(tooltip);
    };
  }

  return pin;
}

// Show summary card on click
function showSummaryCard(wiki: WreckWiki, wreck: Wreck) {
  let card = document.getElementById('wreck-summary-card');
  if (!card) {
    card = document.createElement('div');
    card.id = 'wreck-summary-card';
    card.style.position = 'fixed';
    card.style.top = '50%';
    card.style.left = '50%';
    card.style.transform = 'translate(-50%, -50%)';
    card.style.backgroundColor = 'white';
    card.style.border = '1px solid #ccc';
    card.style.borderRadius = '8px';
    card.style.padding = '20px';
    card.style.maxWidth = '600px';
    card.style.maxHeight = '80vh';
    card.style.overflow = 'auto';
    card.style.zIndex = '2000';
    card.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)';
    document.body.appendChild(card);
  }

  card.innerHTML = `
    <h2>${escapeHtml(wiki.name)}</h2>
    <p><em>${wreck.kind || wiki.kind}</em></p>
    ${wreck.navy ? `<p><strong>Navy:</strong> ${escapeHtml(wreck.navy)}</p>` : ''}
    ${wreck.year ? `<p><strong>Year:</strong> ${wreck.year}</p>` : ''}
    <p><strong>Sunk:</strong> ${escapeHtml(wiki.sunk_date)}<br>
    ${wiki.found_date ? `<strong>Found:</strong> ${escapeHtml(wiki.found_date)}<br>` : ''}
    ${wreck.depth !== null ? `<strong>Depth:</strong> ${wreck.depth} m<br>` : ''}
    ${wreck.lives_lost !== null ? `<strong>Lives lost:</strong> ${wreck.lives_lost}<br>` : ''}</p>
    <p>${escapeHtml(wiki.summary)}</p>
    <p><small>Source: Wikipedia (offline copy)</small></p>
    <button id="close-summary-card" style="margin-top: 10px; padding: 8px 16px; background: #f0f0f0; border: 1px solid #ccc; border-radius: 4px; cursor: pointer;">Close</button>
  `;

  const closeBtn = document.getElementById('close-summary-card');
  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      card.style.display = 'none';
    }, { once: true });
  }

  card.style.display = 'block';
}

// Helper to escape HTML
function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Camera reference (will be set by caller)
let camera: THREE.Camera;

// Set camera for raycasting
export function setCamera(cam: THREE.Camera) {
  camera = cam;
}

// Add any wreck_wiki entries with coordinates that don't have pins yet
export function getMissingWrecks(): Wreck[] {
  const existingIds = new Set<string>();
  const existingNames = new Set<string>();

  // This would need to be called with the current wreck list
  // For now, return wrecks from wiki data that have coordinates
  return wreckWikiData
    .filter(w => w.wreck_lat !== null && w.wreck_lon !== null)
    .map(w => ({
      id: w.id,
      name: w.name,
      lat: w.wreck_lat!,
      lon: w.wreck_lon!,
      depth: w.depth_m,
      sunk_date: w.sunk_date,
      lives_lost: w.lives_lost
    }));
}
