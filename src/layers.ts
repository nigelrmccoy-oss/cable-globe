import * as THREE from 'three';
import { cacheKey, mayPersist } from './map/MapCache.ts';

interface GeoJSON {
  type: 'FeatureCollection';
  features: GeoJSONFeature[];
  attribution?: string;
  coverage?: string;
}

interface GeoJSONFeature {
  type: 'Feature';
  properties?: Record<string, any>;
  geometry: GeoJSONGeometry;
}

interface GeoJSONGeometry {
  type: 'LineString';
  coordinates: [number, number][];
}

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

/** Sample OSM submarine cables for demonstration (not the full world network) */
export function demoOsmCables(): GeoJSON {
  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: {
          submarine: 'yes',
          name: 'TAT-1 (sample)',
          'operator:telecom': 'AT&T, Cable & Wireless',
          'start_date': '1956-09-25',
          'end_date': null,
          'capacity': '36 voice channels',
          'length': 'ESTIMATE: ~4000 km'
        },
        geometry: {
          type: 'LineString',
          coordinates: [
            [-5.25, 56.45], [-52.7, 47.58]
          ]
        }
      }
    ],
    attribution: '© OpenStreetMap contributors'
  };
}

interface OsmCableFeature {
  type: 'telecom' | 'power' | 'pipeline' | 'unknown';
  name?: string;
  tags: Record<string, string>;
  geometry: GeoJSONGeometry;
}

interface EmodnetFeature {
  type: 'telecom' | 'power' | 'pipeline' | 'unknown';
  name?: string;
  tags: Record<string, string>;
  geometry: GeoJSONGeometry;
}

interface GemPipelineFeature {
  type: 'pipeline';
  name?: string;
  tags: Record<string, string>;
  geometry: GeoJSONGeometry;
}

interface NoaaCadastreFeature {
  type: 'telecom' | 'power' | 'pipeline' | 'unknown';
  name?: string;
  tags: Record<string, string>;
  geometry: GeoJSONGeometry;
}

function parseOsmSubmarine(geojson: GeoJSON): OsmCableFeature[] {
  const features: OsmCableFeature[] = [];

  for (const f of geojson.features) {
    if (f.geometry?.type !== 'LineString') continue;

    let type: OsmCableFeature['type'] = 'unknown';
    const tags: Record<string, string> = {};

    // Copy all tags
    if (f.properties) {
      for (const [k, v] of Object.entries(f.properties)) {
        tags[k] = String(v);
      }
    }

    // Classify by tags
    if (tags['power'] === 'cable' && tags['location'] === 'underwater') {
      type = 'power';
    } else if (tags['man_made'] === 'pipeline' && tags['location'] === 'underwater') {
      type = 'pipeline';
    } else if (tags['telecom'] === 'cable' || tags['submarine'] === 'yes' || tags['cableType'] === 'line' || tags['kind'] === 'cable') {
      type = 'telecom';
    }
    if (tags['cableType'] === 'power') type = 'power';
    if (tags['cableType'] === 'pipeline') type = 'pipeline';

    features.push({
      type,
      name: tags['name'],
      tags,
      geometry: f.geometry,
    });
  }

  return features;
}

function parseEmodnet(geojson: GeoJSON): EmodnetFeature[] {
  const features: EmodnetFeature[] = [];

  for (const f of geojson.features) {
    if (f.geometry?.type !== 'LineString') continue;

    let type: EmodnetFeature['type'] = 'unknown';
    const tags: Record<string, string> = {};

    // Copy all tags
    if (f.properties) {
      for (const [k, v] of Object.entries(f.properties)) {
        tags[k] = String(v);
      }
    }

    // Classify by EMODnet tags
    if (tags['ACTIVITY'] === 'Power cable') {
      type = 'power';
    } else if (tags['ACTIVITY'] === 'Pipeline') {
      type = 'pipeline';
    } else if (tags['ACTIVITY'] === 'Telecom cable') {
      type = 'telecom';
    }

    features.push({
      type,
      name: tags['NAME'] || tags['name'],
      tags,
      geometry: f.geometry,
    });
  }

  return features;
}

function parseGemPipelines(geojson: GeoJSON): GemPipelineFeature[] {
  const features: GemPipelineFeature[] = [];

  for (const f of geojson.features) {
    if (f.geometry?.type !== 'LineString') continue;

    const tags: Record<string, string> = {};

    // Copy all tags
    if (f.properties) {
      for (const [k, v] of Object.entries(f.properties)) {
        tags[k] = String(v);
      }
    }

    features.push({
      type: 'pipeline',
      name: tags['name'] || tags['NAME'],
      tags,
      geometry: f.geometry,
    });
  }

  return features;
}

function parseNoaaCadastre(geojson: GeoJSON): NoaaCadastreFeature[] {
  const features: NoaaCadastreFeature[] = [];

  for (const f of geojson.features) {
    if (f.geometry?.type !== 'LineString') continue;

    let type: NoaaCadastreFeature['type'] = 'unknown';
    const tags: Record<string, string> = {};

    // Copy all tags
    if (f.properties) {
      for (const [k, v] of Object.entries(f.properties)) {
        tags[k] = String(v);
      }
    }

    // Classify by NOAA Cadastre tags
    // NOAA data typically has a 'TYPE' or 'CABLE_TYPE' field
    if (tags['TYPE'] === 'Telecom' || tags['CABLE_TYPE'] === 'telecom') {
      type = 'telecom';
    } else if (tags['TYPE'] === 'Power' || tags['CABLE_TYPE'] === 'power') {
      type = 'power';
    } else if (tags['TYPE'] === 'Pipeline' || tags['CABLE_TYPE'] === 'pipeline') {
      type = 'pipeline';
    }

    features.push({
      type,
      name: tags['NAME'] || tags['name'],
      tags,
      geometry: f.geometry,
    });
  }

  return features;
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

  addLayerToggle({
    name: 'OSM Submarine Cables',
    enabled: false,
    attribution: '© OpenStreetMap contributors',
    render: async () => {
      // Load from file or use demo data
      let geojson: GeoJSON;
      try {
        const res = await fetch('/data/osm-submarine.json');
        if (res.ok) {
          geojson = await res.json();
        } else {
          geojson = demoOsmCables();
        }
      } catch {
        geojson = demoOsmCables();
      }

      const cables = parseOsmSubmarine(geojson);

      // Render cables on the globe
      for (const cable of cables) {
        const color = cable.type === 'telecom' ? 0x7df9ff :
                     cable.type === 'power' ? 0xffff00 :
                     cable.type === 'pipeline' ? 0xff0000 : 0x888888;

        const material = new THREE.LineBasicMaterial({
          color,
          linewidth: 2,
        });

        const raw = cable.geometry.coordinates as [number, number][];
        // Split at the antimeridian so a tube never cuts a chord through the globe.
        const segments: [number, number][][] = [];
        let seg: [number, number][] = [];
        for (let i = 0; i < raw.length; i++) {
          if (i > 0 && Math.abs(raw[i][0] - raw[i - 1][0]) > 180) {
            if (seg.length > 1) segments.push(seg);
            seg = [];
          }
          seg.push(raw[i]);
        }
        if (seg.length > 1) segments.push(seg);

        for (const coords of segments) {
          const points: THREE.Vector3[] = [];
          for (const [lon, lat] of coords) {
            const phi = (90 - lat) * (Math.PI / 180);
            const theta = (lon + 90) * (Math.PI / 180);
            points.push(new THREE.Vector3().setFromSphericalCoords(1.014, phi, theta));
          }
          if (points.length < 2) continue;
          const curve = new THREE.CatmullRomCurve3(points);
          const tubular = Math.max(8, points.length * 2);
          // Dark casing under a bright core keeps cables crisp over pale shelf bathymetry.
          const casing = new THREE.Mesh(
            new THREE.TubeGeometry(curve, tubular, 0.016, 6, false),
            new THREE.MeshBasicMaterial({ color: 0x021018, depthTest: true }),
          );
          const core = new THREE.Mesh(
            new THREE.TubeGeometry(curve, tubular, 0.010, 6, false),
            new THREE.MeshBasicMaterial({ color: cable.type === 'telecom' ? 0x5ffcff : color, depthTest: true }),
          );
          casing.renderOrder = 2;
          core.renderOrder = 3;
          const card = {
            kind: 'osm',
            name: cable.name || 'Unnamed OSM submarine feature',
            cableType: cable.tags['cableType'] || cable.type,
            endpoints: [raw[0], raw[raw.length - 1]],
            estimate: cable.tags['estimate'] === 'true',
            sourceUrl: cable.tags['sourceUrl'],
            licence: cable.tags['licence'],
          };
          casing.userData.cableCard = card;
          core.userData.cableCard = card;
          scene.add(casing);
          scene.add(core);
        }
      }
    },
  });

  addLayerToggle({
    name: 'EMODnet Human Activities',
    enabled: false,
    attribution: 'EMODnet Human Activities © EMODnet',
    render: async () => {
      // Load from file or use demo data
      let geojson: GeoJSON;
      try {
        const res = await fetch('/data/emodnet-human-activities.json');
        if (res.ok) {
          geojson = await res.json();
        } else {
          console.warn('EMODnet data not found, using empty dataset');
          geojson = {
            type: 'FeatureCollection',
            features: [],
            attribution: 'EMODnet Human Activities © EMODnet'
          };
        }
      } catch {
        console.warn('EMODnet data load failed, using empty dataset');
        geojson = {
          type: 'FeatureCollection',
          features: [],
          attribution: 'EMODnet Human Activities © EMODnet'
        };
      }

      const features = parseEmodnet(geojson);

      // Render features on the globe
      for (const feature of features) {
        const color = feature.type === 'telecom' ? 0x0000ff :
                     feature.type === 'power' ? 0xffff00 :
                     feature.type === 'pipeline' ? 0xff0000 : 0x888888;

        const material = new THREE.LineBasicMaterial({
          color,
          linewidth: 2,
        });

        const points: THREE.Vector3[] = [];
        for (const [lon, lat] of feature.geometry.coordinates) {
          const phi = (90 - lat) * (Math.PI / 180);
          const theta = (lon + 90) * (Math.PI / 180);
          points.push(new THREE.Vector3().setFromSphericalCoords(1, phi, theta));
        }

        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const line = new THREE.Line(geometry, material);
        const ec = feature.geometry.coordinates as [number, number][];
        line.userData.cableCard = {
          kind: 'emodnet',
          name: feature.name || 'Unnamed EMODnet feature',
          cableType: feature.type,
          endpoints: [ec[0], ec[ec.length - 1]],
          source: 'EMODnet Human Activities (CC BY 4.0)',
        };
        scene.add(line);
      }
    },
  });

  addLayerToggle({
    name: 'GEM Pipelines',
    enabled: false,
    attribution: 'GEM GOIT/GGIT (CC BY 4.0)',
    render: async () => {
      // Load from file or use empty dataset
      let geojson: GeoJSON;
      try {
        const res = await fetch('/data/gem-pipelines.json');
        if (res.ok) {
          geojson = await res.json();
        } else {
          console.warn('GEM pipelines data not found, using empty dataset');
          geojson = {
            type: 'FeatureCollection',
            features: [],
            attribution: 'GEM GOIT/GGIT (CC BY 4.0)'
          };
        }
      } catch {
        console.warn('GEM pipelines data load failed, using empty dataset');
        geojson = {
          type: 'FeatureCollection',
          features: [],
          attribution: 'GEM GOIT/GGIT (CC BY 4.0)'
        };
      }

      const pipelines = parseGemPipelines(geojson);

      // Render pipelines on the globe (orange color for pipelines)
      for (const pipeline of pipelines) {
        const material = new THREE.LineBasicMaterial({
          color: 0xffa500, // Orange for pipelines
          linewidth: 2,
        });

        const points: THREE.Vector3[] = [];
        for (const [lon, lat] of pipeline.geometry.coordinates) {
          const phi = (90 - lat) * (Math.PI / 180);
          const theta = (lon + 90) * (Math.PI / 180);
          points.push(new THREE.Vector3().setFromSphericalCoords(1, phi, theta));
        }

        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const line = new THREE.Line(geometry, material);
        scene.add(line);
      }
    },
  });

  addLayerToggle({
    name: 'NOAA Marine Cadastre (US waters)',
    enabled: false,
    attribution: 'NOAA Marine Cadastre (public domain)',
    render: async () => {
      // Load from file or use empty dataset
      let geojson: GeoJSON;
      try {
        const res = await fetch('/data/noaa-cadastre.json');
        if (res.ok) {
          geojson = await res.json();
        } else {
          console.warn('NOAA Cadastre data not found, using empty dataset');
          geojson = {
            type: 'FeatureCollection',
            features: [],
            attribution: 'NOAA Marine Cadastre (public domain)'
          };
        }
      } catch {
        console.warn('NOAA Cadastre data load failed, using empty dataset');
        geojson = {
          type: 'FeatureCollection',
          features: [],
          attribution: 'NOAA Marine Cadastre (public domain)'
        };
      }

      const cables = parseNoaaCadastre(geojson);

      // Render cables on the globe
      for (const cable of cables) {
        const color = cable.type === 'telecom' ? 0x7df9ff :
                     cable.type === 'power' ? 0xffff00 :
                     cable.type === 'pipeline' ? 0xff0000 : 0x888888;

        const material = new THREE.LineBasicMaterial({
          color,
          linewidth: 2,
        });

        const points: THREE.Vector3[] = [];
        for (const [lon, lat] of cable.geometry.coordinates) {
          const phi = (90 - lat) * (Math.PI / 180);
          const theta = (lon + 90) * (Math.PI / 180);
          points.push(new THREE.Vector3().setFromSphericalCoords(1, phi, theta));
        }

        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const line = new THREE.Line(geometry, material);
        const nc = cable.geometry.coordinates as [number, number][];
        line.userData.cableCard = {
          kind: 'noaa',
          name: cable.name || 'Unnamed NOAA cadastre feature',
          cableType: cable.type,
          endpoints: [nc[0], nc[nc.length - 1]],
          source: 'NOAA Marine Cadastre (public domain)',
        };
        scene.add(line);
      }
    },
  });
}
