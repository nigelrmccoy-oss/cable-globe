/** Inclusive slider domain for v0.1: first Dover–Calais attempt through the present. */
export const YEAR_MIN = 1850;
export const YEAR_MAX = 2026;

let year = YEAR_MAX;

export function setYear(y: number): void {
  year = Math.min(YEAR_MAX, Math.max(YEAR_MIN, Math.round(y)));
}

export function currentYear(): number {
  return year;
}

export function visibleInYear(inServiceFrom: number, inServiceTo: number | null, at: number = year): boolean {
  if (at < inServiceFrom) return false;
  if (inServiceTo !== null && at > inServiceTo) return false;
  return true;
}
