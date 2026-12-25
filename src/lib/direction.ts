import type { Sector } from '../types';

/** Centre of each 16-point compass, degrees clockwise from north. */
const COMPASS: Record<string, number> = {
  N: 0,
  NNE: 22.5,
  NE: 45,
  ENE: 67.5,
  E: 90,
  ESE: 112.5,
  SE: 135,
  SSE: 157.5,
  S: 180,
  SSW: 202.5,
  SW: 225,
  WSW: 247.5,
  W: 270,
  WNW: 292.5,
  NW: 315,
  NNW: 337.5,
};

const IS_ALIAS: Record<string, string> = {
  NNA: 'NNE',
  NA: 'NE',
  ANA: 'ENE',
  A: 'E',
  ASA: 'ESE',
  SA: 'SE',
  SSA: 'SSE',
  SSV: 'SSW',
  SV: 'SW',
  VSV: 'WSW',
  V: 'W',
  VNV: 'WNW',
  NV: 'NW',
  NNV: 'NNW',
};

const TO_IS: Record<string, string> = {
  N: 'N',
  NNE: 'NNA',
  NE: 'NA',
  ENE: 'ANA',
  E: 'A',
  ESE: 'ASA',
  SE: 'SA',
  SSE: 'SSA',
  S: 'S',
  SSW: 'SSV',
  SW: 'SV',
  WSW: 'VSV',
  W: 'V',
  WNW: 'VNV',
  NW: 'NV',
  NNW: 'NNV',
};

const IS_POINTS = ['N', 'NNA', 'NA', 'ANA', 'A', 'ASA', 'SA', 'SSA', 'S', 'SSV', 'SV', 'VSV', 'V', 'VNV', 'NV', 'NNV'];

/** Half-width of one hopp.la compass token. Adjacent tokens then meet exactly. */
const HALF = 22.5;

export function normalizeDeg(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

export function angDist(a: number, b: number): number {
  const d = Math.abs(normalizeDeg(a) - normalizeDeg(b));
  return d > 180 ? 360 - d : d;
}

export function lerpAngle(a: number, b: number, t: number): number {
  const delta = ((normalizeDeg(b) - normalizeDeg(a) + 540) % 360) - 180;
  return normalizeDeg(normalizeDeg(a) + delta * t);
}

function tokenCenter(token: string): number | null {
  const key = token.trim().toUpperCase();
  const canonical = IS_ALIAS[key] ?? key;
  return COMPASS[canonical] ?? null;
}

function canonicalToken(token: string): string | null {
  const key = token.trim().toUpperCase();
  const canonical = IS_ALIAS[key] ?? key;
  return COMPASS[canonical] == null ? null : canonical;
}

/**
 * Turn a hopp.la direction string ("NW+W" or "NA+A") into non-wrapping sectors.
 * Each token is a ±22.5° window. Overlapping windows are merged.
 * A full circle of tokens becomes a single 0–360 sector.
 */
export function buildSectors(dir: string): Sector[] {
  const tokens = dir.split('+').map((part) => part.trim()).filter(Boolean);
  const intervals: [number, number][] = [];
  for (const token of tokens) {
    const center = tokenCenter(token);
    if (center == null) continue;
    const start = center - HALF;
    const end = center + HALF;
    if (start < 0) {
      intervals.push([start + 360, 360], [0, end]);
    } else if (end > 360) {
      intervals.push([start, 360], [0, end - 360]);
    } else {
      intervals.push([start, end]);
    }
  }
  if (!intervals.length) return [];
  intervals.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const merged: [number, number][] = [];
  for (const [start, end] of intervals) {
    const last = merged[merged.length - 1];
    if (last && start <= last[1] + 0.01) last[1] = Math.max(last[1], end);
    else merged.push([start, end]);
  }
  const cover = merged.reduce((sum, [start, end]) => sum + (end - start), 0);
  if (cover >= 359.9) return [{ start: 0, end: 360 }];
  return merged.map(([start, end]) => ({ start, end }));
}

export function prettyDir(dir: string): string {
  const labels = dir
    .split('+')
    .map((part) => canonicalToken(part))
    .filter((token): token is string => token != null)
    .map((token) => TO_IS[token] ?? token);
  return labels.join('·');
}

export function compassIs(deg: number): string {
  const index = Math.round(normalizeDeg(deg) / 22.5) % 16;
  return IS_POINTS[index] ?? '—';
}

const EN_POINTS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];

export function compassLabel(deg: number, lang: 'is' | 'en' = 'is'): string {
  if (lang === 'en') {
    const index = Math.round(normalizeDeg(deg) / 22.5) % 16;
    return EN_POINTS[index] ?? '—';
  }
  return compassIs(deg);
}

function distToInterval(deg: number, start: number, end: number): number {
  const d = normalizeDeg(deg);
  if (d >= start && d < end) return 0;
  if (end - start >= 359.9) return 0;
  const toStart = Math.min(Math.abs(d - start), 360 - Math.abs(d - start));
  const toEnd = Math.min(Math.abs(d - end), 360 - Math.abs(d - end));
  return Math.min(toStart, toEnd);
}

export function directionMatch(
  deg: number | null,
  sectors: Sector[],
  marginDeg: number,
): 'in' | 'edge' | 'out' | 'unknown' {
  if (!sectors.length) return 'unknown';
  if (deg == null || !Number.isFinite(deg)) return 'unknown';
  let best = 180;
  for (const sector of sectors) best = Math.min(best, distToInterval(deg, sector.start, sector.end));
  if (best <= 0.01) return 'in';
  if (best <= marginDeg) return 'edge';
  return 'out';
}
