/** Region jump presets for the v0.2 control strip. Camera distance is kept from the current zoom. */
export interface ViewRegion {
  id: string;
  label: string;
  lat: number;
  lon: number;
}

export const DEFAULT_VIEW = { lat: 0, lon: -90, distance: 3.2 };

export const VIEW_REGIONS: ViewRegion[] = [
  { id: 'americas', label: 'Americas', lat: 15, lon: -80 },
  { id: 'europe-africa', label: 'Europe/Africa', lat: 30, lon: 8 },
  { id: 'asia', label: 'Asia', lat: 25, lon: 100 },
  { id: 'pacific-tonga', label: 'Pacific/Tonga', lat: -19.6, lon: -178.4 },
];

export type TongaPhase = 'outage' | 'repaired';

/** Outage phase shows the Tonga link severed (orange); repaired shows it back in service (cyan). */
export function tongaPhaseSevered(phase: TongaPhase): boolean {
  return phase === 'outage';
}

export const TONGA_PHASE_LABEL: Record<TongaPhase, string> = {
  outage: 'Outage: cut 15 Jan 2022, restored 22 Feb 2022',
  repaired: 'Repaired: in service again from 22 Feb 2022',
};
