import { isPixWeatherStation, takeoffPixWeather } from './onsitePix';
import type { StationObservation, Takeoff } from '../types';

/** Station markers on Athugun & TO. Bara PIXWeather hides non-PIX stations. */
export function stationsForMap(
  stations: StationObservation[],
  showStations: boolean,
  pixOnly: boolean,
): StationObservation[] {
  if (!showStations) return [];
  if (!pixOnly) return stations;
  return stations.filter((station) => isPixWeatherStation(station));
}

/** Same 2.5 km PIXWeather association used for the takeoff marker logo. */
export function takeoffHasPixWeather(
  takeoff: Pick<Takeoff, 'lat' | 'lon'>,
  stations: StationObservation[],
): boolean {
  return takeoffPixWeather(takeoff, stations) != null;
}

export function takeoffsForMap<T extends Pick<Takeoff, 'lat' | 'lon'>>(
  spots: T[],
  stations: StationObservation[],
  pixOnly: boolean,
): T[] {
  if (!pixOnly) return spots;
  return spots.filter((spot) => takeoffHasPixWeather(spot, stations));
}
