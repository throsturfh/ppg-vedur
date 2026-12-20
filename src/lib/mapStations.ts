import { isPixWeatherStation } from './onsitePix';
import type { StationObservation } from '../types';

/** Station markers on Athugun & TO. Takeoffs are filtered separately. */
export function stationsForMap(
  stations: StationObservation[],
  pixOnly: boolean,
): StationObservation[] {
  if (!pixOnly) return stations;
  return stations.filter((station) => isPixWeatherStation(station));
}
