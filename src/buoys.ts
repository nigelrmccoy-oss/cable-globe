// NOAA NDBC and DART buoys layer
import * as THREE from 'three';
import { cacheKey } from './map/MapCache.ts';
import { createWreckPin, setCamera } from './pins.ts';

// Buoy types from NDBC
type BuoyType = 'TAO/DART' | 'DART' | 'NDBC' | 'Other';

// Buoy station data
interface BuoyStation {
  id: string;
  name: string;
  lat: number;
  lon: number;
  type: BuoyType;
  owner?: string;
}

// Parsed buoy data
interface BuoyData {
  stations: BuoyStation[];
  lastUpdated: Date;
}

// Load and parse NDBC active stations XML
async function loadBuoyData(cache: Awaited<ReturnType<typeof import('./map/MapCache.ts').bindCache>>): Promise<BuoyData | null> {
  const url = '/ndbc/activestations.xml';
  const key = cacheKey('other', 'ndbc-buoys');

  try {
    // Try to get cached data first
    const cached = await cache.cacheGet<BuoyData>(key);
    if (cached && cached.data) {
      // If cached data is less than 24 hours old, use it
      if (Date.now() - cached.ageMs < 24 * 60 * 60 * 1000) {
        return cached.data;
      }
    }

    // Fetch fresh data
    const response = await fetch(url);
    if (!response.ok) {
      console.warn('Failed to fetch NDBC buoy data');
      return null;
    }

    const text = await response.text();
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(text, 'text/xml');

    const stations: BuoyStation[] = [];
    const stationElements = xmlDoc.getElementsByTagName('station');

    for (let i = 0; i < stationElements.length; i++) {
      const station = stationElements[i];
      const id = station.getAttribute('id') || '';
      const name = station.getElementsByTagName('name')[0]?.textContent?.trim() || '';
      const latStr = station.getElementsByTagName('lat')[0]?.textContent?.trim() || '';
      const lonStr = station.getElementsByTagName('lon')[0]?.textContent?.trim() || '';
      const typeStr = station.getElementsByTagName('type')[0]?.textContent?.trim() || '';
      const owner = station.getElementsByTagName('owner')[0]?.textContent?.trim() || '';

      const lat = parseFloat(latStr);
      const lon = parseFloat(lonStr);

      if (id && !isNaN(lat) && !isNaN(lon)) {
        let type: BuoyType = 'Other';
        if (typeStr.includes('TAO/DART')) type = 'TAO/DART';
        else if (typeStr.includes('DART')) type = 'DART';
        else if (typeStr.includes('NDBC')) type = 'NDBC';

        stations.push({
          id,
          name,
          lat,
          lon,
          type,
          owner: owner || undefined
        });
      }
    }

    const data: BuoyData = {
      stations,
      lastUpdated: new Date()
    };

    // Cache the data
    await cache.cachePut(key, data);

    return data;
  } catch (error) {
    console.warn('Error loading buoy data:', error);
    return null;
  }
}

// Create buoy pin
function createBuoyPin(buoy: BuoyStation, scene: THREE.Scene, position: THREE.Vector3): THREE.Object3D {
  // Color by buoy type
  let color: number;
  switch (buoy.type) {
    case 'DART':
      color = 0xff0000; // Red for DART tsunami buoys
      break;
    case 'TAO/DART':
      color = 0xff8800; // Orange for TAO/DART
      break;
    case 'NDBC':
      color = 0x0000ff; // Blue for NDBC
      break;
    default:
      color = 0x888888; // Gray for others
  }

  const pin = createWreckPin(
    {
      id: buoy.id,
      name: buoy.name,
      lat: buoy.lat,
      lon: buoy.lon
    },
    scene,
    position,
    color,
    0.04
  );

  // Add buoy-specific data to pin
  pin.userData.buoy = buoy;

  return pin;
}

// Show buoy info card
function showBuoyCard(buoy: BuoyStation) {
  let card = document.getElementById('buoy-info-card');
  if (!card) {
    card = document.createElement('div');
    card.id = 'buoy-info-card';
    card.style.position = 'fixed';
    card.style.top = '50%';
    card.style.left = '50%';
    card.style.transform = 'translate(-50%, -50%)';
    card.style.backgroundColor = 'white';
    card.style.border = '1px solid #ccc';
    card.style.borderRadius = '8px';
    card.style.padding = '20px';
    card.style.maxWidth = '500px';
    card.style.maxHeight = '80vh';
    card.style.overflow = 'auto';
    card.style.zIndex = '2000';
    card.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)';
    document.body.appendChild(card);
  }

  const link = `https://www.ndbc.noaa.gov/station_page.php?station=${encodeURIComponent(buoy.id)}`;
  card.innerHTML = `
    <h2>Buoy ${buoy.id}</h2>
    <p><strong>Name:</strong> ${escapeHtml(buoy.name)}</p>
    <p><strong>Type:</strong> ${buoy.type}</p>
    ${buoy.owner ? `<p><strong>Owner:</strong> ${escapeHtml(buoy.owner)}</p>` : ''}
    <p><a href="${link}" target="_blank" rel="noopener noreferrer">View on NDBC website</a></p>
    <button id="close-buoy-card" style="margin-top: 10px; padding: 8px 16px; background: #f0f0f0; border: 1px solid #ccc; border-radius: 4px; cursor: pointer;">Close</button>
  `;

  const closeBtn = document.getElementById('close-buoy-card');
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

// Render buoys layer
export async function renderBuoys(
  scene: THREE.Scene,
  cache: Awaited<ReturnType<typeof import('./map/MapCache.ts').bindCache>>,
  camera: THREE.Camera
): Promise<void> {
  // Set camera for raycasting in pins.ts
  setCamera(camera);

  const data = await loadBuoyData(cache);
  if (!data || data.stations.length === 0) {
    // Static hosting has no live NDBC feed; an empty list is expected, not a fault.
    return;
  }

  // Clear existing buoys
  const existing = scene.getObjectByName('buoys-layer');
  if (existing) {
    scene.remove(existing);
  }

  // Create a group for all buoys
  const buoysGroup = new THREE.Group();
  buoysGroup.name = 'buoys-layer';
  scene.add(buoysGroup);

  // Create pins for each buoy
  for (const buoy of data.stations) {
    // Convert lat/lon to 3D position on globe
    const latRad = (buoy.lat * Math.PI) / 180;
    const lonRad = (buoy.lon * Math.PI) / 180;
    const radius = 1.0;
    // Same frame as THREE.SphereGeometry UVs: u=0 (lon -180) is on -x, lon -90 faces +z.
    const x = radius * Math.cos(latRad) * Math.cos(lonRad);
    const y = radius * Math.sin(latRad);
    const z = -radius * Math.cos(latRad) * Math.sin(lonRad);

    const position = new THREE.Vector3(x, y, z);
    const pin = createBuoyPin(buoy, scene, position);
    buoysGroup.add(pin);
  }
}

// Render DART buoys only
export async function renderDartBuoys(
  scene: THREE.Scene,
  cache: Awaited<ReturnType<typeof import('./map/MapCache.ts').bindCache>>,
  camera: THREE.Camera
): Promise<void> {
  // Set camera for raycasting in pins.ts
  setCamera(camera);

  const data = await loadBuoyData(cache);
  if (!data || data.stations.length === 0) {
    // Static hosting has no live NDBC feed; an empty list is expected, not a fault.
    return;
  }

  // Clear existing DART buoys
  const existing = scene.getObjectByName('dart-buoys-layer');
  if (existing) {
    scene.remove(existing);
  }

  // Create a group for DART buoys only
  const dartGroup = new THREE.Group();
  dartGroup.name = 'dart-buoys-layer';
  scene.add(dartGroup);

  // Create pins for DART buoys only
  for (const buoy of data.stations) {
    if (buoy.type === 'DART' || buoy.type === 'TAO/DART') {
      // Convert lat/lon to 3D position on globe
      const latRad = (buoy.lat * Math.PI) / 180;
      const lonRad = (buoy.lon * Math.PI) / 180;
      const radius = 1.0;
      const x = -radius * Math.cos(latRad) * Math.sin(lonRad);
      const z = radius * Math.sin(latRad);
      const y = radius * Math.cos(latRad) * Math.cos(lonRad);

      const position = new THREE.Vector3(x, y, z);
      const pin = createBuoyPin(buoy, scene, position);
      dartGroup.add(pin);
    }
  }
}
