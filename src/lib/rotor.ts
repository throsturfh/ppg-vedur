import { destination } from './arrow';
import { normalizeDeg } from './direction';
import { formatMs } from './format';
import { haversineKm } from './regions';

export const ROTOR_MIN_PROMINENCE_M = 120;
export const ROTOR_MIN_WIND_MS = 4;
export const UPWIND_SAMPLE_KM = [0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6] as const;
export const UPWIND_RAY_OFFSETS_DEG = [-48, -36, -24, -12, 0, 12, 24, 36, 48] as const;

export interface ElevationSample {
  lat: number;
  lon: number;
  km: number;
  elevationM: number;
  bearingDeg?: number;
  offsetDeg?: number;
  crossKm?: number;
  alongKm?: number;
}

export interface RotorCrest {
  lat: number;
  lon: number;
  prominenceM: number;
  offsetDeg: number;
  crossKm: number;
}

export interface RotorHit {
  ridgeLat: number;
  ridgeLon: number;
  ridgeKm: number;
  prominenceM: number;
  windMs: number;
  fromDeg: number;
  reachM: number;
  takeoffLat: number;
  takeoffLon: number;
  crest: RotorCrest[];
}

export interface RotorZoneBand {
  ring: [number, number][];
  opacity: number;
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

/** Multi-ray sweep so the whole upwind massif is sampled, not a single ridge line. */
export function massifSamplePoints(lat: number, lon: number, fromDeg: number): Array<{
  lat: number;
  lon: number;
  km: number;
  bearingDeg: number;
  offsetDeg: number;
  crossKm: number;
  alongKm: number;
}> {
  const points = [];
  for (const offsetDeg of UPWIND_RAY_OFFSETS_DEG) {
    const bearingDeg = normalizeDeg(fromDeg + offsetDeg);
    const offsetRad = (offsetDeg * Math.PI) / 180;
    for (const km of UPWIND_SAMPLE_KM) {
      const [sampleLat, sampleLon] = destination(lat, lon, bearingDeg, km);
      points.push({
        lat: sampleLat,
        lon: sampleLon,
        km,
        bearingDeg,
        offsetDeg,
        crossKm: km * Math.sin(offsetRad),
        alongKm: km * Math.cos(offsetRad),
      });
    }
  }
  return points;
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

function sampleOffset(sample: ElevationSample, fromDeg: number, takeoffLat: number, takeoffLon: number): { offsetDeg: number; crossKm: number } {
  if (sample.offsetDeg != null && sample.crossKm != null) {
    return { offsetDeg: sample.offsetDeg, crossKm: sample.crossKm };
  }
  const bearing = sample.bearingDeg ?? fromDeg;
  const offsetDeg = ((bearing - fromDeg + 540) % 360) - 180;
  const km = sample.km || haversineKm(takeoffLat, takeoffLon, sample.lat, sample.lon);
  return { offsetDeg, crossKm: km * Math.sin((offsetDeg * Math.PI) / 180) };
}

function crestFromSamples(
  samples: ElevationSample[],
  takeoffLat: number,
  takeoffLon: number,
  takeoffElevationM: number,
  fromDeg: number,
  maxProminenceM: number,
): RotorCrest[] {
  const floor = takeoffElevationM + Math.max(80, maxProminenceM * 0.45);
  const byRay = new Map<number, ElevationSample>();
  for (const sample of samples) {
    if (!Number.isFinite(sample.elevationM) || sample.elevationM < floor) continue;
    const { offsetDeg } = sampleOffset(sample, fromDeg, takeoffLat, takeoffLon);
    const key = Math.round(offsetDeg);
    const prev = byRay.get(key);
    if (!prev || sample.elevationM > prev.elevationM) byRay.set(key, sample);
  }
  const crest = [...byRay.entries()].map(([offsetDeg, sample]) => {
    const placed = sampleOffset(sample, fromDeg, takeoffLat, takeoffLon);
    return {
      lat: sample.lat,
      lon: sample.lon,
      prominenceM: sample.elevationM - takeoffElevationM,
      offsetDeg,
      crossKm: placed.crossKm,
    };
  }).sort((a, b) => a.crossKm - b.crossKm);
  if (crest.length) return crest;
  return [];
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

  const crest = crestFromSamples(samples, takeoffLat, takeoffLon, takeoffElevationM, fromDeg, prominenceM);
  return {
    ridgeLat: best.lat,
    ridgeLon: best.lon,
    ridgeKm,
    prominenceM,
    windMs,
    fromDeg,
    reachM,
    takeoffLat,
    takeoffLon,
    crest: crest.length ? crest : [{
      lat: best.lat,
      lon: best.lon,
      prominenceM,
      offsetDeg: 0,
      crossKm: 0,
    }],
  };
}

function flankCrest(hit: RotorHit): RotorCrest[] {
  if (hit.crest.length >= 2) return hit.crest;
  const halfWidthKm = Math.max(rotorCorridorWidthM(hit.prominenceM), hit.prominenceM * 4) / 2000;
  const downwind = (hit.fromDeg + 180) % 360;
  const left = destination(hit.ridgeLat, hit.ridgeLon, downwind - 90, halfWidthKm);
  const right = destination(hit.ridgeLat, hit.ridgeLon, downwind + 90, halfWidthKm);
  return [
    { lat: left[0], lon: left[1], prominenceM: hit.prominenceM, offsetDeg: -20, crossKm: -halfWidthKm },
    { lat: hit.ridgeLat, lon: hit.ridgeLon, prominenceM: hit.prominenceM, offsetDeg: 0, crossKm: 0 },
    { lat: right[0], lon: right[1], prominenceM: hit.prominenceM, offsetDeg: 20, crossKm: halfWidthKm },
  ];
}

function downwindPoint(lat: number, lon: number, fromDeg: number, reachKm: number, spread = 1): [number, number] {
  const downwind = (fromDeg + 180) % 360;
  return destination(lat, lon, downwind, reachKm * spread);
}

function zoneRing(hit: RotorHit, inner: number, outer: number): [number, number][] {
  const crest = flankCrest(hit);
  const near = crest.map((point) => {
    const reachKm = rotorReachM(Math.max(point.prominenceM, hit.prominenceM * 0.55), hit.windMs) / 1000;
    return downwindPoint(point.lat, point.lon, hit.fromDeg, reachKm * inner, 1 + inner * 0.12);
  });
  const far = crest.map((point) => {
    const reachKm = rotorReachM(Math.max(point.prominenceM, hit.prominenceM * 0.55), hit.windMs) / 1000;
    return downwindPoint(point.lat, point.lon, hit.fromDeg, reachKm * outer, 1 + outer * 0.18);
  }).reverse();
  return [...near, ...far];
}

/** Soft lee-rotor shadow covering the leeward side of the blocking massif. */
export function rotorLeeZone(hit: RotorHit): { outline: [number, number][]; bands: RotorZoneBand[] } {
  const bands: RotorZoneBand[] = [
    { ring: zoneRing(hit, 0, 0.34), opacity: 0.34 },
    { ring: zoneRing(hit, 0.28, 0.62), opacity: 0.22 },
    { ring: zoneRing(hit, 0.56, 1), opacity: 0.12 },
  ];
  return { outline: zoneRing(hit, 0, 1), bands };
}

/** Outline of the estimated lee-rotor zone, used for map fit and legacy callers. */
export function rotorCorridorRing(hit: RotorHit): [number, number][] {
  return rotorLeeZone(hit).outline;
}
