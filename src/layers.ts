import * as THREE from 'three';
import { cacheKey, mayPersist } from './map/MapCache.ts';

interface LayerToggle {
  name: string;
  enabled: boolean;
  attribution: string;
  render: (scene: THREE.Scene) => Promise<void>;
}

const layers: LayerToggle[] = [];

export function addLayerToggle(toggle: LayerToggle): void {
  layers.push(toggle);
}

export function getLayers(): LayerToggle[] {
  return layers;
}

async function loadEmodnetTexture(cache: Awaited<ReturnType<typeof import('./map/MapCache.ts').bindCache>>): Promise<THREE.Texture | null> {
  const url = 'https://ows.emodnet-bathymetry.eu/wms';
  if (!mayPersist(url)) return null;

  const key = cacheKey('other', 'emodnet-bathymetry');
  const cached = await cache.cacheGet<Blob | ArrayBuffer>(key);

  let blob: Blob;
  if (cached && !(cached.data instanceof String)) {
    blob = cached.data instanceof Blob ? cached.data : new Blob([cached.data]);
  } else {
    const wmsUrl = `${url}?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&BBOX=-180,-90,180,90&CRS=EPSG:4326&WIDTH=2048&HEIGHT=1024&LAYERS=emodnet:mean_atlas_land&FORMAT=image/png&TRANSPARENT=TRUE`;
    const res = await fetch(wmsUrl);
    if (!res.ok) throw new Error(`EMODnet fetch failed: ${res.status}`);
    blob = await res.blob();
    await cache.cachePut(key, { data: blob });
  }

  try {
    const textureUrl = URL.createObjectURL(blob);
    const texture = await new THREE.TextureLoader().loadAsync(textureUrl);
    URL.revokeObjectURL(textureUrl);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  } catch (err) {
    console.warn('EMODnet texture failed:', err);
    return null;
  }
}

async function loadNoaaTexture(cache: Awaited<ReturnType<typeof import('./map/MapCache.ts').bindCache>>): Promise<THREE.Texture | null> {
  const url = 'https://gis.charttools.noaa.gov/arcgis/rest/services/MCS/NOAAChartDisplay/MapServer/exts/MaritimeChartService/WMSServer';
  if (!mayPersist(url)) return null;

  const key = cacheKey('other', 'noaa-charts');
  const cached = await cache.cacheGet<Blob | ArrayBuffer>(key);

  let blob: Blob;
  if (cached && !(cached.data instanceof String)) {
    blob = cached.data instanceof Blob ? cached.data : new Blob([cached.data]);
  } else {
    const wmsUrl = `${url}?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&BBOX=-180,-90,180,90&CRS=EPSG:4326&WIDTH=2048&HEIGHT=1024&LAYERS=0&FORMAT=image/png&TRANSPARENT=TRUE`;
    const res = await fetch(wmsUrl);
    if (!res.ok) throw new Error(`NOAA fetch failed: ${res.status}`);
    blob = await res.blob();
    await cache.cachePut(key, { data: blob });
  }

  try {
    const textureUrl = URL.createObjectURL(blob);
    const texture = await new THREE.TextureLoader().loadAsync(textureUrl);
    URL.revokeObjectURL(textureUrl);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  } catch (err) {
    console.warn('NOAA texture failed:', err);
    return null;
  }
}

async function loadOpenSeaMap(cache: Awaited<ReturnType<typeof import('./map/MapCache.ts').bindCache>>): Promise<THREE.Texture | null> {
  // OpenSeaMap is tile-based, not WMS, so we'll create a simple texture for demonstration
  // In a real implementation, this would use THREE.RGBELoadingRenderer or similar for tiles
  return null;
}

export async function setupLayers(scene: THREE.Scene, cache: Awaited<ReturnType<typeof import('./map/MapCache.ts').bindCache>>): Promise<void> {
  addLayerToggle({
    name: 'EMODnet Bathymetry',
    enabled: false,
    attribution: 'EMODnet Bathymetry © EMODnet',
    render: async () => {
      const texture = await loadEmodnetTexture(cache);
      if (texture) {
        // Create a sphere for the overlay
        const geometry = new THREE.SphereGeometry(1.01, 64, 32);
        const material = new THREE.MeshBasicMaterial({
          map: texture,
          transparent: true,
        });
        const overlay = new THREE.Mesh(geometry, material);
        scene.add(overlay);
      }
    },
  });

  addLayerToggle({
    name: 'NOAA Charts',
    enabled: false,
    attribution: 'NOAA Charts © NOAA',
    render: async () => {
      const texture = await loadNoaaTexture(cache);
      if (texture) {
        const geometry = new THREE.SphereGeometry(1.01, 64, 32);
        const material = new THREE.MeshBasicMaterial({
          map: texture,
          transparent: true,
        });
        const overlay = new THREE.Mesh(geometry, material);
        scene.add(overlay);
      }
    },
  });

  addLayerToggle({
    name: 'OpenSeaMap Seamarks',
    enabled: false,
    attribution: 'OpenSeaMap © OpenStreetMap contributors',
    render: async () => {
      await loadOpenSeaMap(cache);
      // Tile-based rendering would be implemented here
    },
  });
}
