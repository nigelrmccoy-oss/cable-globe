import * as THREE from 'three';
import { cacheKey, mayPersist } from './map/MapCache.ts';
import { defaultMirrors, pickMirrors, bboxIsOntario } from './map/OverpassClient.ts';

interface HazardToggle {
  name: string;
  enabled: boolean;
  attribution: string;
  render: (scene: THREE.Scene, cache: Awaited<ReturnType<typeof import('./map/MapCache.ts').bindCache>>, camera: THREE.Camera) => Promise<void>;
}

const hazards: HazardToggle[] = [];

export function addHazardToggle(toggle: HazardToggle): void {
  hazards.push(toggle);
}

export function getHazards(): HazardToggle[] {
  return hazards;
}

interface NGAWarning {
  id: string;
  title: string;
  description: string;
  area: string;
  coordinates: string[];
  effectiveDate: string;
  expiryDate: string;
}

async function loadNGAWarnings(cache: Awaited<ReturnType<typeof import('./map/MapCache.ts').bindCache>>): Promise<NGAWarning[]> {
  const url = 'https://msi.nga.mil/api/publications/broadcast-warn?output=json&status=active';
  if (!mayPersist(url)) return [];

  const key = cacheKey('other', 'nga-warnings');
  const cached = await cache.cacheGet<NGAWarning[]>(key);

  if (cached) {
    return cached.data;
  }

  try {
    const res = await fetch(url);
    if (!res.ok) {
      console.warn('NGA warnings fetch failed:', res.status);
      return [];
    }
    const data = await res.json();
    await cache.cachePut(key, data);
    return data;
  } catch (err) {
    console.warn('NGA warnings error:', err);
    return [];
  }
}

async function loadTropicalCyclones(): Promise<any[]> {
  try {
    const res = await fetch('https://www.nhc.noaa.gov/CurrentStorms.json');
    if (!res.ok) return [];
    return await res.json();
  } catch (err) {
    console.warn('Tropical cyclones error:', err);
    return [];
  }
}

async function loadDangerAreas(
  cache: Awaited<ReturnType<typeof import('./map/MapCache.ts').bindCache>>,
  bbox: { minLon: number; minLat: number; maxLon: number; maxLat: number }
): Promise<any[]> {
  const mirrors = defaultMirrors();
  const now = Date.now();
  const ontario = bboxIsOntario(bbox.minLon, bbox.minLat, bbox.maxLon, bbox.maxLat);
  const available = pickMirrors(mirrors, now, ontario);

  if (available.length === 0) {
    console.warn('No Overpass mirrors available for danger areas');
    return [];
  }

  const mirror = available[0];
  const query = `
    [out:json];
    (
      node["military"="danger_area"]["location"="offshore"](${bbox.minLat},${bbox.minLon},${bbox.maxLat},${bbox.maxLon});
      node["hazard"](if:t["location"="sea"](${bbox.minLat},${bbox.minLon},${bbox.maxLat},${bbox.maxLon}));
      way["military"="danger_area"]["location"="offshore"](${bbox.minLat},${bbox.minLon},${bbox.maxLat},${bbox.maxLon});
      way["hazard"](if:t["location"="sea"](${bbox.minLat},${bbox.minLon},${bbox.maxLat},${bbox.maxLon}));
      relation["military"="danger_area"]["location"="offshore"](${bbox.minLat},${bbox.minLon},${bbox.maxLat},${bbox.maxLon});
      relation["hazard"](if:t["location"="sea"](${bbox.minLat},${bbox.minLon},${bbox.maxLat},${bbox.maxLon}));
    );
    out center;
    out tags;
  `;

  const key = cacheKey('overpass', `danger-areas-${bbox.minLat}-${bbox.minLon}-${bbox.maxLat}-${bbox.maxLon}`);
  const cached = await cache.cacheGet<any[]>(key);

  if (cached) {
    return cached.data;
  }

  try {
    const res = await fetch(mirror.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `data=${encodeURIComponent(query)}`
    });
    if (!res.ok) {
      console.warn('Overpass danger areas fetch failed:', res.status);
      return [];
    }
    const data = await res.json();
    await cache.cachePut(key, data.elements || []);
    return data.elements || [];
  } catch (err) {
    console.warn('Overpass danger areas error:', err);
    return [];
  }
}

function getCameraBbox(camera: THREE.Camera): { minLon: number; minLat: number; maxLon: number; maxLat: number } {
  // Simplified bbox calculation based on camera view
  // In a real implementation, this would use the actual visible area
  return {
    minLon: -180,
    minLat: -90,
    maxLon: 180,
    maxLat: 90
  };
}

function createHazardPin(
  position: THREE.Vector3,
  color: number = 0xff0000,
  size: number = 0.03
): THREE.Object3D {
  const geometry = new THREE.ConeGeometry(size, size * 2, 32);
  geometry.rotateX(Math.PI / 2);
  const material = new THREE.MeshBasicMaterial({ color });
  const pin = new THREE.Mesh(geometry, material);
  pin.position.copy(position);
  return pin;
}

function showHazardCard(title: string, content: string, source: string): void {
  let card = document.getElementById('hazard-card');
  if (!card) {
    card = document.createElement('div');
    card.id = 'hazard-card';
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
    <h2>${escapeHtml(title)}</h2>
    <div>${escapeHtml(content)}</div>
    <p><small>Source: ${escapeHtml(source)}</small></p>
    <button id="close-hazard-card" style="margin-top: 10px; padding: 8px 16px; background: #f0f0f0; border: 1px solid #ccc; border-radius: 4px; cursor: pointer;">Close</button>
  `;

  const closeBtn = document.getElementById('close-hazard-card');
  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      card.style.display = 'none';
    }, { once: true });
  }

  card.style.display = 'block';
}

function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

export async function setupHazards(
  scene: THREE.Scene,
  cache: Awaited<ReturnType<typeof import('./map/MapCache.ts').bindCache>>,
  camera: THREE.Camera
): Promise<void> {
  addHazardToggle({
    name: 'NGA Broadcast Warnings',
    enabled: false,
    attribution: 'NGA Maritime Safety Information © US Government',
    render: async () => {
      const warnings = await loadNGAWarnings(cache);
      for (const warning of warnings) {
        // Try to parse coordinates from the warning
        for (const coordStr of warning.coordinates) {
          const parts = coordStr.split(',').map(p => parseFloat(p.trim()));
          if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
            const lat = parts[0];
            const lon = parts[1];
            const radius = 1;
            const phi = (90 - lat) * (Math.PI / 180);
            const theta = (lon + 180) * (Math.PI / 180);
            const position = new THREE.Vector3();
            position.setFromSphericalCoords(radius, phi, theta);
            const pin = createHazardPin(position, 0xffff00);
            pin.userData.clickable = true;
            pin.userData.title = warning.title;
            pin.userData.content = warning.description;
            pin.userData.source = 'NGA Broadcast Warning';
            scene.add(pin);
          }
        }
      }
    },
  });

  addHazardToggle({
    name: 'NOAA AWOIS Wrecks',
    enabled: false,
    attribution: 'NOAA AWOIS © NOAA',
    render: async () => {
      // This would use the NOAA Chart Display WMS overlay from step 01zz-b
      // For now, just add a placeholder
      console.log('NOAA AWOIS wrecks would be rendered here');
    },
  });

  addHazardToggle({
    name: 'Sea Ice Extent',
    enabled: false,
    attribution: 'NSIDC Sea Ice Index / NOAA GIBS © US Government',
    render: async () => {
      // This would load sea ice extent data
      console.log('Sea ice extent would be rendered here');
    },
  });

  addHazardToggle({
    name: 'Danger Areas',
    enabled: false,
    attribution: 'OpenStreetMap © OpenStreetMap contributors',
    render: async () => {
      const bbox = getCameraBbox(camera);
      const dangerAreas = await loadDangerAreas(cache, bbox);
      for (const area of dangerAreas) {
        if (area.lat && area.lon) {
          const lat = area.lat;
          const lon = area.lon;
          const radius = 1;
          const phi = (90 - lat) * (Math.PI / 180);
          const theta = (lon + 180) * (Math.PI / 180);
          const position = new THREE.Vector3();
          position.setFromSphericalCoords(radius, phi, theta);
          const pin = createHazardPin(position, 0xff0000);
          pin.userData.clickable = true;
          pin.userData.title = area.tags?.name || 'Danger Area';
          pin.userData.content = area.tags ? Object.entries(area.tags).map(([k, v]) => `${k}: ${v}`).join('<br>') : '';
          pin.userData.source = 'OpenStreetMap';
          scene.add(pin);
        }
      }
    },
  });

  addHazardToggle({
    name: 'Tropical Cyclones',
    enabled: false,
    attribution: 'NOAA NHC © US Government',
    render: async () => {
      const cyclones = await loadTropicalCyclones();
      for (const cyclone of cyclones) {
        if (cyclone.lon && cyclone.lat) {
          const lat = cyclone.lat;
          const lon = cyclone.lon;
          const radius = 1;
          const phi = (90 - lat) * (Math.PI / 180);
          const theta = (lon + 180) * (Math.PI / 180);
          const position = new THREE.Vector3();
          position.setFromSphericalCoords(radius, phi, theta);
          const pin = createHazardPin(position, 0xff00ff);
          pin.userData.clickable = true;
          pin.userData.title = cyclone.name || 'Tropical Cyclone';
          pin.userData.content = `Wind: ${cyclone.wind} knots<br>Pressure: ${cyclone.pressure} hPa`;
          pin.userData.source = 'NOAA NHC';
          scene.add(pin);
        }
      }
    },
  });
}
