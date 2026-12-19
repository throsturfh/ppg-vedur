import { destination } from './arrow';
import { normalizeDeg } from './direction';
import { formatMs } from './format';
import { haversineKm } from './regions';

export const ROTOR_MIN_PROMINENCE_M = 120;
export const ROTOR_MIN_WIND_MS = 4;
export const UPWIND_SAMPLE_KM = [0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6] as const;

export interface ElevationSample {
  lat: number;
  lon: number;
  km: number;
  elevationM: number;
}

export interface RotorHit {
  ridgeLat: number;
  ridgeLon: number;
  ridgeKm: number;
  prominenceM: number;
  windMs: number;
  fromDeg: number;
  reachM: number;
}

export function directionBucket(dirDeg: number): number {
  return Math.round(normalizeDeg(dirDeg) / 22.5) % 16;
}

export function elevationCacheKey(spotId: string, dirDeg: number): string {
  return `${spotId}:${directionBucket(dirDeg)}`;
}

export function upwindSamplePoints(lat: number, lon: number, fromDeg: number): { lat: number; lon: number; km: number }[] {
  return UPWIND_SAMPLE_KM.map((km) => {
    const [sampleLat, sampleLon] = destination(lat, lon, fromDeg, km);
    return { lat: sampleLat, lon: sampleLon, km };
  });
}

/** Paragliding lee-rotor reach in metres: H × clamp(5 + (v − 4) × 0.7, 5, 12). */
export function rotorReachFactor(windMs: number): number {
  return Math.max(5, Math.min(12, 5 + (windMs - 4) * 0.7));
}

export function rotorReachM(prominenceM: number, windMs: number): number {
  if (!Number.isFinite(prominenceM) || !Number.isFinite(windMs) || prominenceM <= 0) return 0;
  return prominenceM * rotorReachFactor(windMs);
}

export function rotorCorridorWidthM(prominenceM: number): number {
  return Math.max(500, Math.min(1800, prominenceM * 3));
}

export function rotorChipLabel(hit: Pick<RotorHit, 'prominenceM' | 'windMs' | 'reachM'>): string {
  return `Rótor: H ${Math.round(hit.prominenceM)} m · ${formatMs(hit.windMs)} m/s · ~${formatMs(hit.reachM / 1000)} km`;
}

/**
 * Detect a lee-side rotor when an upwind ridge rises at least 120 m above the
 * takeoff and the wind is at least 4 m/s from that ridge toward the site.
 */
export function detectLeeRotor(opts: {
  takeoffLat: number;
  takeoffLon: number;
  takeoffElevationM: number;
  windMs: number | null;
  fromDeg: number | null;
  samples: ElevationSample[];
}): RotorHit | null {
  const { takeoffLat, takeoffLon, takeoffElevationM, windMs, fromDeg, samples } = opts;
  if (windMs == null || fromDeg == null) return null;
  if (!Number.isFinite(windMs) || !Number.isFinite(fromDeg) || !Number.isFinite(takeoffElevationM)) return null;
  if (windMs < ROTOR_MIN_WIND_MS) return null;

  let best: ElevationSample | null = null;
  for (const sample of samples) {
    if (!Number.isFinite(sample.elevationM)) continue;
    if (!best || sample.elevationM > best.elevationM || (sample.elevationM === best.elevationM && sample.km < best.km)) {
      best = sample;
    }
  }
  if (!best) return null;
  const prominenceM = best.elevationM - takeoffElevationM;
  if (prominenceM < ROTOR_MIN_PROMINENCE_M) return null;

  const reachM = rotorReachM(prominenceM, windMs);
  const ridgeKm = haversineKm(best.lat, best.lon, takeoffLat, takeoffLon);
  if (ridgeKm * 1000 > reachM + 80) return null;

  return {
    ridgeLat: best.lat,
    ridgeLon: best.lon,
    ridgeKm,
    prominenceM,
    windMs,
    fromDeg,
    reachM,
  };
}

/** Translucent warning corridor downwind of the ridge, length = estimated reach. */
export function rotorCorridorRing(hit: RotorHit): [number, number][] {
  const downwind = (hit.fromDeg + 180) % 360;
  const halfWidthKm = rotorCorridorWidthM(hit.prominenceM) / 2000;
  const backKm = 0.18;
  const reachKm = hit.reachM / 1000;
  const start = destination(hit.ridgeLat, hit.ridgeLon, hit.fromDeg, backKm);
  const end = destination(hit.ridgeLat, hit.ridgeLon, downwind, reachKm);
  const leftStart = destination(start[0], start[1], downwind - 90, halfWidthKm);
  const rightStart = destination(start[0], start[1], downwind + 90, halfWidthKm);
  const leftEnd = destination(end[0], end[1], downwind - 90, halfWidthKm);
  const rightEnd = destination(end[0], end[1], downwind + 90, halfWidthKm);
  return [leftStart, leftEnd, rightEnd, rightStart];
}
