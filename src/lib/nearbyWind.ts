import { formatMs } from './format';
import { haversineKm } from './regions';
import { isStationTooOldForWind } from './stationAge';
import type { StationObservation, Status } from '../types';

export const NEARBY_WIND_RADIUS_KM = 20;
export const NEARBY_WIND_LIMIT_MS = 14;

export interface NearbyWindHit {
  id: string;
  name: string;
  windMs: number;
  distanceKm: number;
}

export function nearbyWindReason(hit: NearbyWindHit): string {
  return `Vindur yfir 14 m/s innan 20 km: ${hit.name} (${formatMs(hit.windMs)} m/s, ${formatMs(hit.distanceKm)} km)`;
}

/**
 * Strongest fresh sustained wind above 14 m/s within 20 km of a takeoff.
 * Stations older than 60 minutes are ignored.
 */
export function nearbyStrongWind(
  lat: number,
  lon: number,
  stations: StationObservation[],
  now = Date.now(),
): NearbyWindHit | null {
  let best: NearbyWindHit | null = null;
  for (const station of stations) {
    if (station.windMs == null || !Number.isFinite(station.windMs)) continue;
    if (station.windMs <= NEARBY_WIND_LIMIT_MS) continue;
    if (!Number.isFinite(station.lat) || !Number.isFinite(station.lon)) continue;
    if (isStationTooOldForWind(station.time, now)) continue;
    const distanceKm = haversineKm(lat, lon, station.lat, station.lon);
    if (distanceKm > NEARBY_WIND_RADIUS_KM) continue;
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
