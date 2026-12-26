import * as THREE from 'three';
import { cacheKey, mayPersist } from './map/MapCache.ts';

const GEBCO_WMS_URL = 'https://wms.gebco.net/mapserv?layer=GEBCO_LATEST';

interface GlobeOptions {
  radius?: number;
  segments?: number;
  camera?: THREE.Camera;
  renderer?: THREE.WebGLRenderer;
}

export async function createGlobe(scene: THREE.Scene, cache: Awaited<ReturnType<typeof import('./map/MapCache.ts').bindCache>>, options: GlobeOptions = {}): Promise<THREE.Mesh> {
  let textureApplied = false;
  const radius = options.radius ?? 1;
  const segments = options.segments ?? 64;

  // Create base globe geometry
  const geometry = new THREE.SphereGeometry(radius, segments, segments / 2);
  const material = new THREE.MeshBasicMaterial({
    color: 0x123a5c, // fallback blue color
  });

  const globe = new THREE.Mesh(geometry, material);
  scene.add(globe);

  // Try to load GEBCO bathymetry texture
  try {
    const texture = await loadGebcoTexture(cache);
    if (texture) {
      material.map = texture;
      material.color.set(0xffffff);
      material.needsUpdate = true;
      textureApplied = true;
    }
  } catch (err) {
    console.warn('GEBCO not loaded:', err);
  }

  // Set up depth readout if camera and renderer are provided
  if (options.camera && options.renderer) {
    setupDepthReadout(scene, cache, options.camera, options.renderer, globe);
  }

  globe.userData.textureApplied = textureApplied;
  return globe;
}

async function loadGebcoTexture(cache: Awaited<ReturnType<typeof import('./map/MapCache.ts').bindCache>>): Promise<THREE.Texture | null> {
  if (!mayPersist(GEBCO_WMS_URL)) {
    return null;
  }

  const key = cacheKey('gebco', 'world-opaque-wms13-latlon');
  const cached = await cache.cacheGet<Blob | ArrayBuffer>(key);

  // cachePut stores the row payload as given, so the image comes back wrapped as { data: Blob }.
  const raw: unknown = cached ? cached.data : null;
  const stored: unknown = raw instanceof Blob || raw instanceof ArrayBuffer
    ? raw
    : (raw && typeof raw === 'object' ? (raw as { data?: unknown }).data : null);

  const fromBlob = async (blob: Blob): Promise<THREE.Texture> => {
    const url = URL.createObjectURL(blob);
    try {
      const texture = await new THREE.TextureLoader().loadAsync(url);
      texture.colorSpace = THREE.SRGBColorSpace;
      return texture;
    } finally {
      URL.revokeObjectURL(url);
    }
  };

  if (stored instanceof Blob || stored instanceof ArrayBuffer) {
    try {
      return await fromBlob(stored instanceof Blob ? stored : new Blob([stored]));
    } catch (err) {
      console.warn('Cached GEBCO texture unreadable, refetching:', err);
    }
  }

  try {
    // Fetch GEBCO WMS image (low-res world view)
    const url = GEBCO_WMS_URL + '&SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&BBOX=-90,-180,90,180&CRS=EPSG:4326&WIDTH=2048&HEIGHT=1024&LAYERS=GEBCO_LATEST&FORMAT=image/png&TRANSPARENT=FALSE';
    const res = await fetch(url);
    if (!res.ok) throw new Error('GEBCO fetch failed: ' + res.status);
    const blob = await res.blob();
    // Cache the image data as Blob
    await cache.cachePut(key, { data: blob });
    return await fromBlob(blob);
  } catch (err) {
    console.warn('GEBCO texture failed:', err);
    return null;
  }
}

function setupDepthReadout(
  scene: THREE.Scene,
  cache: Awaited<ReturnType<typeof import('./map/MapCache.ts').bindCache>>,
  camera: THREE.Camera,
  renderer: THREE.WebGLRenderer,
  globe: THREE.Mesh
): void {
  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2();

  // Create depth readout element
  let readout = document.getElementById('depth-readout');
  if (!readout) {
    readout = document.createElement('div');
    readout.id = 'depth-readout';
    readout.style.position = 'absolute';
    readout.style.bottom = '20px';
    readout.style.left = '20px';
    readout.style.backgroundColor = 'rgba(0, 0, 0, 0.7)';
    readout.style.color = 'white';
    readout.style.padding = '8px 12px';
    readout.style.borderRadius = '4px';
    readout.style.fontSize = '14px';
    readout.style.fontFamily = 'sans-serif';
    readout.style.pointerEvents = 'none';
    readout.style.zIndex = '1000';
    readout.style.display = 'none';
    document.body.appendChild(readout);
  }

  // Handle click on renderer
  renderer.domElement.addEventListener('click', async (event) => {
    // Convert mouse position to normalized device coordinates
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

    // Raycast from camera through mouse position
    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObject(globe);

    if (intersects.length > 0) {
      const point = intersects[0].point;
      const lat = 90 - (Math.acos(point.y) * 180 / Math.PI);
      const lon = ((Math.atan2(point.z, point.x) * 180 / Math.PI) + 360) % 360;

      // Get depth from GEBCO
      const depth = await getDepthAtCoordinates(cache, lat, lon);
      if (depth !== null) {
        readout.textContent = `Depth: ${depth.toFixed(0)} m (approx., GEBCO 2024)`;
        readout.style.display = 'block';
      } else {
        readout.style.display = 'none';
      }
    } else {
      readout.style.display = 'none';
    }
  });
}

async function getDepthAtCoordinates(
  cache: Awaited<ReturnType<typeof import('./map/MapCache.ts').bindCache>>,
  lat: number,
  lon: number
): Promise<number | null> {
  try {
    const url = `${GEBCO_WMS_URL}&SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo&BBOX=${lat - 0.01},${lon - 0.01},${lat + 0.01},${lon + 0.01}&CRS=EPSG:4326&WIDTH=256&HEIGHT=256&LAYERS=GEBCO_LATEST&QUERY_LAYERS=GEBCO_LATEST&INFO_FORMAT=text/plain&FEATURE_COUNT=1&I=128&J=128`;
    const res = await fetch(url);
    if (!res.ok) return null;

    const text = await res.text();
    // Parse the depth value from the response
    // GEBCO GetFeatureInfo returns values like "depth: -3245.0"
    const match = text.match(/depth:\s*([-\d.]+)/i);
    if (match) {
      const depth = parseFloat(match[1]);
      return depth >= 0 ? -depth : depth; // Ensure positive depth
    }
    return null;
  } catch (err) {
    console.warn('Failed to get depth:', err);
    return null;
  }
}
