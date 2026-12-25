import { directionMatch } from './direction';
import type { Sector } from '../types';

export const WIND_DIR_FILTERS = ['N', 'NA', 'A', 'SA', 'S', 'SV', 'V', 'NV'] as const;
export type WindDirPoint = (typeof WIND_DIR_FILTERS)[number];
export type WindDirFilter = WindDirPoint | 'all';

/** Centre of each 8-point Icelandic compass, degrees clockwise from north. */
export const WIND_DIR_DEG: Record<WindDirPoint, number> = {
  N: 0,
  NA: 45,
  A: 90,
  SA: 135,
  S: 180,
  SV: 225,
  V: 270,
  NV: 315,
};

export function isWindDirFilter(value: string): value is WindDirFilter {
  return value === 'all' || (WIND_DIR_FILTERS as readonly string[]).includes(value);
}

/**
 * True when the takeoff sector covers the chosen wind-from direction.
 * A wide sector such as N–ANA still matches N, NA, and the headings in between.
 */
export function takeoffAllowsWindDir(sectors: Sector[], filter: WindDirFilter): boolean {
  if (filter === 'all') return true;
  if (!sectors.length) return false;
  return directionMatch(WIND_DIR_DEG[filter], sectors, 0) === 'in';
}

export function windDirPillLabel(filter: WindDirFilter, lang: 'is' | 'en' = 'is'): string {
  const word = lang === 'en' ? 'Dir' : 'Átt';
  return filter === 'all' ? `${word} ▾` : `${word}: ${filter} ▾`;
}
