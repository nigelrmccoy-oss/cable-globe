import * as THREE from 'three';
import wreckData from '../data/wrecks.json';
import { createWreckPin, setCamera } from './pins.ts';

// Interface for wreck data from wrecks.json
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

interface WrecksLayer {
  name: string;
  enabled: boolean;
  attribution: string;
  render: (scene: THREE.Scene, cache: Awaited<ReturnType<typeof import('./map/MapCache.ts').bindCache>>, camera: THREE.Camera) => Promise<void>;
}

const wrecksLayer: WrecksLayer = {
  name: 'Wrecks',
  enabled: true,
  attribution: 'Wrecks: Wikipedia (CC BY-SA 4.0)',
  render: async (scene: THREE.Scene, cache: Awaited<ReturnType<typeof import('./map/MapCache.ts').bindCache>>, camera: THREE.Camera) => {
    await renderWrecks(scene, cache, camera);
  }
};

export function getWrecksLayer(): WrecksLayer {
  return wrecksLayer;
}

// Render all wrecks from the data file
export async function renderWrecks(
  scene: THREE.Scene,
  cache: Awaited<ReturnType<typeof import('./map/MapCache.ts').bindCache>>,
  camera: THREE.Camera
): Promise<void> {
  // Set camera for raycasting in pins
  setCamera(camera);

  // Parse wreck data
  const wrecks: Wreck[] = wreckData.wrecks || [];
  const submarines: Wreck[] = wreckData.submarines || [];

  // Render ships
  for (const wreck of wrecks) {
    const lat = wreck.lat;
    const lon = wreck.lon;
    const radius = 1;

    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (lon + 90) * (Math.PI / 180);

    const position = new THREE.Vector3();
    position.setFromSphericalCoords(radius, phi, theta);

    // Create ship pin (red cone)
    const pin = createWreckPin(wreck, scene, position, 0xff0000, 0.05);
    scene.add(pin);
  }

  // Render submarines (dark blue cylinder)
  for (const wreck of submarines) {
    const lat = wreck.lat;
    const lon = wreck.lon;
    const radius = 1;

    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (lon + 90) * (Math.PI / 180);

    const position = new THREE.Vector3();
    position.setFromSphericalCoords(radius, phi, theta);

    // Create submarine pin (dark blue cylinder)
    const geometry = new THREE.CylinderGeometry(0.02, 0.02, 0.1, 32);
    geometry.rotateX(Math.PI / 2);
    const material = new THREE.MeshBasicMaterial({ color: 0x00008b });
    const pin = new THREE.Mesh(geometry, material);
    pin.position.copy(position);

    // Add hover tooltip and click handler
    if (wreck.name) {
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
        <strong>${escapeHtml(wreck.name)}</strong><br>
        ${wreck.kind ? `${escapeHtml(wreck.kind)}<br>` : ''}
        ${wreck.year ? `Year: ${wreck.year}<br>` : ''}
        ${wreck.navy ? `Navy: ${escapeHtml(wreck.navy)}<br>` : ''}
        ${wreck.depth !== null && wreck.depth !== undefined ? `Depth: ${wreck.depth} m<br>` : ''}
        ${wreck.lives_lost !== null && wreck.lives_lost !== undefined ? `Lives lost: ${wreck.lives_lost}<br>` : ''}
      `;
      tooltip.appendChild(tooltipContent);

      // Click handler for summary card
      pin.userData.clickable = true;
      pin.userData.wreck = wreck;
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
        if (intersects.length > 0 && wreck) {
          showWreckCard(wreck);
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

    scene.add(pin);
  }
}

// Show wreck card on click
function showWreckCard(wreck: Wreck): void {
  let card = document.getElementById('wreck-info-card');
  if (!card) {
    card = document.createElement('div');
    card.id = 'wreck-info-card';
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
    <h2>${escapeHtml(wreck.name)}</h2>
    <p><em>${wreck.kind || 'Wreck'}</em></p>
    ${wreck.navy ? `<p><strong>Navy:</strong> ${escapeHtml(wreck.navy)}</p>` : ''}
    ${wreck.year ? `<p><strong>Year:</strong> ${wreck.year}</p>` : ''}
    ${wreck.sunk_date ? `<p><strong>Sunk:</strong> ${escapeHtml(wreck.sunk_date)}</p>` : ''}
    ${wreck.found_date ? `<p><strong>Found:</strong> ${escapeHtml(wreck.found_date)}</p>` : ''}
    ${wreck.depth !== null && wreck.depth !== undefined ? `<p><strong>Depth:</strong> ${wreck.depth} m</p>` : ''}
    ${wreck.lives_lost !== null && wreck.lives_lost !== undefined ? `<p><strong>Lives lost:</strong> ${wreck.lives_lost}</p>` : ''}
    ${wreck.source_url ? `<p><small>Source: <a href="${escapeHtml(wreck.source_url)}" target="_blank">Wikipedia</a></small></p>` : ''}
    <button id="close-wreck-card" style="margin-top: 10px; padding: 8px 16px; background: #f0f0f0; border: 1px solid #ccc; border-radius: 4px; cursor: pointer;">Close</button>
  `;

  const closeBtn = document.getElementById('close-wreck-card');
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
