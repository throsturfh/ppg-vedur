import { elevationCacheKey, massifSamplePoints, type ElevationSample } from '../lib/rotor';

const ELEVATION = 'https://api.open-meteo.com/v1/elevation';
const CHUNK = 100;

export interface ElevationProfile {
  takeoffElevationM: number;
  samples: ElevationSample[];
}

const cache = new Map<string, ElevationProfile>();
const inflight = new Map<string, Promise<ElevationProfile>>();

function readElevations(data: unknown, count: number): number[] {
  if (!data || typeof data !== 'object') throw new Error('elevation');
  const values = (data as { elevation?: unknown }).elevation;
  if (!Array.isArray(values) || values.length !== count) throw new Error('elevation');
  return values.map((value) => {
    if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error('elevation');
    return value;
  });
}

async function fetchElevations(points: { lat: number; lon: number }[]): Promise<number[]> {
  const elevations: number[] = [];
  for (let index = 0; index < points.length; index += CHUNK) {
    const slice = points.slice(index, index + CHUNK);
    const lat = slice.map((point) => point.lat.toFixed(5)).join(',');
    const lon = slice.map((point) => point.lon.toFixed(5)).join(',');
    const response = await fetch(`${ELEVATION}?latitude=${lat}&longitude=${lon}`);
    if (!response.ok) throw new Error(`Open-Meteo ${response.status}`);
    elevations.push(...readElevations(await response.json(), slice.length));
  }
  return elevations;
}

export function cachedElevationProfile(spotId: string, dirDeg: number): ElevationProfile | null {
  return cache.get(elevationCacheKey(spotId, dirDeg)) ?? null;
}

/** Fetch TO + upwind massif elevations once per takeoff and 16-point wind bucket. */
export async function loadElevationProfile(
  spotId: string,
  lat: number,
  lon: number,
  fromDeg: number,
): Promise<ElevationProfile> {
  const key = elevationCacheKey(spotId, fromDeg);
  const cached = cache.get(key);
  if (cached) return cached;
  const pending = inflight.get(key);
  if (pending) return pending;
  const request = (async () => {
    const upwind = massifSamplePoints(lat, lon, fromDeg);
    const elevations = await fetchElevations([{ lat, lon }, ...upwind]);
    const profile: ElevationProfile = {
      takeoffElevationM: elevations[0] ?? 0,
      samples: upwind.map((point, index) => ({
        ...point,
        elevationM: elevations[index + 1] ?? Number.NaN,
      })),
    };
    cache.set(key, profile);
    inflight.delete(key);
    return profile;
  })().catch((error) => {
    inflight.delete(key);
    throw error;
  });
  inflight.set(key, request);
  return request;
}

export function clearElevationCache(): void {
  cache.clear();
  inflight.clear();
}
