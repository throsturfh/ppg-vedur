import { formatMs } from './format';
import { haversineKm } from './regions';
import { isStationTooOldForWind } from './stationAge';
import type { StationObservation, Status } from '../types';

export const NEARBY_WIND_RADIUS_KM = 20;
export const NEARBY_WIND_LIMIT_MS = 14;

export interface NearbyWindLimits {
  radiusKm: number;
  limitMs: number;
}

export const DEFAULT_NEARBY_WIND: NearbyWindLimits = {
  radiusKm: NEARBY_WIND_RADIUS_KM,
  limitMs: NEARBY_WIND_LIMIT_MS,
};

export interface NearbyWindHit {
  id: string;
  name: string;
  windMs: number;
  distanceKm: number;
}

function limitLabel(value: number): string {
  return Number.isInteger(value) ? String(value) : formatMs(value);
}

export function nearbyWindReason(hit: NearbyWindHit, limits: NearbyWindLimits = DEFAULT_NEARBY_WIND): string {
  return `Vindur yfir ${limitLabel(limits.limitMs)} m/s innan ${limitLabel(limits.radiusKm)} km: ${hit.name} (${formatMs(hit.windMs)} m/s, ${formatMs(hit.distanceKm)} km)`;
}

/**
 * Strongest fresh sustained wind above the nearby limit within the chosen radius.
 * Stations older than 60 minutes are ignored.
 */
export function nearbyStrongWind(
  lat: number,
  lon: number,
  stations: StationObservation[],
  now = Date.now(),
  limits: NearbyWindLimits = DEFAULT_NEARBY_WIND,
): NearbyWindHit | null {
  let best: NearbyWindHit | null = null;
  for (const station of stations) {
    if (station.windMs == null || !Number.isFinite(station.windMs)) continue;
    if (station.windMs <= limits.limitMs) continue;
    if (!Number.isFinite(station.lat) || !Number.isFinite(station.lon)) continue;
    if (isStationTooOldForWind(station.time, now)) continue;
    const distanceKm = haversineKm(lat, lon, station.lat, station.lon);
    if (distanceKm > limits.radiusKm) continue;
    const hit: NearbyWindHit = {
      id: station.id,
      name: station.name,
      windMs: station.windMs,
      distanceKm,
    };
    if (!best || hit.windMs > best.windMs || (hit.windMs === best.windMs && hit.distanceKm < best.distanceKm)) {
      best = hit;
    }
  }
  return best;
}

export function applyNearbyWindLimit(status: Status, hit: NearbyWindHit | null): Status {
  return hit ? 'nogo' : status;
}

/** Nearest fresh station wind within `radiusKm`, used for Spá vs. raunveruleiki. */
export function nearestLiveWindMs(
  lat: number,
  lon: number,
  stations: StationObservation[],
  now = Date.now(),
  radiusKm = NEARBY_WIND_RADIUS_KM,
): number | null {
  let best: { windMs: number; distanceKm: number } | null = null;
  for (const station of stations) {
    if (station.windMs == null || !Number.isFinite(station.windMs)) continue;
    if (!Number.isFinite(station.lat) || !Number.isFinite(station.lon)) continue;
    if (isStationTooOldForWind(station.time, now)) continue;
    const distanceKm = haversineKm(lat, lon, station.lat, station.lon);
    if (distanceKm > radiusKm) continue;
    if (!best || distanceKm < best.distanceKm) best = { windMs: station.windMs, distanceKm };
  }
  return best?.windMs ?? null;
}
