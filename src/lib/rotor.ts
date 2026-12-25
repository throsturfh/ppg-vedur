import { destination } from './arrow';
import { normalizeDeg } from './direction';
import { formatM, formatMs } from './format';
import { boundaryLayerFactors, veerDirection, type ProfileRow } from './profile';
import { haversineKm } from './regions';

export const ROTOR_MIN_PROMINENCE_M = 120;
export const ROTOR_MIN_WIND_MS = 4;
export const RIDGE_WAVE_WIND_MS = 8;
export const RIDGE_ROTOR_WIND_MS = 13;
export const CROSS_RIDGE_MAX_DEG = 30;
export const STANDARD_BRUNT_N = 0.012;

export type WaveTier = 'rotor' | 'waves' | 'mild';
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
  ridgeWindMs: number;
  ridgeDirDeg: number;
  crossWindMs: number;
  crossOffsetDeg: number;
  bruntN: number;
  wavelengthM: number;
  scorerL2: number;
  rotorType: 1 | 2;
  rotorHeightM: number;
  waveReachM: number;
  mildReachM: number;
  tier: WaveTier;
  trapped: boolean;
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

export function bruntVaisalaN(tempC?: number | null, lapseKPerKm?: number | null): number {
  if (tempC == null || lapseKPerKm == null || !Number.isFinite(tempC) || !Number.isFinite(lapseKPerKm)) {
    return STANDARD_BRUNT_N;
  }
  const kelvin = tempC + 273.15;
  if (kelvin <= 0) return STANDARD_BRUNT_N;
  const dTdz = -lapseKPerKm / 1000;
  const n2 = (9.81 / kelvin) * (dTdz + 0.0098);
  if (n2 <= 0) return 0.011;
  return Math.min(0.02, Math.max(0.008, Math.sqrt(n2)));
}

export function leeWaveLengthM(crossWindMs: number, bruntN = STANDARD_BRUNT_N): number {
  if (!Number.isFinite(crossWindMs) || !Number.isFinite(bruntN) || crossWindMs <= 0 || bruntN <= 0) return 0;
  return (2 * Math.PI * crossWindMs) / bruntN;
}

export function scorerParameter(crossWindMs: number, bruntN = STANDARD_BRUNT_N): number {
  if (!Number.isFinite(crossWindMs) || crossWindMs <= 0) return Number.POSITIVE_INFINITY;
  return (bruntN * bruntN) / (crossWindMs * crossWindMs);
}

export function ridgeHeightWind(surfaceWindMs: number, surfaceDirDeg: number, ridgeAglM: number): { speedMs: number; dirDeg: number } {
  const factors = boundaryLayerFactors(Math.max(10, ridgeAglM));
  return {
    speedMs: surfaceWindMs * factors.speedMultiplier,
    dirDeg: veerDirection(surfaceDirDeg, factors.veerDeg),
  };
}

function angleDelta(a: number, b: number): number {
  return Math.abs(((a - b + 540) % 360) - 180);
}

export function ridgeStrikeDeg(crest: RotorCrest[]): number | null {
  if (crest.length < 2) return null;
  const first = crest[0]!;
  const last = crest[crest.length - 1]!;
  const dLon = ((last.lon - first.lon) * Math.PI) / 180;
  const lat1 = (first.lat * Math.PI) / 180;
  const lat2 = (last.lat * Math.PI) / 180;
  const y = Math.sin(dLon) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  return normalizeDeg((Math.atan2(y, x) * 180) / Math.PI);
}

export function crossRidgeOffsetDeg(fromDeg: number, strikeDeg: number | null): number {
  if (strikeDeg == null) return 0;
  return Math.min(angleDelta(fromDeg, strikeDeg + 90), angleDelta(fromDeg, strikeDeg - 90));
}

export function rotorHeightM(prominenceM: number, type: 1 | 2, ridgeWindMs: number): number {
  if (prominenceM <= 0) return 0;
  if (type === 1) return prominenceM;
  const extra = Math.max(0, Math.min(1, (ridgeWindMs - RIDGE_ROTOR_WIND_MS) / 7));
  return prominenceM * (1.5 + 0.5 * extra);
}

function waveTier(crossWindMs: number, ridgeWindMs: number, offsetDeg: number, type: 1 | 2): WaveTier {
  const across = offsetDeg <= 60;
  if ((crossWindMs >= RIDGE_ROTOR_WIND_MS || ridgeWindMs >= RIDGE_ROTOR_WIND_MS) && across) return 'rotor';
  if (type === 2 && (crossWindMs >= RIDGE_WAVE_WIND_MS || ridgeWindMs >= RIDGE_WAVE_WIND_MS) && across) return 'rotor';
  if (crossWindMs >= RIDGE_WAVE_WIND_MS || ridgeWindMs >= RIDGE_WAVE_WIND_MS) return 'waves';
  return 'mild';
}

export function rotorChipLabel(hit: Pick<RotorHit, 'prominenceM' | 'windMs' | 'reachM' | 'ridgeWindMs' | 'rotorHeightM' | 'tier' | 'rotorType'>): string {
  const title = hit.tier === 'rotor' ? `Rótor tegund ${hit.rotorType}` : hit.tier === 'waves' ? 'Fjallabylgjur' : 'Vægar bylgjur';
  const ridge = hit.ridgeWindMs ?? hit.windMs;
  const height = hit.rotorHeightM != null ? ` · rótorhæð ${formatM(hit.rotorHeightM)} m` : '';
  return `${title}: H ${Math.round(hit.prominenceM)} m · hryggvindur ${formatMs(ridge)} m/s · ~${formatMs(hit.reachM / 1000)} km${height}`;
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
function profileWindAt(rows: ProfileRow[] | null | undefined, altitudeM: number): { speedMs: number; dirDeg: number } | null {
  if (!rows?.length) return null;
  const usable = rows.filter((row) => row.speed != null && row.direction != null);
  if (!usable.length) return null;
  let lower = usable[0]!;
  let upper = usable[usable.length - 1]!;
  for (const row of usable) {
    if (row.altitudeM <= altitudeM) lower = row;
    if (row.altitudeM >= altitudeM) {
      upper = row;
      break;
    }
  }
  if (lower.altitudeM === upper.altitudeM || altitudeM <= lower.altitudeM) {
    return { speedMs: lower.speed!, dirDeg: lower.direction! };
  }
  if (altitudeM >= upper.altitudeM) return { speedMs: upper.speed!, dirDeg: upper.direction! };
  const t = (altitudeM - lower.altitudeM) / (upper.altitudeM - lower.altitudeM);
  const delta = ((upper.direction! - lower.direction! + 540) % 360) - 180;
  return {
    speedMs: lower.speed! + (upper.speed! - lower.speed!) * t,
    dirDeg: (lower.direction! + delta * t + 360) % 360,
  };
}

export function detectLeeRotor(opts: {
  takeoffLat: number;
  takeoffLon: number;
  takeoffElevationM: number;
  windMs: number | null;
  fromDeg: number | null;
  samples: ElevationSample[];
  profileRows?: ProfileRow[] | null;
  tempC?: number | null;
  lapseKPerKm?: number | null;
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

  const crest = crestFromSamples(samples, takeoffLat, takeoffLon, takeoffElevationM, fromDeg, prominenceM);
  const ridgeCrest = crest.length ? crest : [{
    lat: best.lat,
    lon: best.lon,
    prominenceM,
    offsetDeg: 0,
    crossKm: 0,
  }];
  const profileWind = profileWindAt(opts.profileRows, takeoffElevationM + prominenceM);
  const modeled = ridgeHeightWind(windMs, fromDeg, prominenceM);
  const ridgeWindMs = profileWind?.speedMs ?? modeled.speedMs;
  const ridgeDirDeg = profileWind?.dirDeg ?? modeled.dirDeg;
  const offsetDeg = crossRidgeOffsetDeg(ridgeDirDeg, ridgeStrikeDeg(ridgeCrest));
  const crossWindMs = ridgeWindMs * Math.max(0, Math.cos((offsetDeg * Math.PI) / 180));
  if (crossWindMs < 5) return null;

  const shearMs = ridgeWindMs - windMs;
  const type: 1 | 2 = crossWindMs >= RIDGE_ROTOR_WIND_MS || (crossWindMs >= RIDGE_WAVE_WIND_MS && shearMs >= 4) ? 2 : 1;
  const bruntN = bruntVaisalaN(opts.tempC ?? null, opts.lapseKPerKm ?? null);
  const wavelengthM = leeWaveLengthM(crossWindMs, bruntN);
  const scorerL2 = scorerParameter(crossWindMs, bruntN);
  const trapped = type === 2 || shearMs >= 3;
  const tier = waveTier(crossWindMs, ridgeWindMs, offsetDeg, type);
  const rotorCoreM = Math.max(rotorReachM(prominenceM, Math.max(crossWindMs, windMs)), prominenceM * 4);
  const waveReachM = Math.max(rotorCoreM * 1.55, wavelengthM * 0.9, rotorCoreM + 400);
  const mildReachM = Math.max(waveReachM * 1.3, wavelengthM * 1.25, waveReachM + 500);
  const reachM = tier === 'rotor' ? rotorCoreM : tier === 'waves' ? waveReachM : mildReachM;
  const ridgeKm = haversineKm(best.lat, best.lon, takeoffLat, takeoffLon);
  if (ridgeKm * 1000 > mildReachM + 80) return null;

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
    crest: ridgeCrest,
    ridgeWindMs,
    ridgeDirDeg,
    crossWindMs,
    crossOffsetDeg: offsetDeg,
    bruntN,
    wavelengthM,
    scorerL2,
    rotorType: type,
    rotorHeightM: rotorHeightM(prominenceM, type, ridgeWindMs),
    waveReachM,
    mildReachM,
    tier,
    trapped,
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

function zoneRing(hit: RotorHit, inner: number, outer: number, reachM = hit.reachM): [number, number][] {
  const crest = flankCrest(hit);
  const scale = hit.reachM > 0 ? reachM / hit.reachM : 1;
  const near = crest.map((point) => {
    const local = Math.max(reachM * 0.7, rotorReachM(Math.max(point.prominenceM, hit.prominenceM * 0.55), hit.crossWindMs || hit.windMs) * scale);
    return downwindPoint(point.lat, point.lon, hit.fromDeg, (local / 1000) * inner, 1 + inner * 0.12);
  });
  const far = crest.map((point) => {
    const local = Math.max(reachM * 0.7, rotorReachM(Math.max(point.prominenceM, hit.prominenceM * 0.55), hit.crossWindMs || hit.windMs) * scale);
    return downwindPoint(point.lat, point.lon, hit.fromDeg, (local / 1000) * outer, 1 + outer * 0.18);
  }).reverse();
  return [...near, ...far];
}

export interface RotorZoneLayer {
  tier: WaveTier;
  color: string;
  nightColor: string;
  bands: RotorZoneBand[];
}

/** Soft 3-tier lee zones: red rotor, yellow mountain waves, light-green mild influence. */
export function rotorLeeZone(hit: RotorHit): { outline: [number, number][]; bands: RotorZoneBand[]; layers: RotorZoneLayer[] } {
  const layers: RotorZoneLayer[] = [];
  if (hit.tier === 'rotor') {
    layers.push({
      tier: 'rotor',
      color: '#DC2626',
      nightColor: '#F87171',
      bands: [
        { ring: zoneRing(hit, 0, 0.45, hit.reachM), opacity: 0.46 },
        { ring: zoneRing(hit, 0.35, 1, hit.reachM), opacity: 0.30 },
      ],
    });
  }
  if (hit.tier === 'rotor' || hit.tier === 'waves') {
    layers.push({
      tier: 'waves',
      color: '#EAB308',
      nightColor: '#FACC15',
      bands: [
        { ring: zoneRing(hit, hit.tier === 'rotor' ? 0.85 : 0, 1, hit.waveReachM), opacity: 0.34 },
      ],
    });
  }
  layers.push({
    tier: 'mild',
    color: '#86EFAC',
    nightColor: '#BBF7D0',
    bands: [
      { ring: zoneRing(hit, hit.tier === 'mild' ? 0 : 0.9, 1, hit.mildReachM), opacity: 0.24 },
    ],
  });
  const bands = layers.flatMap((layer) => layer.bands);
  return { outline: zoneRing(hit, 0, 1, hit.mildReachM), bands, layers };
}

/** Outline of the estimated lee-rotor zone, used for map fit and legacy callers. */
export function rotorCorridorRing(hit: RotorHit): [number, number][] {
  return rotorLeeZone(hit).outline;
}
