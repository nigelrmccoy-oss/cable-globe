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
    const response = await fetch('./data/historic-cables.json');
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
  globe: THREE.Object3D,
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
    // Build surface arc between consecutive points
    const radius = 1.012;
    const PI = Math.PI;
    const points: THREE.Vector3[] = [];

    for (let i = 0; i < coordinates.length; i++) {
      const [lon, lat] = coordinates[i];
      const phi = (90 - lat) * (PI / 180);
      const theta = (lon + 90) * (PI / 180);
      const v = new THREE.Vector3().setFromSphericalCoords(radius, phi, theta);
      points.push(v);
    }

    // Add intermediate points along the surface
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i].clone().normalize();
      const b = points[i + 1].clone().normalize();
      const angle = a.angleTo(b);
      const steps = Math.max(1, Math.ceil(angle * 180 / Math.PI / 2));

      for (let j = 1; j < steps; j++) {
        const t = j / steps;
        const p = a.clone().lerp(b, t).normalize().multiplyScalar(radius);
        points.splice(i + j, 0, p);
      }
    }

    const lineGeometry = new THREE.BufferGeometry();
    lineGeometry.setFromPoints(points);
    const lineMaterial = new THREE.LineBasicMaterial({
      color: props.status === 'failed-early' ? 0xff5555 : 0x33ff99,
      linewidth: 2
    });
    const line = new THREE.Line(lineGeometry, lineMaterial);
    line.renderOrder = 1;
    globe.add(line);

    // Store reference for later visibility updates
    (line as any).historicCable = props;
    line.userData.cableCard = {
      kind: 'historic',
      name: props.name,
      endpoints: [coordinates[0], coordinates[coordinates.length - 1]],
      estimate: props.estimate,
      source: props.source,
      inServiceFrom: props.inServiceFrom,
      inServiceTo: props.inServiceTo,
      status: props.status,
      capacityNote: props.capacityNote,
    };
  }
}
