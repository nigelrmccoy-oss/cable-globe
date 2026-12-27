/** Clickable cable info card (v0.2). Pure data shaping + a small DOM card. */

export interface CableCardInfo {
  kind: 'osm' | 'historic' | 'emodnet' | 'noaa' | 'tonga';
  name: string;
  cableType?: string;
  endpoints?: [number, number][];
  estimate?: boolean;
  source?: string;
  sourceUrl?: string;
  licence?: string;
  inServiceFrom?: number;
  inServiceTo?: number | null;
  status?: string;
  capacityNote?: string;
}

export interface CableInfoEntry {
  id: string;
  name: string;
  length_km: number | null;
  rfs_year: number;
  owners: string[];
  landing_points: { name: string; country: string }[];
  summary?: string;
  source?: string;
}

export interface CableCardModel {
  title: string;
  rows: [string, string][];
  note: string;
}

const KIND_LABEL: Record<CableCardInfo['kind'], string> = {
  osm: 'OpenStreetMap submarine feature',
  historic: 'Historic cable (schematic)',
  emodnet: 'EMODnet Human Activities',
  noaa: 'NOAA Marine Cadastre',
  tonga: 'Tonga Cable System (schematic)',
};

function norm(s: string): string {
  return s.toLowerCase().replace(/[–—]/g, '-').replace(/\s+/g, ' ').trim();
}

/** Match a drawn cable to the local Wikipedia cable list by name (exact, then prefix). */
export function matchCableInfo(name: string, list: CableInfoEntry[]): CableInfoEntry | undefined {
  const n = norm(name);
  if (!n) return undefined;
  const exact = list.find((c) => norm(c.name) === n);
  if (exact) return exact;
  return list.find((c) => {
    const cn = norm(c.name);
    return cn.length >= 4 && (n.startsWith(cn) || cn.startsWith(n));
  });
}

export function formatLonLat([lon, lat]: [number, number]): string {
  const ns = lat >= 0 ? 'N' : 'S';
  const ew = lon >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(2)}°${ns} ${Math.abs(lon).toFixed(2)}°${ew}`;
}

export function buildCableCard(info: CableCardInfo, list: CableInfoEntry[], tongaState?: string): CableCardModel {
  const rows: [string, string][] = [];
  const match = matchCableInfo(info.kind === 'tonga' ? 'Tonga Cable System' : info.name, list);
  rows.push(['Layer', KIND_LABEL[info.kind]]);
  if (info.cableType) {
    const t = info.cableType === 'power' ? 'Power cable' : info.cableType === 'pipeline' ? 'Pipeline' : info.cableType === 'line' || info.cableType === 'telecom' ? 'Telecom cable' : info.cableType;
    rows.push(['Type', t]);
  }
  if (match) {
    if (match.landing_points?.length) {
      rows.push(['Landing points', match.landing_points.map((p) => `${p.name} (${p.country})`).join(' · ')]);
    }
    if (match.rfs_year) rows.push(['Ready for service', String(match.rfs_year)]);
    if (match.length_km != null) rows.push(['Length', `${match.length_km.toLocaleString('en-US')} km`]);
    if (match.owners?.length) rows.push(['Owners', match.owners.join(', ')]);
  } else if (info.kind === 'tonga') {
    rows.push(['Landing points', "Nuku'alofa, Tongatapu (Tonga) · Suva, Viti Levu (Fiji)"]);
  }
  if (info.endpoints && info.endpoints.length >= 2) {
    rows.push(['Drawn endpoints', `${formatLonLat(info.endpoints[0])} → ${formatLonLat(info.endpoints[info.endpoints.length - 1])}`]);
  }
  if (info.inServiceFrom != null) {
    const to = info.inServiceTo == null ? 'still listed' : info.inServiceTo === info.inServiceFrom ? String(info.inServiceTo) : String(info.inServiceTo);
    rows.push(['In service', `${info.inServiceFrom} – ${to}`]);
  }
  if (info.status) rows.push(['Status', info.status.replace('-', ' ')]);
  if (info.capacityNote) rows.push(['Note', info.capacityNote]);
  if (tongaState) rows.push(['Tonga 2022', tongaState]);
  const src = info.sourceUrl || info.source || match?.source;
  if (src) rows.push(['Source', src]);
  if (info.licence) rows.push(['Licence', info.licence]);

  let note: string;
  if (info.kind === 'tonga') {
    note = 'ESTIMATE: schematic great-circle path between the published landing towns, not the surveyed route.';
  } else if (info.estimate || info.kind === 'historic') {
    note = 'ESTIMATE: schematic route between landing points, not a surveyed cable path.';
  } else {
    note = 'Route as mapped in the source dataset. Drawn endpoints are the ends of this mapped segment, not necessarily the landing stations.';
  }
  return { title: info.name || 'Unnamed cable', rows, note };
}

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
}

export function mountCableCard(): { show: (m: CableCardModel) => void; hide: () => void; el: HTMLElement } {
  const el = document.createElement('aside');
  el.id = 'cableCard';
  el.hidden = true;
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', 'Cable information');
  document.body.appendChild(el);
  const hide = () => { el.hidden = true; };
  el.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('[data-close]')) hide();
  });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(); });
  const show = (m: CableCardModel) => {
    el.innerHTML =
      `<button type="button" data-close aria-label="Close cable card">×</button>` +
      `<h3>${esc(m.title)}</h3>` +
      '<dl>' + m.rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('') + '</dl>' +
      `<p class="note">${esc(m.note)}</p>`;
    el.hidden = false;
  };
  return { show, hide, el };
}
