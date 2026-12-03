import { visibleInYear as timelineVisibleInYear, currentYear, YEAR_MAX } from './ui/timeline.ts';
import * as THREE from 'three';

interface HistoricCable {
  name: string;
  inServiceFrom: number;
  inServiceTo: number | null;
  capacityNote: string;
  estimate: boolean;
  status: 'failed-early' | 'in-service' | 'retired';
  source: string;
  geometry: {
    type: 'LineString';
    coordinates: [number, number][];
  };
}

interface HistoricCables {
  type: 'FeatureCollection';
  features: Array<{
    type: 'Feature';
    properties: HistoricCable;
    geometry: {
      type: 'LineString';
      coordinates: [number, number][];
    };
  }>;
}

let historicCables: HistoricCables | null = null;

export async function loadHistoric(): Promise<HistoricCables | null> {
  if (historicCables) return historicCables;

  try {
    const response = await fetch('/data/historic-cables.json');
    if (!response.ok) return null;
    historicCables = await response.json();
    return historicCables;
  } catch {
    return null;
  }
}

export function visibleInYear(
  inServiceFrom: number,
  inServiceTo: number | null,
  at: number = currentYear()
): boolean {
  return timelineVisibleInYear(inServiceFrom, inServiceTo, at);
}

export async function renderHistoricCables(
  scene: THREE.Scene,
  cache: Awaited<ReturnType<typeof import('./map/MapCache.ts').bindCache>>,
  camera: THREE.Camera
): Promise<void> {
  const cables = await loadHistoric();
  if (!cables) return;

  // ESTIMATE: Modern OSM/EMODnet layers without a start year are shown only at max year (2026)
  const modernLayersDefaultYear = YEAR_MAX;

  for (const feature of cables.features) {
    const props = feature.properties;
    if (!visibleInYear(props.inServiceFrom, props.inServiceTo)) {
      continue;
    }

    const coordinates = feature.geometry.coordinates;
    const lineGeometry = new THREE.BufferGeometry();
    const positions = new Float32Array(coordinates.length * 3);

    for (let i = 0; i < coordinates.length; i++) {
      const [lon, lat] = coordinates[i];
      const phi = (90 - lat) * (Math.PI / 180);
      const theta = (lon + 180) * (Math.PI / 180);
      const radius = 1.01; // Slightly above globe surface

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.cos(phi);
      positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
    }

    lineGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const lineMaterial = new THREE.LineBasicMaterial({
      color: props.status === 'failed-early' ? 0xff0000 : 0x00ff00,
      linewidth: 2
    });
    const line = new THREE.Line(lineGeometry, lineMaterial);
    scene.add(line);

    // Store reference for later visibility updates
    (line as any).historicCable = props;
  }
}
