import * as THREE from 'three';
import { cacheKey, mayPersist } from './map/MapCache.ts';

const GEBCO_WMS_URL = 'https://wms.gebco.net/mapserv?layer=gebco';

interface GlobeOptions {
  radius?: number;
  segments?: number;
}

export async function createGlobe(scene: THREE.Scene, cache: Awaited<ReturnType<typeof import('./map/MapCache.ts').bindCache>>, options: GlobeOptions = {}): Promise<THREE.Mesh> {
  const radius = options.radius ?? 1;
  const segments = options.segments ?? 64;

  // Create base globe geometry
  const geometry = new THREE.SphereGeometry(radius, segments, segments / 2);
  const material = new THREE.MeshPhongMaterial({
    color: 0x123a5c, // fallback blue color
    shininess: 8,
  });

  const globe = new THREE.Mesh(geometry, material);
  scene.add(globe);

  // Try to load GEBCO bathymetry texture
  try {
    const texture = await loadGebcoTexture(cache);
    if (texture) {
      material.map = texture;
      material.needsUpdate = true;
    }
  } catch (err) {
    console.warn('GEBCO not loaded:', err);
  }

  return globe;
}

async function loadGebcoTexture(cache: Awaited<ReturnType<typeof import('./map/MapCache.ts').bindCache>>): Promise<THREE.Texture | null> {
  if (!mayPersist(GEBCO_WMS_URL)) {
    return null;
  }

  const key = cacheKey('gebco', 'world');
  const cached = await cache.cacheGet<Blob | ArrayBuffer>(key);

  let blob: Blob;
  if (cached && !(cached.data instanceof String)) {
    blob = cached.data instanceof Blob ? cached.data : new Blob([cached.data]);
  } else {
    // Fetch GEBCO WMS image (low-res world view)
    const url = `${GEBCO_WMS_URL}?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&BBOX=-180,-90,180,90&CRS=EPSG:4326&WIDTH=2048&HEIGHT=1024&LAYERS=gebco&FORMAT=image/png&TRANSPARENT=TRUE`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`GEBCO fetch failed: ${res.status}`);
    blob = await res.blob();

    // Cache the image data as Blob
    await cache.cachePut(key, { data: blob });
  }

  try {
    // Create texture from Blob
    const url = URL.createObjectURL(blob);
    const texture = await new THREE.TextureLoader().loadAsync(url);
    URL.revokeObjectURL(url);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  } catch (err) {
    console.warn('GEBCO texture failed:', err);
    return null;
  }
}
