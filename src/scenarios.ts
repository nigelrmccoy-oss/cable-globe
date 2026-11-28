import { setYear } from './ui/timeline.ts';

interface Scenario {
  name: string;
  startDate: Date;
  endDate: Date;
  description: string;
  source: string;
  apply: () => void;
  clear: () => void;
}

let currentScenario: Scenario | null = null;

const tongaScenario: Scenario = {
  name: 'Tonga 2022',
  startDate: new Date('2022-01-15'),
  endDate: new Date('2022-02-22'),
  description: 'Tonga volcanic eruption cut international cable on 15 Jan 2022, repaired by 22 Feb 2022.',
  source: 'https://www.rnz.co.nz/international/pacific-news/tonga-volcano-eruption',
  apply: () => {
    setYear(2022);
    // Mark as applied
    currentScenario = tongaScenario;
  },
  clear: () => {
    currentScenario = null;
  }
};

export function applyScenario(scenarioName: string): void {
  if (scenarioName === 'tonga-2022') {
    tongaScenario.apply();
  }
}

export function clearScenario(): void {
  if (currentScenario) {
    currentScenario.clear();
  }
}

export function getCurrentScenario(): Scenario | null {
  return currentScenario;
}

export function isScenarioActive(): boolean {
  return currentScenario !== null;
}
