import { directionMatch } from './direction';
import type { FactorId, FactorState, Rating, Sector, Status, Thresholds } from '../types';

/**
 * Lifting condensation level, metres above ground.
 * About 125 m of cloud base per 1 °C between temperature and dew point.
 * Dew point is only used here — it is not shown as its own reading.
 */
export function cloudBaseAgl(temp: number | null, dew: number | null): number | null {
  if (temp == null || dew == null) return null;
  if (!Number.isFinite(temp) || !Number.isFinite(dew)) return null;
  return Math.max(0, (temp - dew) * 125);
}

export function applyOverride(base: Thresholds, override: Partial<Thresholds> | undefined): Thresholds {
  if (!override) return { ...base };
  const next: Thresholds = { ...base, ...override };
  if (next.windIdealMax > next.windMax) next.windIdealMax = Math.round(next.windMax * 0.7 * 10) / 10;
  if (next.gustMax < next.windMax) next.gustMax = next.windMax;
  if (next.cloudClearanceGood < next.cloudClearanceMin) next.cloudClearanceGood = next.cloudClearanceMin + 100;
  if (next.precipMarginal > next.precipMax) next.precipMarginal = 0;
  return next;
}

export const PRESETS: Record<'kennsla' | 'byrjandi' | 'medal' | 'lengra', Thresholds> = {
  kennsla: {
    windIdealMax: 2.5,
    windMax: 3.5,
    gustMax: 5.5,
    gustSpreadMax: 2,
    precipMax: 0,
    precipMarginal: 0,
    rhMarginal: 88,
    rhMax: 95,
    cloudClearanceMin: 200,
    cloudClearanceGood: 400,
    dirMarginDeg: 12,
  },
  byrjandi: {
    windIdealMax: 3.5,
    windMax: 5,
    gustMax: 6.5,
    gustSpreadMax: 2,
    precipMax: 0.1,
    precipMarginal: 0,
    rhMarginal: 90,
    rhMax: 97,
    cloudClearanceMin: 150,
    cloudClearanceGood: 350,
    dirMarginDeg: 15,
  },
  medal: {
    windIdealMax: 5,
    windMax: 7,
    gustMax: 9,
    gustSpreadMax: 3,
    precipMax: 0.2,
    precipMarginal: 0,
    rhMarginal: 93,
    rhMax: 98,
    cloudClearanceMin: 100,
    cloudClearanceGood: 250,
    dirMarginDeg: 20,
  },
  lengra: {
    windIdealMax: 6.5,
    windMax: 9,
    gustMax: 12,
    gustSpreadMax: 4,
    precipMax: 0.4,
    precipMarginal: 0.1,
    rhMarginal: 95,
    rhMax: 99,
    cloudClearanceMin: 60,
    cloudClearanceGood: 180,
    dirMarginDeg: 25,
  },
};

export interface SampleInput {
  wind: number | null;
  gust: number | null;
  dir: number | null;
  precip: number | null;
  rh: number | null;
  temp: number | null;
  dew: number | null;
  cloud: number | null;
}

const EMPTY: Record<FactorId, FactorState> = {
  wind: 'unknown',
  gust: 'unknown',
  dir: 'unknown',
  precip: 'unknown',
  rh: 'unknown',
  cloud: 'unknown',
};

function finite(value: number | null): number | null {
  return value != null && Number.isFinite(value) ? value : null;
}

export function rateConditions(sample: SampleInput, sectors: Sector[], limits: Thresholds): Rating {
  const wind = finite(sample.wind);
  const gust = finite(sample.gust);
  const precip = finite(sample.precip);
  const rh = finite(sample.rh);
  const cloud = finite(sample.cloud);
  const base = cloudBaseAgl(finite(sample.temp), finite(sample.dew));
  const direction = directionMatch(finite(sample.dir), sectors, limits.dirMarginDeg);
  const factors: Record<FactorId, FactorState> = { ...EMPTY };

  if (wind == null) factors.wind = 'unknown';
  else if (wind > limits.windMax) factors.wind = 'fail';
  else if (wind > limits.windMax * 0.85) factors.wind = 'marginal';
  else factors.wind = 'pass';

  if (gust == null) factors.gust = 'unknown';
  else if (gust > limits.gustMax) factors.gust = 'fail';
  else if (wind != null && gust - wind > limits.gustSpreadMax * 1.6) factors.gust = 'fail';
  else if (wind != null && gust - wind > limits.gustSpreadMax) factors.gust = 'marginal';
  else factors.gust = 'pass';

  if (!sectors.length) factors.dir = 'unknown';
  else if (direction === 'unknown') factors.dir = 'unknown';
  else if (direction === 'out') factors.dir = 'fail';
  else if (direction === 'edge') factors.dir = 'marginal';
  else factors.dir = 'pass';

  if (precip == null) factors.precip = 'unknown';
  else if (precip > limits.precipMax) factors.precip = 'fail';
  else if (precip > limits.precipMarginal) factors.precip = 'marginal';
  else factors.precip = 'pass';

  if (rh == null) factors.rh = 'unknown';
  else if (rh > limits.rhMax) factors.rh = 'fail';
  else if (rh > limits.rhMarginal) factors.rh = 'marginal';
  else factors.rh = 'pass';

  if (cloud != null && cloud < 20) factors.cloud = 'pass';
  else if (base == null) factors.cloud = 'unknown';
  else if (base < limits.cloudClearanceMin) factors.cloud = 'fail';
  else if (base < limits.cloudClearanceGood) factors.cloud = 'marginal';
  else factors.cloud = 'pass';

  const status = combine(factors, wind, limits, direction, sectors.length > 0);
  return { status, factors, cloudBaseAgl: base, direction };
}

function combine(
  factors: Record<FactorId, FactorState>,
  wind: number | null,
  limits: Thresholds,
  direction: Rating['direction'],
  siteHasSector: boolean,
): Status {
  if (wind == null) return 'unknown';
  if (siteHasSector && factors.dir === 'unknown') return 'unknown';
  const states = Object.values(factors);
  if (states.includes('fail')) return 'nogo';
  if (states.includes('marginal')) return 'marginal';
  const calm = wind <= limits.windIdealMax;
  const aimed = direction === 'in' || !siteHasSector;
  const knownEnough = factors.precip === 'pass' && factors.rh === 'pass' && factors.cloud === 'pass' && factors.gust !== 'unknown';
  if (calm && aimed && knownEnough && factors.gust === 'pass') return 'perfect';
  return 'flyable';
}

export const STATUS_LABEL: Record<Status, string> = {
  perfect: 'Fljúganlegt',
  flyable: 'Fljúganlegt',
  marginal: 'Á mörkunum',
  nogo: 'Ekki fljúganlegt',
  unknown: '—',
};

export function directionPhrase(direction: Rating['direction']): string {
  switch (direction) {
    case 'in':
      return 'góð átt';
    case 'edge':
      return 'á mörkum áttar';
    case 'out':
      return 'utan áttar';
    default:
      return 'átt óþekkt';
  }
}

export function windTone(speed: number | null): 'flyable' | 'marginal' | 'nogo' | 'unknown' {
  if (speed == null || !Number.isFinite(speed)) return 'unknown';
  if (speed <= 5) return 'flyable';
  if (speed <= 8) return 'marginal';
  return 'nogo';
}
