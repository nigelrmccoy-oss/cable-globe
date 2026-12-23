import { askPersist, cacheNotice, storagePersisted } from '../map/MapCache.ts';
import { getLayers } from '../layers.ts';

export type CacheApi = {
  cacheStats: () => Promise<{ count: number; bytes: number; notice: string; persisted: boolean | null }>;
  clearMapCache: () => Promise<void>;
};

export type OptionsApi = CacheApi & {
  toggleLayer: (layerName: string, enabled: boolean) => void;
};

function fmtBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 ** 2) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(1)} MB`;
  return `${(n / 1024 ** 3).toFixed(2)} GB`;
}

export function bindOptions(root: HTMLElement, api: OptionsApi): () => Promise<void> {
  const sizeEl = root.querySelector('#mcSize')!;
  const countEl = root.querySelector('#mcCount')!;
  const persistEl = root.querySelector('#mcPersist')!;
  const noticeEl = root.querySelector('#mcNotice')!;
  const clearBtn = root.querySelector<HTMLButtonElement>('#mcClear')!;

  // Add layers section
  const layersSection = document.createElement('div');
  layersSection.id = 'layersSection';
  layersSection.innerHTML = `
    <h4>Layers</h4>
    <div id="layersContainer"></div>
  `;
  root.appendChild(layersSection);

  const layersContainer = root.querySelector('#layersContainer')!;

  async function refresh(): Promise<void> {
    await askPersist();
    const s = await api.cacheStats();
    sizeEl.textContent = `${fmtBytes(s.bytes)} of 16 GB`;
    countEl.textContent = String(s.count);
    const p = s.persisted ?? storagePersisted;
    persistEl.textContent = p === true ? 'granted' : p === false ? 'not granted' : 'unknown';
    noticeEl.textContent = s.notice || cacheNotice || '';

    // Refresh layer toggles
    const layers = getLayers();
    const cableLayers = ['OSM Submarine Cables', 'EMODnet Human Activities', 'NOAA Marine Cadastre (US waters)'];
    layersContainer.innerHTML = '';

    for (const layerName of cableLayers) {
      const layer = layers.find(l => l.name === layerName);
      if (layer) {
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.id = `layer-${layerName}`;
        checkbox.checked = layer.enabled;

        const label = document.createElement('label');
        label.htmlFor = `layer-${layerName}`;
        label.textContent = layerName;

        checkbox.addEventListener('change', () => {
          layer.enabled = checkbox.checked;
          api.toggleLayer(layerName, checkbox.checked);
        });

        const div = document.createElement('div');
        div.className = 'kpi';
        div.appendChild(checkbox);
        div.appendChild(label);
        layersContainer.appendChild(div);
      }
    }
  }

  clearBtn.addEventListener('click', async () => {
    await api.clearMapCache();
    await refresh();
  });
  void refresh();
  return refresh;
}
