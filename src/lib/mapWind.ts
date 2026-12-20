import { interpolateWind, windFromVector, type WindStation } from './windField';
import type { StationObservation } from '../types';

export interface StationWindView {
  windMs: number | null;
  dirDeg: number | null;
  kind: 'observation' | 'forecast' | 'missing';
}

/** Live observations at Núna; otherwise the same forecast field that drives Vindstraumar. */
export function stationWindForTime(
  station: Pick<StationObservation, 'lat' | 'lon' | 'windMs' | 'dirDeg'>,
  viewingNow: boolean,
  forecastField: WindStation[],
): StationWindView {
  if (viewingNow) {
    return { windMs: station.windMs, dirDeg: station.dirDeg, kind: 'observation' };
  }
  if (!forecastField.length) {
    return { windMs: null, dirDeg: null, kind: 'missing' };
  }
  const sample = interpolateWind(station.lat, station.lon, forecastField);
  if (!sample) return { windMs: null, dirDeg: null, kind: 'missing' };
  const wind = windFromVector(sample.u, sample.v);
  return { windMs: wind.windMs, dirDeg: wind.dirDeg, kind: 'forecast' };
}

export function stationWithDisplayWind(
  station: StationObservation,
  viewingNow: boolean,
  forecastField: WindStation[],
): StationObservation {
  const view = stationWindForTime(station, viewingNow, forecastField);
  return { ...station, windMs: view.windMs, dirDeg: view.dirDeg };
}
