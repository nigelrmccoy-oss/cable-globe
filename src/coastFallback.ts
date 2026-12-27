import * as THREE from 'three';

type Ring = number[][];

function sph(lon: number, lat: number, r = 1.004): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 90) * (Math.PI / 180);
  return new THREE.Vector3().setFromSphericalCoords(r, phi, theta);
}

function addRing(group: THREE.Group, ring: Ring): void {
  if (!ring || ring.length < 2) return;
  const pts = ring.map(([lon, lat]) => sph(lon, lat));
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xf4f1d0, transparent: true, opacity: 0.85 }));
  group.add(line);
}

/** Natural Earth 110m country outlines, public domain. Used when GEBCO imagery is unavailable, and kept as a light coastline cue. */
export async function addCoastlineFallback(scene: THREE.Object3D, force = false, textureApplied = true): Promise<void> {
  // Keep outlines visible as a coastline cue even when imagery loaded.
  void force; void textureApplied;
  try {
    const res = await fetch('./data/coastline-fallback.geojson');
    if (!res.ok) return;
    const fc = await res.json() as { features: { geometry: { type: string; coordinates: unknown } }[] };
    const group = new THREE.Group();
    group.name = 'coastline-fallback';
    for (const f of fc.features) {
      const g = f.geometry;
      if (!g) continue;
      if (g.type === 'Polygon') {
        for (const ring of g.coordinates as Ring[]) addRing(group, ring);
      } else if (g.type === 'MultiPolygon') {
        for (const poly of g.coordinates as Ring[][]) {
          for (const ring of poly) addRing(group, ring);
        }
      }
    }
    scene.add(group);
  } catch {
    /* offline fallback is optional */
  }
}

function greatCircle(lon1: number, lat1: number, lon2: number, lat2: number, n = 64): THREE.Vector3[] {
  const toVec = (lon: number, lat: number) => {
    const la = lat * Math.PI / 180, lo = lon * Math.PI / 180;
    return new THREE.Vector3(Math.cos(la) * Math.cos(lo), Math.sin(la), Math.cos(la) * Math.sin(lo));
  };
  const a = toVec(lon1, lat1);
  const b = toVec(lon2, lat2);
  const omega = Math.acos(Math.min(1, Math.max(-1, a.dot(b))));
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    let v: THREE.Vector3;
    if (omega < 1e-6) v = a.clone();
    else {
      const s1 = Math.sin((1 - t) * omega) / Math.sin(omega);
      const s2 = Math.sin(t * omega) / Math.sin(omega);
      v = a.clone().multiplyScalar(s1).add(b.clone().multiplyScalar(s2));
    }
    const lat = Math.asin(Math.min(1, Math.max(-1, v.y))) * 180 / Math.PI;
    let lon = Math.atan2(v.z, v.x) * 180 / Math.PI;
    if (lon < -180) lon += 360;
    if (lon > 180) lon -= 360;
    pts.push(sph(lon, lat, 1.012));
  }
  return pts;
}

/** Schematic Tonga–Fiji link from published landing towns. Path between landings is ESTIMATE. */
export function addTongaLink(scene: THREE.Object3D): THREE.Line {
  const pts = greatCircle(-175.21859, -21.1267, 178.44217, -18.14159);
  const curve = new THREE.CatmullRomCurve3(pts);
  const tube = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 64, 0.024, 10, false),
    new THREE.MeshBasicMaterial({ color: 0x66d0ff }),
  );
  tube.name = 'tonga-cable-system';
  tube.userData.tongaLink = true;
  tube.userData.cableCard = {
    kind: 'tonga',
    name: 'Tonga Cable System (Tonga–Fiji)',
    cableType: 'telecom',
    endpoints: [[-175.21859, -21.1267], [178.44217, -18.14159]],
    estimate: true,
  };
  tube.renderOrder = 4;
  scene.add(tube);
  for (const end of [pts[0], pts[pts.length - 1]]) {
    const marker = new THREE.Mesh(
      new THREE.SphereGeometry(0.028, 12, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
    );
    marker.position.copy(end);
    marker.name = 'tonga-cable-landing';
    marker.userData.cableCard = tube.userData.cableCard;
    scene.add(marker);
  }
  return tube as unknown as THREE.Line;
}

export function setTongaSevered(line: THREE.Object3D, severed: boolean): void {
  const mat = (line as THREE.Mesh).material as THREE.MeshBasicMaterial;
  if (severed) {
    mat.color.set(0xffb000);
    mat.transparent = false;
    mat.opacity = 1;
  } else {
    mat.color.set(0x66d0ff);
    mat.transparent = false;
    mat.opacity = 1;
  }
  mat.needsUpdate = true;
}
