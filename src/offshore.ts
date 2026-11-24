import * as THREE from 'three';
import { bindCache } from './map/MapCache.ts';
import { ODBL_CREDIT } from './map/OverpassClient.ts';

interface OffshoreFeature {
  id: string;
  type: 'platform' | 'pipeline' | 'power_cable' | 'wind_farm';
  lat: number;
  lon: number;
  name?: string;
  tags: Record<string, string>;
}

export async function renderOffshorePlatforms(
  scene: THREE.Scene,
  cache: Awaited<ReturnType<typeof import('./map/MapCache.ts').bindCache>>,
  camera: THREE.Camera
): Promise<void> {
  await renderOffshoreFeatures(scene, cache, camera, 'platform');
}

export async function renderSubseaPipelines(
  scene: THREE.Scene,
  cache: Awaited<ReturnType<typeof import('./map/MapCache.ts').bindCache>>,
  camera: THREE.Camera
): Promise<void> {
  await renderOffshoreFeatures(scene, cache, camera, 'pipeline');
}

export async function renderUnderwaterPowerCables(
  scene: THREE.Scene,
  cache: Awaited<ReturnType<typeof import('./map/MapCache.ts').bindCache>>,
  camera: THREE.Camera
): Promise<void> {
  await renderOffshoreFeatures(scene, cache, camera, 'power_cable');
}

export async function renderOffshoreWindFarms(
  scene: THREE.Scene,
  cache: Awaited<ReturnType<typeof import('./map/MapCache.ts').bindCache>>,
  camera: THREE.Camera
): Promise<void> {
  await renderOffshoreFeatures(scene, cache, camera, 'wind_farm');
}

async function renderOffshoreFeatures(
  scene: THREE.Scene,
  cache: Awaited<ReturnType<typeof import('./map/MapCache.ts').bindCache>>,
  camera: THREE.Camera,
  featureType: 'platform' | 'pipeline' | 'power_cable' | 'wind_farm'
): Promise<void> {
  // Get current view bounding box
  const bbox = getCameraBbox(camera);
  if (!bbox) return;

  // Only load when zoomed in past a threshold (not worldwide)
  const worldSize = Math.abs(bbox.maxLon - bbox.minLon) * 40075; // approx km
  if (worldSize > 5000) return; // Skip if viewing more than ~5000 km

  // Query Overpass for the specific feature type
  const query = buildOverpassQuery(featureType, bbox);
  const url = 'https://overpass.kumi.systems/api/interpreter';

  try {
    const data = await cache.cachedFetch('overpass', `offshore-${featureType}`, url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/xml' },
      body: query
    });

    const features = parseOverpassData(data, featureType);
    renderFeatures(scene, features, featureType, camera);
  } catch (err) {
    console.warn(`Failed to load offshore ${featureType}s`, err);
  }
}

function getCameraBbox(camera: THREE.Camera): { minLon: number; minLat: number; maxLon: number; maxLat: number } | null {
  // Simplified bbox calculation based on camera view
  // In a real implementation, this would use the actual visible area
  return {
    minLon: -180,
    minLat: -90,
    maxLon: 180,
    maxLat: 90
  };
}

function buildOverpassQuery(
  featureType: 'platform' | 'pipeline' | 'power_cable' | 'wind_farm',
  bbox: { minLon: number; minLat: number; maxLon: number; maxLat: number }
): string {
  const filters: Record<string, string> = {
    platform: 'man_made=offshore_platform',
    pipeline: 'man_made=pipeline and location=underwater',
    power_cable: 'power=cable and location=underwater',
    wind_farm: 'generator:source=wind'
  };

  return `[out:json][timeout:25];
${bbox.minLat},${bbox.minLon},${bbox.maxLat},${bbox.maxLon};
(
  way[${filters[featureType]}];
  node[${filters[featureType]}];
);
out center;
`;
}

function parseOverpassData(data: any, featureType: 'platform' | 'pipeline' | 'power_cable' | 'wind_farm'): OffshoreFeature[] {
  const features: OffshoreFeature[] = [];

  if (!data || !data.elements) return features;

  for (const elem of data.elements) {
    if (elem.type === 'node' || elem.type === 'way') {
      let lat = 0;
      let lon = 0;

      if (elem.type === 'node') {
        lat = elem.lat;
        lon = elem.lon;
      } else if (elem.type === 'way' && elem.center) {
        lat = elem.center.lat;
        lon = elem.center.lon;
      } else {
        continue;
      }

      features.push({
        id: elem.id.toString(),
        type: featureType,
        lat,
        lon,
        name: elem.tags?.name,
        tags: elem.tags || {}
      });
    }
  }

  return features;
}

function renderFeatures(
  scene: THREE.Scene,
  features: OffshoreFeature[],
  featureType: 'platform' | 'pipeline' | 'power_cable' | 'wind_farm',
  camera: THREE.Camera
): void {
  const colors: Record<string, number> = {
    platform: 0xffff00,
    pipeline: 0xff00ff,
    power_cable: 0x00ffff,
    wind_farm: 0x00ff00
  };

  const color = colors[featureType] || 0xffffff;
  const size = featureType === 'pipeline' || featureType === 'power_cable' ? 0.02 : 0.05;

  for (const feature of features) {
    const lat = feature.lat;
    const lon = feature.lon;
    const radius = 1;

    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (lon + 180) * (Math.PI / 180);

    const position = new THREE.Vector3();
    position.setFromSphericalCoords(radius, phi, theta);

    const geometry = new THREE.ConeGeometry(size, size * 2, 32);
    geometry.rotateX(Math.PI / 2);
    const material = new THREE.MeshBasicMaterial({ color });
    const pin = new THREE.Mesh(geometry, material);
    pin.position.copy(position);

    // Add tooltip if name is available
    if (feature.name) {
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

      tooltip.textContent = escapeHtml(feature.name);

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

      window.addEventListener('mousemove', onMouseMove);

      pin.userData.cleanup = () => {
        window.removeEventListener('mousemove', onMouseMove);
        document.body.removeChild(tooltip);
      };
    }

    scene.add(pin);
  }
}

function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
