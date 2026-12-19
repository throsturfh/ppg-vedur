import { haversineKm } from './regions';
import { isStationTooOldForWind } from './stationAge';
import type { StationObservation, Takeoff } from '../types';

export const ONSITE_PIX_RADIUS_KM = 2.5;

export function isPixWeatherStation(station: StationObservation): boolean {
  return station.kind === 'pixweather' || station.id.startsWith('pix-') || station.source === 'PIXWeather';
}

export function isFreshPixWeather(station: StationObservation, now = Date.now()): boolean {
  if (!isPixWeatherStation(station)) return false;
  if (station.windMs == null && station.gustMs == null && station.dirDeg == null && station.tempC == null) return false;
  return !isStationTooOldForWind(station.time, now);
}

function closestPixWeather(
  takeoff: Pick<Takeoff, 'lat' | 'lon'>,
  stations: StationObservation[],
  radiusKm: number,
  accept: (station: StationObservation) => boolean,
): StationObservation | null {
  let best: StationObservation | null = null;
  let bestKm = Infinity;
  for (const station of stations) {
    if (!accept(station)) continue;
    if (!Number.isFinite(station.lat) || !Number.isFinite(station.lon)) continue;
    const distanceKm = haversineKm(takeoff.lat, takeoff.lon, station.lat, station.lon);
    if (distanceKm > radiusKm) continue;
    if (distanceKm < bestKm) {
      best = station;
      bestKm = distanceKm;
    }
  }
  return best;
}

/** Closest fresh PIXWeather station within ~2.5 km of a takeoff. Used for live wind. */
export function onsitePixWeather(
  takeoff: Pick<Takeoff, 'lat' | 'lon'>,
  stations: StationObservation[],
  now = Date.now(),
  radiusKm = ONSITE_PIX_RADIUS_KM,
): StationObservation | null {
  return closestPixWeather(takeoff, stations, radiusKm, (station) => isFreshPixWeather(station, now));
}

/**
 * Closest PIXWeather station for the takeoff sheet, including photos and readings.
 * The dedicated PIXWeather tab lists stations even when a reading is older than
 * the live-wind cutoff, so the takeoff sheet uses the same station feed.
 */
export function takeoffPixWeather(
  takeoff: Pick<Takeoff, 'lat' | 'lon'>,
  stations: StationObservation[],
  radiusKm = ONSITE_PIX_RADIUS_KM,
): StationObservation | null {
  return closestPixWeather(takeoff, stations, radiusKm, (station) => isPixWeatherStation(station));
}
