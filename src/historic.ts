import { visibleInYear as timelineVisibleInYear, currentYear } from './ui/timeline';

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
