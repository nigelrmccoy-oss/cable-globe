import * as THREE from 'three';
import { cacheKey, mayPersist } from './map/MapCache.ts';

// Argo float data interface
interface ArgoFloat {
  wmo: number;
  lat: number;
  lon: number;
  cycle: number;
  date: string;
  position_qc: number;
  // Other fields may be present but not used
}

// Layer toggle interface
interface ArgoLayer {
  name: string;
  enabled: boolean;
  attribution: string;
  render: (scene: THREE.Scene, cache: Awaited<ReturnType<typeof import('./map/MapCache.ts').bindCache>>, camera: THREE.Camera) => Promise<void>;
}

// Argo GDAC snapshot URL (small subset)
const ARGO_SNAPSHOT_URL = 'https://data-argo.ifremer.fr/dac/gdp-public/SNAPSHOT/argo_float_snapshot.txt';

// Current Argo layer state
let argoLayer: ArgoLayer = {
  name: 'Argo floats',
  enabled: false,
  attribution: 'Argo (CC BY 4.0)',
  render: async () => {}
};

// Get the Argo layer configuration
export function getArgoLayer(): ArgoLayer {
  return argoLayer;
}

// Set up the Argo layer
export async function setupArgoLayer(
  scene: THREE.Scene,
  cache: Awaited<ReturnType<typeof import('./map/MapCache.ts').bindCache>>,
  camera: THREE.Camera
): Promise<void> {
  // Check if we can persist this data
  if (!mayPersist(ARGO_SNAPSHOT_URL)) {
    console.warn('Argo data cannot be persisted, disabling layer');
    argoLayer = {
      ...argoLayer,
      enabled: false,
      render: async () => {
        console.warn('Argo layer disabled: data cannot be persisted');
      }
    };
    return;
  }

  // Try to load and parse Argo data
  try {
    const floats = await loadArgoData(cache);
    if (!floats || floats.length === 0) {
      console.warn('No Argo float data available, disabling layer');
      argoLayer = {
        ...argoLayer,
        enabled: false,
        render: async () => {
          console.warn('Argo layer disabled: no data available');
        }
      };
      return;
    }

    // Enable the layer with the actual render function
    argoLayer = {
      ...argoLayer,
      enabled: true,
      render: async () => {
        await renderArgoFloats(scene, cache, camera, floats);
      }
    };
  } catch (error) {
    console.warn('Failed to load Argo data:', error);
    argoLayer = {
      ...argoLayer,
      enabled: false,
      render: async () => {
        console.warn('Argo layer disabled: failed to load data');
      }
    };
  }
}

// Load Argo float data from cache or fetch
async function loadArgoData(
  cache: Awaited<ReturnType<typeof import('./map/MapCache.ts').bindCache>>
): Promise<ArgoFloat[] | null> {
  const key = cacheKey('other', 'argo-snapshot');
  const cached = await cache.cacheGet<ArgoFloat[]>(key);

  if (cached && cached.data) {
    // Use cached data if fresh enough (less than 1 day old)
    if (cached.ageMs < 24 * 60 * 60 * 1000) {
      return cached.data;
    }
  }

  try {
    const response = await fetch(ARGO_SNAPSHOT_URL);
    if (!response.ok) {
      console.warn(`Argo data fetch failed: ${response.status}`);
      return null;
    }

    const text = await response.text();
    if (!text) {
      console.warn('Argo data fetch returned empty response');
      return null;
    }

    // Parse the Argo snapshot format
    const floats: ArgoFloat[] = [];
    const lines = text.split('\n');

    for (const line of lines) {
      if (!line.trim() || line.startsWith('#')) continue;

      const parts = line.split(',');
      if (parts.length < 6) continue;

      const wmo = parseInt(parts[0], 10);
      const lat = parseFloat(parts[1]);
      const lon = parseFloat(parts[2]);
      const cycle = parseInt(parts[3], 10);
      const date = parts[4];
      const position_qc = parseInt(parts[5], 10);

      // Only include floats with valid coordinates and good quality control
      if (
        !isNaN(wmo) &&
        !isNaN(lat) &&
        !isNaN(lon) &&
        !isNaN(cycle) &&
        !isNaN(position_qc) &&
        position_qc === 1 && // Position quality control = 1 (good)
        lat >= -90 && lat <= 90 &&
        lon >= -180 && lon <= 180
      ) {
        floats.push({
          wmo,
          lat,
          lon,
          cycle,
          date,
          position_qc
        });
      }
    }

    // Cache the parsed data
    await cache.cachePut(key, floats);

    return floats;
  } catch (error) {
    console.warn('Error loading Argo data:', error);
    return null;
  }
}

// Render Argo floats on the globe
async function renderArgoFloats(
  scene: THREE.Scene,
  cache: Awaited<ReturnType<typeof import('./map/MapCache.ts').bindCache>>,
  camera: THREE.Camera,
  floats: ArgoFloat[]
): Promise<void> {
  // Remove existing Argo floats
  const existing = scene.children.filter(child => child.userData.argoFloat);
  for (const obj of existing) {
    scene.remove(obj);
  }

  if (floats.length === 0) return;

  // Create a group for all Argo floats
  const group = new THREE.Group();
  group.userData.argoGroup = true;
  scene.add(group);

  // Create a simple texture for the float markers
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Draw a simple float marker
  ctx.fillStyle = '#4a90e2';
  ctx.beginPath();
  ctx.arc(16, 16, 14, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'white';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 12px Arial';
  ctx.fillText('A', 16, 16);

  const texture = new THREE.CanvasTexture(canvas);
  const material = new THREE.SpriteMaterial({ map: texture });
  material.transparent = true;

  // Add floats to the scene
  for (const float of floats) {
    const lat = float.lat;
    const lon = float.lon;

    // Convert geographic coordinates to 3D position
    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (lon + 180) * (Math.PI / 180);

    const position = new THREE.Vector3();
    position.setFromSphericalCoords(1.01, phi, theta);

    const sprite = new THREE.Sprite(material);
    sprite.position.copy(position);
    sprite.scale.set(0.05, 0.05, 1);
    sprite.userData.argoFloat = true;
    sprite.userData.float = float;

    group.add(sprite);
  }
}
