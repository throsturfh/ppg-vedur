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

/** Closest fresh PIXWeather station within ~2.5 km of a takeoff. */
export function onsitePixWeather(
  takeoff: Pick<Takeoff, 'lat' | 'lon'>,
  stations: StationObservation[],
  now = Date.now(),
  radiusKm = ONSITE_PIX_RADIUS_KM,
): StationObservation | null {
  let best: StationObservation | null = null;
  let bestKm = Infinity;
  for (const station of stations) {
    if (!isFreshPixWeather(station, now)) continue;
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
