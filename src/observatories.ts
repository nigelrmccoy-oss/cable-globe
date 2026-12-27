import * as THREE from 'three';
import observatoriesData from '../data/observatories.json';

interface Observatory {
  name: string;
  type: 'ocean_observatory' | 'hydroacoustic';
  lat: number;
  lon: number;
  source?: string;
  code?: string;
  country?: string;
}


let observatories: Observatory[] = [];

async function loadObservatories(): Promise<void> {
  observatories = observatoriesData as Observatory[];
}

export async function renderObservatories(
  scene: THREE.Scene,
  cache: Awaited<ReturnType<typeof import('./map/MapCache.ts').bindCache>>,
  camera: THREE.Camera
): Promise<void> {
  await loadObservatories();

  // Create pins for ocean observatories
  for (const obs of observatories.filter(o => o.type === 'ocean_observatory')) {
    const lat = obs.lat;
    const lon = obs.lon;
    const radius = 1;
    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (lon + 90) * (Math.PI / 180);

    const position = new THREE.Vector3();
    position.setFromSphericalCoords(radius, phi, theta);

    const geometry = new THREE.ConeGeometry(0.02, 0.05, 32);
    geometry.rotateX(Math.PI / 2);
    const material = new THREE.MeshBasicMaterial({ color: 0x00ff00 });
    const pin = new THREE.Mesh(geometry, material);
    pin.position.copy(position);
    scene.add(pin);

    // Add tooltip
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

    tooltip.innerHTML = `
      <strong>${escapeHtml(obs.name)}</strong><br>
      ${obs.source ? `<small>${escapeHtml(obs.source)}</small>` : ''}
    `;

    // Click handler for info card
    pin.userData.clickable = true;
    pin.userData.observatory = obs;
    pin.userData.tooltip = tooltip;

    // Event listeners for hover and click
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

    function onClick(event: MouseEvent) {
      
      if (!(event.target instanceof HTMLCanvasElement)) return;
      if (pin.getWorldPosition(new THREE.Vector3()).dot(camera.position) <= 0) return;mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
      mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObject(pin);
      if (intersects.length > 0 && obs) {
        showObservatoryCard(obs);
      }
    }

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('click', onClick);

    // Cleanup on removal
    pin.userData.cleanup = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('click', onClick);
      document.body.removeChild(tooltip);
    };
  }

  // Create pins for CTBTO hydroacoustic stations
  for (const obs of observatories.filter(o => o.type === 'hydroacoustic')) {
    const lat = obs.lat;
    const lon = obs.lon;
    const radius = 1;
    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (lon + 90) * (Math.PI / 180);

    const position = new THREE.Vector3();
    position.setFromSphericalCoords(radius, phi, theta);

    const geometry = new THREE.ConeGeometry(0.02, 0.05, 32);
    geometry.rotateX(Math.PI / 2);
    const material = new THREE.MeshBasicMaterial({ color: 0x0000ff });
    const pin = new THREE.Mesh(geometry, material);
    pin.position.copy(position);
    scene.add(pin);

    // Add tooltip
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

    tooltip.innerHTML = `
      <strong>${escapeHtml(obs.code || obs.name)}</strong><br>
      ${obs.country ? escapeHtml(obs.country) : ''}<br>
      ${obs.source ? `<small>${escapeHtml(obs.source)}</small>` : ''}
    `;

    // Click handler for info card
    pin.userData.clickable = true;
    pin.userData.observatory = obs;
    pin.userData.tooltip = tooltip;

    // Event listeners for hover and click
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

    function onClick(event: MouseEvent) {
      
      if (!(event.target instanceof HTMLCanvasElement)) return;
      if (pin.getWorldPosition(new THREE.Vector3()).dot(camera.position) <= 0) return;mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
      mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObject(pin);
      if (intersects.length > 0 && obs) {
        showObservatoryCard(obs);
      }
    }

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('click', onClick);

    // Cleanup on removal
    pin.userData.cleanup = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('click', onClick);
      document.body.removeChild(tooltip);
    };
  }
}

function showObservatoryCard(obs: Observatory): void {
  let card = document.getElementById('observatory-info-card');
  if (!card) {
    card = document.createElement('div');
    card.id = 'observatory-info-card';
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
    <h2>${escapeHtml(obs.name)}</h2>
    ${obs.code ? `<p><strong>Code:</strong> ${escapeHtml(obs.code)}</p>` : ''}
    ${obs.country ? `<p><strong>Country:</strong> ${escapeHtml(obs.country)}</p>` : ''}
    ${obs.source ? `<p><small>Source: ${escapeHtml(obs.source)}</small></p>` : ''}
    <p><small>Military arrays such as SOSUS are classified and not shown.</small></p>
    <button id="close-observatory-card" style="margin-top: 10px; padding: 8px 16px; background: #f0f0f0; border: 1px solid #ccc; border-radius: 4px; cursor: pointer;">Close</button>
  `;

  const closeBtn = document.getElementById('close-observatory-card');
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
