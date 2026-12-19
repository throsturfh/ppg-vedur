import { describe, expect, it } from 'vitest';
import { deserializeForecasts, forecastAgeLabel, loadForecastCache, saveForecastCache, serializeForecasts } from './forecastCache';
import type { SpotForecast } from '../types';

const sample: SpotForecast = {
  id: 'hopp-7',
  elevation: 120,
  hours: [{ time: '2026-12-19T12:00', wind: 4, gust: 6, dir: 90, precip: 0, rh: 70, temp: 1, dew: -1, cloud: 20 }],
};

describe('forecast cache', () => {
  it('round-trips a forecast map', () => {
    const map = new Map([[sample.id, sample]]);
    const payload = serializeForecasts(map, '2026-12-19T12:00:00Z');
    expect(deserializeForecasts(payload).get('hopp-7')?.hours[0].wind).toBe(4);
  });

  it('saves and loads from storage', () => {
    const bag = new Map<string, string>();
    const storage = {
      getItem: (key: string) => bag.get(key) ?? null,
      setItem: (key: string, value: string) => { bag.set(key, value); },
    };
    saveForecastCache(new Map([[sample.id, sample]]), storage, '2026-12-19T10:00:00Z');
    const loaded = loadForecastCache(storage);
    expect(loaded?.fetchedAt).toBe('2026-12-19T10:00:00Z');
    expect(deserializeForecasts(loaded).size).toBe(1);
  });

  it('labels older cached forecasts', () => {
    const now = Date.parse('2026-12-19T12:00:00Z');
    expect(forecastAgeLabel('2026-12-19T11:20:00Z', now)).toBe('Spá frá því fyrir 40 mín.');
  });
});
