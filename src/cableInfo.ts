/** Cable information from local Wikipedia data. */

interface CableInfo {
  id: string;
  name: string;
  length_km: number | null;
  rfs_year: number;
  owners: string[];
  landing_points: {
    name: string;
    country: string;
    lat: number | null;
    lon: number | null;
  }[];
  summary: string;
  source: string;
}

interface CableInfoData {
  cables: CableInfo[];
}

let cableData: CableInfo[] = [];

/** Load cable information from data files. */
export async function loadCableInfo(): Promise<void> {
  try {
    // Load main cable info file
    const mainResponse = await fetch('/data/cable_info.json');
    if (!mainResponse.ok) {
      console.warn('Could not load cable_info.json');
      return;
    }
    const mainData: CableInfo[] = await mainResponse.json();
    cableData = [...mainData];

    // Load any additional split files
    for (let i = 1; ; i++) {
      const response = await fetch(`/data/cable_info_${i}.json`);
      if (!response.ok) break;
      const data: CableInfo[] = await response.json();
      cableData = [...cableData, ...data];
    }
  } catch (error) {
    console.warn('Error loading cable info:', error);
  }
}

/** Get cable info by ID. */
export function getCableById(id: string): CableInfo | undefined {
  return cableData.find(c => c.id === id);
}

/** Get cable info by name (case-insensitive partial match). */
export function getCableByName(name: string): CableInfo | undefined {
  return cableData.find(c =>
    c.name.toLowerCase().includes(name.toLowerCase())
  );
}

/** Get landing point names for a cable. */
export function getLandingPointNames(cable: CableInfo): string[] {
  return cable.landing_points.map(lp => lp.name);
}

/** Create a tooltip HTML for cable hover. */
export function createCableTooltip(cable: CableInfo): string {
  const length = cable.length_km !== null
    ? `${cable.length_km.toLocaleString()} km`
    : 'unknown length';
  const landingPoints = getLandingPointNames(cable).join(' → ');
  return `
    <div class="cable-tooltip">
      <strong>${cable.name}</strong><br>
      ${cable.rfs_year} (${length})<br>
      ${landingPoints}
    </div>
  `;
}

/** Create an info card HTML for cable click. */
export function createCableInfoCard(cable: CableInfo): string {
  return `
    <div class="cable-info-card">
      <h2>${cable.name}</h2>
      <p><strong>RFS Year:</strong> ${cable.rfs_year}</p>
      ${cable.length_km !== null ? `<p><strong>Length:</strong> ${cable.length_km.toLocaleString()} km</p>` : ''}
      <p><strong>Owners:</strong> ${cable.owners.join(', ')}</p>
      <p><strong>Landing Points:</strong> ${getLandingPointNames(cable).join(', ')}</p>
      <div class="cable-summary">${cable.summary}</div>
      <div class="cable-source">${cable.source}</div>
    </div>
  `;
}
