import { hourKey } from './format';
import type { WindStation } from './windField';
import type { SpotForecast } from '../types';

/** Coarse Open-Meteo sample grid covering Iceland, including the Westfjords and east coast. */
export const ICELAND_WIND_BOUNDS = {
  south: 63.28,
  north: 66.58,
  west: -24.55,
  east: -13.45,
};

export interface ForecastGridPoint {
  id: string;
  lat: number;
  lon: number;
}

export function icelandWindGrid(cols = 9, rows = 6): ForecastGridPoint[] {
  const { south, north, west, east } = ICELAND_WIND_BOUNDS;
  const points: ForecastGridPoint[] = [];
  const latSpan = north - south;
  const lonSpan = east - west;
  for (let row = 0; row < rows; row += 1) {
    const lat = south + (latSpan * row) / Math.max(1, rows - 1);
    for (let col = 0; col < cols; col += 1) {
      const lon = west + (lonSpan * col) / Math.max(1, cols - 1);
      points.push({
        id: `grid-${row}-${col}`,
        lat: Number(lat.toFixed(4)),
        lon: Number(lon.toFixed(4)),
      });
    }
  }
  return points;
}

/** Forecast wind at each grid point for the selected Reykjavík hour. */
export function forecastWindStations(
  forecasts: Map<string, SpotForecast> | null,
  day: string,
  hour: number,
): WindStation[] {
  if (!forecasts) return [];
  const key = hourKey(day, hour);
  const out: WindStation[] = [];
  for (const forecast of forecasts.values()) {
    const sample = forecast.hours.find((item) => item.time.startsWith(key));
    if (!sample || sample.wind == null || sample.dir == null) continue;
    if (!Number.isFinite(sample.wind) || !Number.isFinite(sample.dir)) continue;
    const point = icelandWindGrid().find((item) => item.id === forecast.id);
    if (!point) continue;
    out.push({ lat: point.lat, lon: point.lon, windMs: sample.wind, dirDeg: sample.dir });
  }
  return out;
}
