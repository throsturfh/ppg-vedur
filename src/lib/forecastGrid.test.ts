import { describe, expect, it } from 'vitest';
import { forecastWindStations, icelandWindGrid, ICELAND_WIND_BOUNDS } from './forecastGrid';
import type { SpotForecast } from '../types';

describe('Iceland forecast wind grid', () => {
  it('covers Iceland with a regular Open-Meteo sample grid', () => {
    const points = icelandWindGrid();
    expect(points).toHaveLength(54);
    expect(points[0]).toMatchObject({ id: 'grid-0-0', lat: ICELAND_WIND_BOUNDS.south, lon: ICELAND_WIND_BOUNDS.west });
    expect(points.at(-1)?.lat).toBe(ICELAND_WIND_BOUNDS.north);
    expect(points.at(-1)?.lon).toBe(ICELAND_WIND_BOUNDS.east);
    expect(points.every((point) => point.lat >= 63 && point.lat <= 67 && point.lon <= -13 && point.lon >= -25)).toBe(true);
  });

  it('reads forecast speed and direction for the selected hour', () => {
    const forecasts = new Map<string, SpotForecast>([
      ['grid-0-0', {
        id: 'grid-0-0',
        elevation: 12,
        hours: [{
          time: '2026-12-20T18:00',
          wind: 11.4,
          gust: 16,
          dir: 240,
          precip: 0,
          rh: 70,
          temp: 2,
          dew: 0,
          cloud: 40,
        }],
      }],
    ]);
    expect(forecastWindStations(forecasts, '2026-12-20', 18)).toEqual([
      { lat: ICELAND_WIND_BOUNDS.south, lon: ICELAND_WIND_BOUNDS.west, windMs: 11.4, dirDeg: 240 },
    ]);
    expect(forecastWindStations(forecasts, '2026-12-20', 19)).toEqual([]);
  });
});
